"""Business logic for Nestly. Pure Python + sqlite3 so it can be tested without a web server."""
from __future__ import annotations

import random
import sqlite3
import string
from datetime import date, datetime, timezone
from typing import Any

SERVICE_FEE_RATE = 0.14
MAX_NIGHTS = 30
PAGE_SIZE_MAX = 48

CATEGORIES = [
    {"id": "trending", "label": "Trending", "icon": "🔥"},
    {"id": "amazing-views", "label": "Amazing views", "icon": "🏔️"},
    {"id": "beachfront", "label": "Beachfront", "icon": "🏖️"},
    {"id": "cabins", "label": "Cabins", "icon": "🛖"},
    {"id": "countryside", "label": "Countryside", "icon": "🌾"},
    {"id": "design", "label": "Design", "icon": "🏛️"},
    {"id": "amazing-pools", "label": "Amazing pools", "icon": "🏊"},
    {"id": "lakefront", "label": "Lakefront", "icon": "🛶"},
    {"id": "treehouses", "label": "Treehouses", "icon": "🌳"},
    {"id": "tiny-homes", "label": "Tiny homes", "icon": "🏡"},
    {"id": "farms", "label": "Farms", "icon": "🚜"},
    {"id": "mansions", "label": "Mansions", "icon": "🏰"},
]
CATEGORY_IDS = {c["id"] for c in CATEGORIES}

PROPERTY_TYPES = [
    "House", "Apartment", "Villa", "Cabin", "Cottage",
    "Treehouse", "Farm stay", "Houseboat", "Tiny home", "Hotel room",
]

SORTS = {
    "recommended": "(l.rating_avg * (1 + l.review_count / 20.0)) DESC, l.id ASC",
    "price_low": "l.price_per_night ASC, l.id ASC",
    "price_high": "l.price_per_night DESC, l.id ASC",
    "rating": "l.rating_avg DESC, l.review_count DESC, l.id ASC",
    "newest": "l.created_at DESC, l.id DESC",
}


class ServiceError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


def today() -> date:
    return date.today()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


# --------------------------------------------------------------------------- dates & pricing

def parse_date(value: Any, label: str = "date") -> date:
    try:
        return date.fromisoformat(str(value))
    except (TypeError, ValueError):
        raise ServiceError(400, f"Invalid {label}. Use YYYY-MM-DD.")


def parse_range(check_in: Any, check_out: Any) -> tuple[date, date]:
    ci = parse_date(check_in, "check-in date")
    co = parse_date(check_out, "check-out date")
    if co <= ci:
        raise ServiceError(400, "Check-out must be after check-in.")
    if (co - ci).days > MAX_NIGHTS:
        raise ServiceError(400, f"Stays are limited to {MAX_NIGHTS} nights.")
    return ci, co


def price_breakdown(rate: int, cleaning_fee: int, nights: int) -> dict[str, int]:
    subtotal = rate * nights
    service_fee = round(subtotal * SERVICE_FEE_RATE)
    return {
        "nights": nights,
        "nightly_rate": rate,
        "subtotal": subtotal,
        "cleaning_fee": cleaning_fee,
        "service_fee": service_fee,
        "total": subtotal + cleaning_fee + service_fee,
    }


def is_available(conn: sqlite3.Connection, listing_id: int, check_in: str, check_out: str,
                 exclude_booking_id: int | None = None) -> bool:
    """Half-open interval overlap test: [check_in, check_out). Same-day turnover is allowed."""
    sql = ("SELECT 1 FROM bookings WHERE listing_id = ? AND status = 'confirmed' "
           "AND check_in < ? AND check_out > ?")
    args: list[Any] = [listing_id, check_out, check_in]
    if exclude_booking_id:
        sql += " AND id != ?"
        args.append(exclude_booking_id)
    return conn.execute(sql + " LIMIT 1", args).fetchone() is None


# --------------------------------------------------------------------------- serialisation

def _photos_for(conn: sqlite3.Connection, ids: list[int]) -> dict[int, list[str]]:
    out: dict[int, list[str]] = {}
    if not ids:
        return out
    marks = ",".join("?" * len(ids))
    for r in conn.execute(
        f"SELECT listing_id, url FROM listing_photos WHERE listing_id IN ({marks}) "
        "ORDER BY listing_id, position, id", ids):
        out.setdefault(r["listing_id"], []).append(r["url"])
    return out


