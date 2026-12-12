"""Tests for booking, search and host logic. Run: python -m unittest discover -s tests -v (from backend/)."""
import os
import sys
import unittest
from datetime import timedelta

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import db, seed, services as svc  # noqa: E402


class CoreTests(unittest.TestCase):
    def setUp(self):
        self.conn = db.connect(":memory:")
        db.init_schema(self.conn)
        seed.seed(self.conn)
        self.today = svc.today()

    def tearDown(self):
        self.conn.close()

    def d(self, offset):
        return (self.today + timedelta(days=offset)).isoformat()

    def free_window(self, listing_id, nights=3):
        """Find a free window far in the future so tests don't depend on seeded bookings."""
        return self.d(200), self.d(200 + nights)

    # --- seed -----------------------------------------------------------------------------
    def test_seed_is_populated_and_idempotent(self):
        n = self.conn.execute("SELECT COUNT(*) c FROM listings").fetchone()["c"]
        self.assertGreaterEqual(n, 30)
        self.assertFalse(seed.seed(self.conn))
        self.assertEqual(self.conn.execute("SELECT COUNT(*) c FROM listings").fetchone()["c"], n)
        self.assertGreater(self.conn.execute("SELECT COUNT(*) c FROM bookings").fetchone()["c"], 50)
        for row in self.conn.execute("SELECT id FROM listings"):
            c = self.conn.execute("SELECT COUNT(*) c FROM listing_photos WHERE listing_id=?", (row["id"],)).fetchone()["c"]
            self.assertGreaterEqual(c, 5)

    def test_seeded_bookings_never_overlap(self):
        rows = self.conn.execute(
            "SELECT listing_id, check_in, check_out FROM bookings WHERE status='confirmed' "
            "ORDER BY listing_id, check_in").fetchall()
        prev = None
        for r in rows:
            if prev and prev["listing_id"] == r["listing_id"]:
                self.assertLessEqual(prev["check_out"], r["check_in"])
            prev = r

    # --- pricing --------------------------------------------------------------------------
    def test_price_breakdown(self):
        p = svc.price_breakdown(5000, 400, 3)
        self.assertEqual(p["subtotal"], 15000)
        self.assertEqual(p["service_fee"], 2100)
        self.assertEqual(p["total"], 15000 + 400 + 2100)

    # --- booking --------------------------------------------------------------------------
    def test_booking_blocks_dates_and_rejects_overlap(self):
        ci, co = self.free_window(2)
        b = svc.create_booking(self.conn, 5, 2, ci, co, 2)
        self.assertEqual(b["status"], "confirmed")
        self.assertEqual(b["nights"], 3)
        self.assertFalse(svc.is_available(self.conn, 2, ci, co))
        with self.assertRaises(svc.ServiceError) as cm:  # fully overlapping
            svc.create_booking(self.conn, 6, 2, ci, co, 2)
        self.assertEqual(cm.exception.status, 409)
        with self.assertRaises(svc.ServiceError):  # partial overlap at the start
            svc.create_booking(self.conn, 6, 2, self.d(199), self.d(201), 2)
        with self.assertRaises(svc.ServiceError):  # partial overlap at the end
            svc.create_booking(self.conn, 6, 2, self.d(202), self.d(205), 2)
        # same-day turnover is allowed (check-out day == next check-in day)
        svc.create_booking(self.conn, 6, 2, co, self.d(205), 2)

    def test_cancel_frees_dates(self):
        ci, co = self.free_window(3)
        b = svc.create_booking(self.conn, 5, 3, ci, co, 2)
        svc.cancel_booking(self.conn, 5, b["id"])
        self.assertTrue(svc.is_available(self.conn, 3, ci, co))
        with self.assertRaises(svc.ServiceError):
            svc.cancel_booking(self.conn, 5, b["id"])
        with self.assertRaises(svc.ServiceError):  # someone else's booking
            svc.cancel_booking(self.conn, 6, b["id"])

    def test_booking_validation(self):
        ci, co = self.free_window(4)
        cases = [
            (5, 4, co, ci, 2),                    # check-out before check-in
            (5, 4, self.d(-3), self.d(-1), 2),    # in the past
            (5, 4, ci, self.d(200 + 45), 2),      # too long
            (5, 4, ci, co, 0),                    # no guests
            (5, 4, ci, co, 99),                   # too many guests
            (3, 4, ci, co, 2),                    # host booking own listing (listing 4 is Kavya's)
            (5, 9999, ci, co, 2),                 # unknown listing
            (5, 4, "nope", co, 2),                # invalid date
        ]
        for user, lid, a, b, g in cases:
            with self.assertRaises(svc.ServiceError, msg=str((user, lid, a, b, g))):
                svc.create_booking(self.conn, user, lid, a, b, g)

    # --- search ---------------------------------------------------------------------------
    def test_search_filters(self):
        r = svc.search_listings(self.conn, location="goa")
        self.assertTrue(r["results"])
        self.assertTrue(all("Goa" in x["state"] for x in r["results"]))
        r = svc.search_listings(self.conn, category="cabins")
        self.assertTrue(all(x["category"] == "cabins" for x in r["results"]))
        r = svc.search_listings(self.conn, min_price=5000, max_price=6000, page_size=48)
        self.assertTrue(r["results"])
        self.assertTrue(all(5000 <= x["price_per_night"] <= 6000 for x in r["results"]))
        r = svc.search_listings(self.conn, guests=9, page_size=48)
        self.assertTrue(all(x["max_guests"] >= 9 for x in r["results"]))
        r = svc.search_listings(self.conn, amenities=["Pool", "Wifi"], page_size=48)
        self.assertTrue(r["results"])
        asc = svc.search_listings(self.conn, sort="price_low", page_size=48)["results"]
        self.assertEqual([x["price_per_night"] for x in asc], sorted(x["price_per_night"] for x in asc))

    def test_search_excludes_unavailable_listings(self):
        ci, co = self.free_window(1)
        svc.create_booking(self.conn, 5, 2, ci, co, 2)
        ids = [x["id"] for x in svc.search_listings(self.conn, check_in=ci, check_out=co, page_size=48)["results"]]
        self.assertNotIn(2, ids)
        self.assertIn(1, ids)
        with self.assertRaises(svc.ServiceError):
            svc.search_listings(self.conn, check_in=ci)

    def test_pagination(self):
        p1 = svc.search_listings(self.conn, page=1, page_size=12)
        p2 = svc.search_listings(self.conn, page=2, page_size=12)
        self.assertTrue(p1["has_more"])
        self.assertFalse({x["id"] for x in p1["results"]} & {x["id"] for x in p2["results"]})
        last = svc.search_listings(self.conn, page=99, page_size=12)
        self.assertEqual(last["results"], [])

    # --- reviews --------------------------------------------------------------------------
    def test_review_rules(self):
        trips = svc.list_my_bookings(self.conn, 5)
        reviewable = [t for t in trips if t["can_review"]]
        self.assertTrue(reviewable)
        t = reviewable[0]
        before = svc.get_listing(self.conn, t["listing_id"])["review_count"]
        svc.add_review(self.conn, 5, t["listing_id"], t["id"], 4, "Lovely stay, would return.")
        after = svc.get_listing(self.conn, t["listing_id"])
        self.assertEqual(after["review_count"], before + 1)
        with self.assertRaises(svc.ServiceError):  # duplicate
            svc.add_review(self.conn, 5, t["listing_id"], t["id"], 4, "Again, lovely stay.")
        upcoming = [x for x in trips if not x["is_past"]][0]
        with self.assertRaises(svc.ServiceError):  # stay not finished
            svc.add_review(self.conn, 5, upcoming["listing_id"], upcoming["id"], 5, "Can't review yet!")
        with self.assertRaises(svc.ServiceError):  # not your stay
            svc.add_review(self.conn, 6, t["listing_id"], t["id"], 5, "Not mine to review.")

    # --- API payloads ---------------------------------------------------------------------
    def test_payloads_are_json_serialisable(self):
        import json
        payloads = [
            svc.get_meta(self.conn), svc.list_users(self.conn), svc.get_user(self.conn, 5),
            svc.search_listings(self.conn, user_id=5), svc.get_listing(self.conn, 1, 5),
            svc.get_availability(self.conn, 1), svc.list_my_bookings(self.conn, 5),
            svc.host_listings(self.conn, 1), svc.host_bookings(self.conn, 1), svc.list_wishlist(self.conn, 5),
            svc.quote(self.conn, 1, self.d(400), self.d(403), 2),
        ]
        for p in payloads:
            json.dumps(p)
        trips = svc.list_my_bookings(self.conn, 5)
        self.assertTrue(any(t["can_cancel"] for t in trips))
        self.assertTrue(any(t["can_review"] for t in trips))
        self.assertTrue(svc.get_listing(self.conn, 3, 5)["wishlisted"])  # seeded wishlist item

    # --- wishlist -------------------------------------------------------------------------
    def test_wishlist_toggle(self):
        svc.toggle_wishlist(self.conn, 6, 10, True)
        svc.toggle_wishlist(self.conn, 6, 10, True)  # idempotent
        self.assertEqual([x["id"] for x in svc.list_wishlist(self.conn, 6)], [10])
        self.assertTrue(svc.get_listing(self.conn, 10, 6)["wishlisted"])
        svc.toggle_wishlist(self.conn, 6, 10, False)
        self.assertEqual(svc.list_wishlist(self.conn, 6), [])

    # --- host CRUD ------------------------------------------------------------------------
    def payload(self, **over):
        data = {"title": "Test Hideaway", "description": "A lovely test place to stay.",
                "property_type": "Cabin", "category": "cabins", "city": "Shimla", "state": "Himachal Pradesh",
                "country": "India", "price_per_night": 4000, "cleaning_fee": 300, "max_guests": 4,
                "bedrooms": 2, "beds": 2, "bathrooms": 1,
                "photos": ["https://example.com/a.jpg"], "amenities": ["Wifi", "Kitchen"]}
        data.update(over)
        return data

    def test_host_crud_lifecycle(self):
        created = svc.create_listing(self.conn, 1, self.payload())
        lid = created["id"]
        self.assertEqual(created["host_id"], 1)
        self.assertEqual([a["name"] for a in created["amenities"]], ["Wifi", "Kitchen"])
        self.assertIn(lid, [x["id"] for x in svc.host_listings(self.conn, 1)])

        updated = svc.update_listing(self.conn, 1, lid, self.payload(title="Renamed", price_per_night=4500,
                                                                     amenities=["Pool"], photos=["https://x.test/1.jpg", "https://x.test/2.jpg"]))
        self.assertEqual(updated["title"], "Renamed")
        self.assertEqual(updated["price_per_night"], 4500)
        self.assertEqual(len(updated["photos"]), 2)
        self.assertEqual([a["name"] for a in updated["amenities"]], ["Pool"])

        with self.assertRaises(svc.ServiceError) as cm:  # another host can't edit it
            svc.update_listing(self.conn, 2, lid, self.payload())
        self.assertEqual(cm.exception.status, 403)
        with self.assertRaises(svc.ServiceError):  # guests can't create listings
            svc.create_listing(self.conn, 5, self.payload())

        # upcoming booking blocks deletion; after cancelling it the delete works
        b = svc.create_booking(self.conn, 5, lid, self.d(300), self.d(303), 2)
        with self.assertRaises(svc.ServiceError) as cm:
            svc.delete_listing(self.conn, 1, lid)
        self.assertEqual(cm.exception.status, 409)
        expected_upcoming = self.conn.execute(
            "SELECT COUNT(*) c FROM bookings b JOIN listings l ON l.id = b.listing_id "
            "WHERE l.host_id = 1 AND b.status = 'confirmed' AND b.check_out > ?",
            (svc.today().isoformat(),)).fetchone()["c"]
        self.assertEqual(svc.host_bookings(self.conn, 1)["stats"]["upcoming"], expected_upcoming)
        svc.cancel_booking(self.conn, 5, b["id"])
        svc.delete_listing(self.conn, 1, lid)
        with self.assertRaises(svc.ServiceError):
            svc.get_listing(self.conn, lid)
        self.assertNotIn(lid, [x["id"] for x in svc.search_listings(self.conn, page_size=48)["results"]])

    def test_listing_validation(self):
        bad = [
            self.payload(title="ab"), self.payload(description="short"), self.payload(price_per_night=0),
            self.payload(property_type="Castle"), self.payload(category="nope"), self.payload(photos=[]),
            self.payload(photos=["not-a-url"]), self.payload(amenities=["Jetpack"]), self.payload(city=""),
            self.payload(max_guests=0),
        ]
        for data in bad:
            with self.assertRaises(svc.ServiceError, msg=str(data)):
                svc.create_listing(self.conn, 1, data)


if __name__ == "__main__":
    unittest.main()