def _wished_ids(conn: sqlite3.Connection, user_id: int | None, ids: list[int]) -> set[int]:
    if not user_id or not ids:
        return set()
    marks = ",".join("?" * len(ids))
    rows = conn.execute(
        f"SELECT listing_id FROM wishlists WHERE user_id = ? AND listing_id IN ({marks})",
        [user_id, *ids])
    return {r["listing_id"] for r in rows}


def _cards(conn: sqlite3.Connection, rows: list[sqlite3.Row], user_id: int | None) -> list[dict]:
    ids = [r["id"] for r in rows]
    photos = _photos_for(conn, ids)
    wished = _wished_ids(conn, user_id, ids)
    return [{
        "id": r["id"], "title": r["title"], "property_type": r["property_type"],
        "category": r["category"], "city": r["city"], "state": r["state"], "country": r["country"],
        "lat": r["lat"], "lng": r["lng"],
        "price_per_night": r["price_per_night"], "rating_avg": r["rating_avg"],
        "review_count": r["review_count"], "max_guests": r["max_guests"],
        "bedrooms": r["bedrooms"], "beds": r["beds"], "bathrooms": r["bathrooms"],
        "host_name": r["host_name"], "superhost": bool(r["host_superhost"]),
        "photos": photos.get(r["id"], [])[:5], "wishlisted": r["id"] in wished,
    } for r in rows]


_CARD_SELECT = ("SELECT l.*, u.name AS host_name, u.superhost AS host_superhost "
                "FROM listings l JOIN users u ON u.id = l.host_id")


# --------------------------------------------------------------------------- meta & users

def get_meta(conn: sqlite3.Connection) -> dict:
    amenities = [dict(r) for r in conn.execute("SELECT id, name, icon FROM amenities ORDER BY id")]
    price = conn.execute(
        "SELECT MIN(price_per_night) lo, MAX(price_per_night) hi FROM listings WHERE is_active = 1").fetchone()
    return {
        "categories": CATEGORIES, "property_types": PROPERTY_TYPES, "amenities": amenities,
        "price_range": {"min": price["lo"] or 0, "max": price["hi"] or 0},
        "service_fee_rate": SERVICE_FEE_RATE, "max_nights": MAX_NIGHTS,
    }


def list_users(conn: sqlite3.Connection) -> list[dict]:
    return [dict(r) | {"is_host": bool(r["is_host"]), "superhost": bool(r["superhost"])}
            for r in conn.execute("SELECT id, name, email, avatar_url, bio, is_host, superhost, joined_at "
                                  "FROM users ORDER BY id")]


def get_user(conn: sqlite3.Connection, user_id: int | None) -> dict | None:
    if not user_id:
        return None
    r = conn.execute("SELECT id, name, email, avatar_url, bio, is_host, superhost, joined_at "
                     "FROM users WHERE id = ?", (user_id,)).fetchone()
    if not r:
        return None
    return dict(r) | {"is_host": bool(r["is_host"]), "superhost": bool(r["superhost"])}


# --------------------------------------------------------------------------- search

def search_listings(conn: sqlite3.Connection, *, location: str | None = None,
                    check_in: str | None = None, check_out: str | None = None,
                    guests: int | None = None, category: str | None = None,
                    min_price: int | None = None, max_price: int | None = None,
                    property_types: list[str] | None = None, amenities: list[str] | None = None,
                    bedrooms: int | None = None, sort: str = "recommended",
                    page: int = 1, page_size: int = 12, user_id: int | None = None) -> dict:
    where = ["l.is_active = 1"]
    args: list[Any] = []

    if location and location.strip():
        like = f"%{location.strip()}%"
        where.append("(l.city LIKE ? OR l.state LIKE ? OR l.country LIKE ? OR l.title LIKE ?)")
        args += [like] * 4
    if bool(check_in) != bool(check_out):
        raise ServiceError(400, "Provide both check-in and check-out dates.")
    if check_in and check_out:
        ci, co = parse_range(check_in, check_out)
        where.append("NOT EXISTS (SELECT 1 FROM bookings b WHERE b.listing_id = l.id "
                     "AND b.status = 'confirmed' AND b.check_in < ? AND b.check_out > ?)")
        args += [co.isoformat(), ci.isoformat()]
    if guests:
        where.append("l.max_guests >= ?")
        args.append(guests)
    if category and category != "all":
        where.append("l.category = ?")
        args.append(category)
    if min_price is not None:
        where.append("l.price_per_night >= ?")
        args.append(min_price)
    if max_price is not None:
        where.append("l.price_per_night <= ?")
        args.append(max_price)
    if property_types:
        where.append(f"l.property_type IN ({','.join('?' * len(property_types))})")
        args += property_types
    if bedrooms:
        where.append("l.bedrooms >= ?")
        args.append(bedrooms)
    for name in amenities or []:
        where.append("EXISTS (SELECT 1 FROM listing_amenities la JOIN amenities a ON a.id = la.amenity_id "
                     "WHERE la.listing_id = l.id AND a.name = ?)")
        args.append(name)

    page = max(1, page)
    page_size = min(max(1, page_size), PAGE_SIZE_MAX)
    order = SORTS.get(sort, SORTS["recommended"])
    clause = " AND ".join(where)

    total = conn.execute(f"SELECT COUNT(*) c FROM listings l WHERE {clause}", args).fetchone()["c"]
    rows = conn.execute(f"{_CARD_SELECT} WHERE {clause} ORDER BY {order} LIMIT ? OFFSET ?",
                        [*args, page_size, (page - 1) * page_size]).fetchall()
    return {"results": _cards(conn, rows, user_id), "total": total, "page": page,
            "page_size": page_size, "has_more": page * page_size < total}


# --------------------------------------------------------------------------- listing detail

def get_listing(conn: sqlite3.Connection, listing_id: int, user_id: int | None = None) -> dict:
    row = conn.execute(f"{_CARD_SELECT} WHERE l.id = ? AND l.is_active = 1", (listing_id,)).fetchone()
    if not row:
        raise ServiceError(404, "Listing not found.")
    card = _cards(conn, [row], user_id)[0]
    card["photos"] = _photos_for(conn, [listing_id]).get(listing_id, [])
    card["description"] = row["description"]
    card["cleaning_fee"] = row["cleaning_fee"]
    card["host_id"] = row["host_id"]
    card["amenities"] = [dict(r) for r in conn.execute(
        "SELECT a.id, a.name, a.icon FROM listing_amenities la JOIN amenities a ON a.id = la.amenity_id "
        "WHERE la.listing_id = ? ORDER BY a.id", (listing_id,))]
    host = conn.execute(
        "SELECT u.id, u.name, u.avatar_url, u.bio, u.superhost, u.joined_at, "
        "(SELECT COUNT(*) FROM listings WHERE host_id = u.id AND is_active = 1) AS listing_count "
        "FROM users u WHERE u.id = ?", (row["host_id"],)).fetchone()
    card["host"] = dict(host) | {"superhost": bool(host["superhost"])}
    card["reviews"] = [dict(r) for r in conn.execute(
        "SELECT r.id, r.rating, r.comment, r.created_at, u.name AS author, u.avatar_url AS author_avatar "
        "FROM reviews r JOIN users u ON u.id = r.guest_id WHERE r.listing_id = ? "
        "ORDER BY r.created_at DESC, r.id DESC LIMIT 50", (listing_id,))]
    card["booked_ranges"] = get_availability(conn, listing_id)
    return card


def get_availability(conn: sqlite3.Connection, listing_id: int) -> list[dict]:
    rows = conn.execute(
        "SELECT check_in, check_out FROM bookings WHERE listing_id = ? AND status = 'confirmed' "
        "AND check_out >= ? ORDER BY check_in", (listing_id, today().isoformat()))
    return [{"check_in": r["check_in"], "check_out": r["check_out"]} for r in rows]


def quote(conn: sqlite3.Connection, listing_id: int, check_in: str, check_out: str, guests: int) -> dict:
    listing = conn.execute("SELECT * FROM listings WHERE id = ? AND is_active = 1", (listing_id,)).fetchone()
    if not listing:
        raise ServiceError(404, "Listing not found.")
    ci, co = parse_range(check_in, check_out)
    if ci < today():
        raise ServiceError(400, "Check-in can't be in the past.")
    if guests < 1 or guests > listing["max_guests"]:
        raise ServiceError(400, f"This place fits {listing['max_guests']} guests at most.")
    if not is_available(conn, listing_id, ci.isoformat(), co.isoformat()):
        raise ServiceError(409, "Those dates aren't available.")
    return price_breakdown(listing["price_per_night"], listing["cleaning_fee"], (co - ci).days)


# --------------------------------------------------------------------------- bookings

def _new_code(conn: sqlite3.Connection) -> str:
    alphabet = string.ascii_uppercase + string.digits
    while True:
        code = "NST" + "".join(random.choices(alphabet, k=7))
        if not conn.execute("SELECT 1 FROM bookings WHERE confirmation_code = ?", (code,)).fetchone():
            return code


def create_booking(conn: sqlite3.Connection, user_id: int, listing_id: int,
                   check_in: str, check_out: str, guests: int) -> dict:
    ci, co = parse_range(check_in, check_out)
    if ci < today():
        raise ServiceError(400, "Check-in can't be in the past.")
    # BEGIN IMMEDIATE takes the write lock first, so the availability check and insert are atomic
    # even with concurrent requests.
    conn.execute("BEGIN IMMEDIATE")
    try:
        listing = conn.execute("SELECT * FROM listings WHERE id = ? AND is_active = 1", (listing_id,)).fetchone()
        if not listing:
            raise ServiceError(404, "Listing not found.")
        if listing["host_id"] == user_id:
            raise ServiceError(400, "You can't book your own listing.")
        if guests < 1 or guests > listing["max_guests"]:
            raise ServiceError(400, f"This place fits {listing['max_guests']} guests at most.")
        if not is_available(conn, listing_id, ci.isoformat(), co.isoformat()):
            raise ServiceError(409, "Sorry, those dates were just taken. Please choose different dates.")
        p = price_breakdown(listing["price_per_night"], listing["cleaning_fee"], (co - ci).days)
        code = _new_code(conn)
        cur = conn.execute(
            "INSERT INTO bookings (confirmation_code, listing_id, guest_id, check_in, check_out, guests, nights, "
            "nightly_rate, cleaning_fee, service_fee, total, status, created_at) "
            "VALUES (?,?,?,?,?,?,?,?,?,?,?, 'confirmed', ?)",
            (code, listing_id, user_id, ci.isoformat(), co.isoformat(), guests, p["nights"],
             p["nightly_rate"], p["cleaning_fee"], p["service_fee"], p["total"], now_iso()))
        booking_id = cur.lastrowid
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    return get_booking(conn, user_id, booking_id)


_BOOKING_SELECT = (
    "SELECT b.*, l.title, l.city, l.state, l.country, l.property_type, l.host_id, "
    "(SELECT url FROM listing_photos WHERE listing_id = l.id ORDER BY position, id LIMIT 1) AS cover, "
    "(SELECT 1 FROM reviews r WHERE r.booking_id = b.id) AS reviewed, "
    "g.name AS guest_name, g.avatar_url AS guest_avatar "
    "FROM bookings b JOIN listings l ON l.id = b.listing_id JOIN users g ON g.id = b.guest_id ")


def _booking_dict(r: sqlite3.Row) -> dict:
    past = r["check_out"] <= today().isoformat()
    return {
        "id": r["id"], "confirmation_code": r["confirmation_code"], "listing_id": r["listing_id"],
        "title": r["title"], "city": r["city"], "state": r["state"], "country": r["country"],
        "property_type": r["property_type"], "cover": r["cover"],
        "check_in": r["check_in"], "check_out": r["check_out"], "guests": r["guests"],
        "nights": r["nights"], "nightly_rate": r["nightly_rate"], "cleaning_fee": r["cleaning_fee"],
        "service_fee": r["service_fee"], "total": r["total"], "status": r["status"],
        "created_at": r["created_at"], "guest_name": r["guest_name"], "guest_avatar": r["guest_avatar"],
        "is_past": past, "reviewed": bool(r["reviewed"]),
        "can_review": past and r["status"] == "confirmed" and not r["reviewed"],
        "can_cancel": (not past) and r["status"] == "confirmed" and r["check_in"] > today().isoformat(),
    }


def get_booking(conn: sqlite3.Connection, user_id: int, booking_id: int) -> dict:
    r = conn.execute(f"{_BOOKING_SELECT} WHERE b.id = ?", (booking_id,)).fetchone()
    if not r or (r["guest_id"] != user_id and r["host_id"] != user_id):
        raise ServiceError(404, "Booking not found.")
    return _booking_dict(r)


def list_my_bookings(conn: sqlite3.Connection, user_id: int) -> list[dict]:
    rows = conn.execute(f"{_BOOKING_SELECT} WHERE b.guest_id = ? ORDER BY b.check_in DESC", (user_id,))
    return [_booking_dict(r) for r in rows]


def cancel_booking(conn: sqlite3.Connection, user_id: int, booking_id: int) -> dict:
    r = conn.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
    if not r or r["guest_id"] != user_id:
        raise ServiceError(404, "Booking not found.")
    if r["status"] == "cancelled":
        raise ServiceError(409, "This booking is already cancelled.")
    if r["check_in"] <= today().isoformat():
        raise ServiceError(400, "Trips that have started can't be cancelled.")
    conn.execute("UPDATE bookings SET status = 'cancelled' WHERE id = ?", (booking_id,))
    return get_booking(conn, user_id, booking_id)


# --------------------------------------------------------------------------- reviews

def add_review(conn: sqlite3.Connection, user_id: int, listing_id: int, booking_id: int,
               rating: int, comment: str) -> dict:
    comment = (comment or "").strip()
    if not 1 <= int(rating) <= 5:
        raise ServiceError(422, "Rating must be between 1 and 5.")
    if len(comment) < 5:
        raise ServiceError(422, "Please write a few words about your stay.")
    b = conn.execute("SELECT * FROM bookings WHERE id = ? AND listing_id = ?", (booking_id, listing_id)).fetchone()
    if not b or b["guest_id"] != user_id or b["status"] != "confirmed":
        raise ServiceError(403, "You can only review stays you have completed.")
    if b["check_out"] > today().isoformat():
        raise ServiceError(403, "You can review once your stay is over.")
    if conn.execute("SELECT 1 FROM reviews WHERE booking_id = ?", (booking_id,)).fetchone():
        raise ServiceError(409, "You've already reviewed this stay.")
    conn.execute("INSERT INTO reviews (listing_id, guest_id, booking_id, rating, comment, created_at) "
                 "VALUES (?,?,?,?,?,?)", (listing_id, user_id, booking_id, int(rating), comment, now_iso()))
    recompute_rating(conn, listing_id)
    return {"ok": True}


def recompute_rating(conn: sqlite3.Connection, listing_id: int) -> None:
    conn.execute(
        "UPDATE listings SET "
        "rating_avg = COALESCE((SELECT ROUND(AVG(rating), 2) FROM reviews WHERE listing_id = ?), 0), "
        "review_count = (SELECT COUNT(*) FROM reviews WHERE listing_id = ?) WHERE id = ?",
        (listing_id, listing_id, listing_id))


# --------------------------------------------------------------------------- wishlist

def toggle_wishlist(conn: sqlite3.Connection, user_id: int, listing_id: int, on: bool) -> dict:
    if not conn.execute("SELECT 1 FROM listings WHERE id = ? AND is_active = 1", (listing_id,)).fetchone():
        raise ServiceError(404, "Listing not found.")
    if on:
        conn.execute("INSERT OR IGNORE INTO wishlists (user_id, listing_id, created_at) VALUES (?,?,?)",
                     (user_id, listing_id, now_iso()))
    else:
        conn.execute("DELETE FROM wishlists WHERE user_id = ? AND listing_id = ?", (user_id, listing_id))
    return {"listing_id": listing_id, "wishlisted": on}


def list_wishlist(conn: sqlite3.Connection, user_id: int) -> list[dict]:
    rows = conn.execute(
        f"{_CARD_SELECT} JOIN wishlists w ON w.listing_id = l.id "
        "WHERE w.user_id = ? AND l.is_active = 1 ORDER BY w.created_at DESC", (user_id,)).fetchall()
    return _cards(conn, rows, user_id)


# --------------------------------------------------------------------------- host: listing CRUD

def _int(data: dict, key: str, lo: int, hi: int, default: int | None = None) -> int:
    raw = data.get(key, default)
    try:
        val = int(raw)
    except (TypeError, ValueError):
        raise ServiceError(422, f"{key.replace('_', ' ').capitalize()} must be a number.")
    if not lo <= val <= hi:
        raise ServiceError(422, f"{key.replace('_', ' ').capitalize()} must be between {lo} and {hi}.")
    return val


def _clean_listing(conn: sqlite3.Connection, data: dict) -> dict:
    title = str(data.get("title", "")).strip()
    if not 3 <= len(title) <= 100:
        raise ServiceError(422, "Title must be between 3 and 100 characters.")
    description = str(data.get("description", "")).strip()
    if len(description) < 10:
        raise ServiceError(422, "Description must be at least 10 characters.")
    if data.get("property_type") not in PROPERTY_TYPES:
        raise ServiceError(422, "Choose a valid property type.")
    if data.get("category") not in CATEGORY_IDS:
        raise ServiceError(422, "Choose a valid category.")
    city = str(data.get("city", "")).strip()
    country = str(data.get("country", "")).strip()
    if not city or not country:
        raise ServiceError(422, "City and country are required.")

    photos = [str(u).strip() for u in (data.get("photos") or []) if str(u).strip()]
    if not photos:
        raise ServiceError(422, "Add at least one photo.")
    if len(photos) > 20:
        raise ServiceError(422, "You can add up to 20 photos.")
    for u in photos:
        if not (u.startswith("http://") or u.startswith("https://") or u.startswith("data:image/")):
            raise ServiceError(422, "Photos must be image URLs.")

    names = list(dict.fromkeys(data.get("amenities") or []))
    known = {r["name"]: r["id"] for r in conn.execute("SELECT id, name FROM amenities")}
    unknown = [n for n in names if n not in known]
    if unknown:
        raise ServiceError(422, f"Unknown amenities: {', '.join(unknown)}")

    def _float(key: str) -> float | None:
        v = data.get(key)
        if v in (None, ""):
            return None
        try:
            return float(v)
        except (TypeError, ValueError):
            raise ServiceError(422, f"{key} must be a number.")

    return {
        "title": title, "description": description, "property_type": data["property_type"],
        "category": data["category"], "city": city, "state": str(data.get("state", "")).strip(),
        "country": country, "lat": _float("lat"), "lng": _float("lng"),
        "price_per_night": _int(data, "price_per_night", 1, 1_000_000),
        "cleaning_fee": _int(data, "cleaning_fee", 0, 1_000_000, 0),
        "max_guests": _int(data, "max_guests", 1, 32),
        "bedrooms": _int(data, "bedrooms", 0, 50, 1), "beds": _int(data, "beds", 1, 50, 1),
        "bathrooms": float(_int(data, "bathrooms", 0, 50, 1)),
        "photos": photos, "amenity_ids": [known[n] for n in names],
    }


def _write_children(conn: sqlite3.Connection, listing_id: int, c: dict) -> None:
    conn.execute("DELETE FROM listing_photos WHERE listing_id = ?", (listing_id,))
    conn.execute("DELETE FROM listing_amenities WHERE listing_id = ?", (listing_id,))
    conn.executemany("INSERT INTO listing_photos (listing_id, url, position) VALUES (?,?,?)",
                     [(listing_id, u, i) for i, u in enumerate(c["photos"])])
    conn.executemany("INSERT INTO listing_amenities (listing_id, amenity_id) VALUES (?,?)",
                     [(listing_id, a) for a in c["amenity_ids"]])


def create_listing(conn: sqlite3.Connection, user_id: int, data: dict) -> dict:
    user = get_user(conn, user_id)
    if not user or not user["is_host"]:
        raise ServiceError(403, "Switch to a host account to create listings.")
    c = _clean_listing(conn, data)
    conn.execute("BEGIN IMMEDIATE")
    try:
        cur = conn.execute(
            "INSERT INTO listings (host_id, title, description, property_type, category, city, state, country, "
            "lat, lng, price_per_night, cleaning_fee, max_guests, bedrooms, beds, bathrooms, created_at) "
            "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (user_id, c["title"], c["description"], c["property_type"], c["category"], c["city"], c["state"],
             c["country"], c["lat"], c["lng"], c["price_per_night"], c["cleaning_fee"], c["max_guests"],
             c["bedrooms"], c["beds"], c["bathrooms"], now_iso()))
        listing_id = cur.lastrowid
        _write_children(conn, listing_id, c)
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    return get_listing(conn, listing_id, user_id)


def _owned(conn: sqlite3.Connection, user_id: int, listing_id: int) -> sqlite3.Row:
    r = conn.execute("SELECT * FROM listings WHERE id = ? AND is_active = 1", (listing_id,)).fetchone()
    if not r:
        raise ServiceError(404, "Listing not found.")
    if r["host_id"] != user_id:
        raise ServiceError(403, "You can only manage your own listings.")
    return r


def update_listing(conn: sqlite3.Connection, user_id: int, listing_id: int, data: dict) -> dict:
    _owned(conn, user_id, listing_id)
    c = _clean_listing(conn, data)
    conn.execute("BEGIN IMMEDIATE")
    try:
        conn.execute(
            "UPDATE listings SET title=?, description=?, property_type=?, category=?, city=?, state=?, country=?, "
            "lat=?, lng=?, price_per_night=?, cleaning_fee=?, max_guests=?, bedrooms=?, beds=?, bathrooms=? "
            "WHERE id = ?",
            (c["title"], c["description"], c["property_type"], c["category"], c["city"], c["state"], c["country"],
             c["lat"], c["lng"], c["price_per_night"], c["cleaning_fee"], c["max_guests"], c["bedrooms"],
             c["beds"], c["bathrooms"], listing_id))
        _write_children(conn, listing_id, c)
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    return get_listing(conn, listing_id, user_id)


def delete_listing(conn: sqlite3.Connection, user_id: int, listing_id: int) -> dict:
    """Soft delete: hides the listing but keeps past bookings/reviews intact for guests' trip history."""
    _owned(conn, user_id, listing_id)
    upcoming = conn.execute(
        "SELECT COUNT(*) c FROM bookings WHERE listing_id = ? AND status = 'confirmed' AND check_out > ?",
        (listing_id, today().isoformat())).fetchone()["c"]
    if upcoming:
        raise ServiceError(409, f"This listing has {upcoming} upcoming booking(s). "
                                "Wait until they finish before deleting it.")
    conn.execute("UPDATE listings SET is_active = 0 WHERE id = ?", (listing_id,))
    conn.execute("DELETE FROM wishlists WHERE listing_id = ?", (listing_id,))
    return {"ok": True}


def host_listings(conn: sqlite3.Connection, user_id: int) -> list[dict]:
    rows = conn.execute(f"{_CARD_SELECT} WHERE l.host_id = ? AND l.is_active = 1 ORDER BY l.created_at DESC, l.id DESC",
                        (user_id,)).fetchall()
    cards = _cards(conn, rows, user_id)
    t = today().isoformat()
    for card in cards:
        s = conn.execute(
            "SELECT SUM(CASE WHEN check_out > ? THEN 1 ELSE 0 END) upcoming, COUNT(*) total "
            "FROM bookings WHERE listing_id = ? AND status = 'confirmed'", (t, card["id"])).fetchone()
        card["upcoming_bookings"] = s["upcoming"] or 0
        card["total_bookings"] = s["total"] or 0
    return cards


def host_bookings(conn: sqlite3.Connection, user_id: int) -> dict:
    rows = conn.execute(f"{_BOOKING_SELECT} WHERE l.host_id = ? ORDER BY b.check_in DESC", (user_id,)).fetchall()
    bookings = [_booking_dict(r) for r in rows]
    earned = sum(b["nights"] * b["nightly_rate"] + b["cleaning_fee"] for b in bookings if b["status"] == "confirmed")
    upcoming = sum(1 for b in bookings if b["status"] == "confirmed" and not b["is_past"])
    return {"bookings": bookings, "stats": {"upcoming": upcoming, "earnings": earned, "total": len(bookings)}}
