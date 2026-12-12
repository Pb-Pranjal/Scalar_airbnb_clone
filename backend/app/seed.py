"""Seed data: users, amenities, listings with photos, bookings and reviews.

All dates are relative to "today" so the demo always has upcoming and past stays.
Photo paths use themed local pools when present, with existing avatar assets as a
safe seed-time fallback while the pools are being assembled.
"""
from __future__ import annotations

import random
import sqlite3
from datetime import timedelta

from . import services as svc

AMENITIES = [
    ("Wifi", "📶"), ("Kitchen", "🍳"), ("Free parking", "🅿️"), ("Air conditioning", "❄️"),
    ("Pool", "🏊"), ("Hot tub", "♨️"), ("Washer", "🧺"), ("TV", "📺"), ("Heating", "🔥"),
    ("Dedicated workspace", "💻"), ("BBQ grill", "🍖"), ("Beach access", "🏖️"),
    ("Fireplace", "🪵"), ("Gym", "🏋️"), ("Pets allowed", "🐾"), ("Breakfast", "🥐"),
    ("EV charger", "🔌"), ("Garden", "🌿"), ("Balcony", "🌇"),
]

# id, name, email, bio, is_host, superhost, avatar index, joined
USERS = [
    (1, "Arjun Mehta", "arjun@nestly.test", "Born in Goa, hosting travellers since 2018. I love sharing local food spots.", 1, 1, 12, "2018-03-14"),
    (2, "Isabella Rossi", "isabella@nestly.test", "Interior designer who restores old homes into warm, characterful stays.", 1, 1, 47, "2017-06-02"),
    (3, "Kavya Nair", "kavya@nestly.test", "Running family homestays across Kerala and Rajasthan. Chai is always on.", 1, 0, 32, "2020-01-20"),
    (4, "Liam Carter", "liam@nestly.test", "Travel photographer. My places are picked for the light and the quiet.", 1, 1, 15, "2019-09-11"),
    (5, "Priya Sharma", "priya@nestly.test", "Weekend explorer from Delhi.", 0, 0, 44, "2022-05-08"),
    (6, "Rohan Verma", "rohan@nestly.test", "Always chasing the next sunrise.", 0, 0, 33, "2021-11-30"),
    (7, "Sofia Alvarez", "sofia@nestly.test", "Foodie. Collector of tiny souvenirs.", 0, 0, 5, "2021-02-17"),
    (8, "Ananya Iyer", "ananya@nestly.test", "Books, beaches and good coffee.", 0, 0, 25, "2023-01-09"),
    (9, "Daniel Kim", "daniel@nestly.test", "Digital nomad, 14 countries and counting.", 0, 0, 52, "2020-08-21"),
    (10, "Mei Tanaka", "mei@nestly.test", "Slow travel enthusiast.", 0, 0, 9, "2022-12-01"),
]
DEMO_GUEST_ID = 5

# title, type, category, city, state, country, lat, lng, price, guests, bedrooms, beds, baths, host
LISTINGS = [
    ("Cliffside villa with infinity pool", "Villa", "amazing-pools", "Anjuna", "Goa", "India", 15.5736, 73.7413, 14500, 8, 4, 5, 4, 1),
    ("Beachfront bungalow steps from the sand", "House", "beachfront", "Palolem", "Goa", "India", 15.0100, 74.0232, 6200, 4, 2, 2, 2, 1),
    ("Heritage haveli with a courtyard", "Villa", "design", "Jaipur", "Rajasthan", "India", 26.9124, 75.7873, 9800, 6, 3, 4, 3, 3),
    ("Lake-view studio in the old city", "Apartment", "lakefront", "Udaipur", "Rajasthan", "India", 24.5854, 73.7125, 4200, 2, 1, 1, 1, 3),
    ("Tea estate cottage above the clouds", "Cottage", "countryside", "Munnar", "Kerala", "India", 10.0889, 77.0595, 5400, 4, 2, 2, 2, 3),
    ("Floating houseboat on the backwaters", "Houseboat", "lakefront", "Alleppey", "Kerala", "India", 9.4981, 76.3388, 8900, 4, 2, 2, 2, 3),
    ("Pine-forest cabin with a fireplace", "Cabin", "cabins", "Manali", "Himachal Pradesh", "India", 32.2396, 77.1887, 5800, 5, 2, 3, 2, 1),
    ("Himalayan view tiny home", "Tiny home", "tiny-homes", "Kasauli", "Himachal Pradesh", "India", 30.8985, 76.9650, 3600, 2, 1, 1, 1, 1),
    ("Treehouse in the coffee forest", "Treehouse", "treehouses", "Coorg", "Karnataka", "India", 12.3375, 75.8069, 7200, 3, 1, 2, 1, 3),
    ("Farm stay among mango orchards", "Farm stay", "farms", "Ratnagiri", "Maharashtra", "India", 16.9902, 73.3120, 4800, 6, 3, 4, 2, 1),
    ("Modern loft in Bandra", "Apartment", "design", "Mumbai", "Maharashtra", "India", 19.0596, 72.8295, 7500, 3, 1, 2, 1, 1),
    ("Sea-facing penthouse in South Mumbai", "Apartment", "amazing-views", "Mumbai", "Maharashtra", "India", 18.9220, 72.8347, 16800, 5, 2, 3, 3, 2),
    ("Desert dome under a sky of stars", "Tiny home", "tiny-homes", "Jaisalmer", "Rajasthan", "India", 26.9157, 70.9083, 5100, 4, 1, 2, 1, 3),
    ("Riverside cottage near the ghats", "Cottage", "trending", "Rishikesh", "Uttarakhand", "India", 30.0869, 78.2676, 3900, 4, 2, 2, 1, 1),
    ("Hilltop mansion with valley views", "House", "mansions", "Mussoorie", "Uttarakhand", "India", 30.4598, 78.0644, 18500, 10, 5, 6, 5, 2),
    ("Hillside homestay facing Kanchenjunga", "House", "amazing-views", "Darjeeling", "West Bengal", "India", 27.0410, 88.2663, 4400, 4, 2, 3, 2, 3),
    ("Palace-view suite in the blue city", "Hotel room", "mansions", "Jodhpur", "Rajasthan", "India", 26.2389, 73.0243, 11200, 3, 1, 1, 1, 2),
    ("Beach shack with hammocks", "Cottage", "beachfront", "Varkala", "Kerala", "India", 8.7379, 76.7163, 3200, 3, 1, 2, 1, 3),
    ("Garden apartment in a leafy neighbourhood", "Apartment", "trending", "New Delhi", "Delhi", "India", 28.5535, 77.2588, 5600, 4, 2, 2, 2, 4),
    ("Lakeside villa with a private deck", "Villa", "lakefront", "Nainital", "Uttarakhand", "India", 29.3919, 79.4542, 9100, 7, 3, 4, 3, 1),
    ("Whitewashed cave house over the caldera", "House", "amazing-views", "Oia", "Santorini", "Greece", 36.4618, 25.3753, 21000, 4, 2, 2, 2, 2),
    ("Tuscan farmhouse with a vineyard", "Farm stay", "farms", "Chianti", "Tuscany", "Italy", 43.4690, 11.2530, 16500, 8, 4, 5, 3, 2),
    ("Alpine chalet next to the slopes", "Cabin", "cabins", "Zermatt", "Valais", "Switzerland", 46.0207, 7.7491, 32000, 6, 3, 4, 2, 4),
    ("Jungle villa with a private pool", "Villa", "amazing-pools", "Ubud", "Bali", "Indonesia", -8.5069, 115.2625, 12500, 4, 2, 2, 2, 4),
    ("Beachfront villa with sunset terrace", "Villa", "beachfront", "Phuket", "Phuket", "Thailand", 7.8804, 98.3923, 17500, 6, 3, 4, 3, 4),
    ("Scandinavian cabin by the fjord", "Cabin", "design", "Reine", "Nordland", "Norway", 67.9328, 13.0884, 19500, 4, 2, 3, 1, 2),
    ("Island bungalow over turquoise water", "House", "amazing-views", "Maafushi", "Kaafu Atoll", "Maldives", 3.9427, 73.4900, 28000, 2, 1, 1, 1, 4),
    ("Tiled apartment in the old quarter", "Apartment", "design", "Lisbon", "Lisbon", "Portugal", 38.7139, -9.1394, 8800, 4, 2, 3, 1, 2),
    ("Traditional townhouse with a tea room", "House", "trending", "Kyoto", "Kyoto", "Japan", 35.0116, 135.7681, 13500, 4, 2, 3, 1, 4),
    ("Honey-stone cottage in the Cotswolds", "Cottage", "countryside", "Bibury", "Gloucestershire", "United Kingdom", 51.7600, -1.8330, 12800, 4, 2, 2, 1, 2),
    ("Treehouse among the redwoods", "Treehouse", "treehouses", "Santa Cruz", "California", "United States", 36.9741, -122.0308, 15200, 2, 1, 1, 1, 4),
    ("Lakeside villa with a boat dock", "Villa", "lakefront", "Bellagio", "Lombardy", "Italy", 45.9870, 9.2590, 34000, 8, 4, 5, 4, 2),
    ("Desert tiny home with a hot tub", "Tiny home", "tiny-homes", "Joshua Tree", "California", "United States", 34.1347, -116.3131, 9500, 2, 1, 1, 1, 4),
    ("Moroccan riad with a rooftop terrace", "House", "design", "Marrakech", "Marrakech-Safi", "Morocco", 31.6295, -7.9811, 7800, 6, 3, 4, 3, 2),
    # Additional India inventory: enough depth for the home destination rows and category chips.
    ("Palm grove beach villa with a plunge pool", "Villa", "beachfront", "Candolim", "Goa", "India", 15.5170, 73.7620, 11800, 6, 3, 4, 3, 1),
    ("Quiet beach cottage beside the dunes", "Cottage", "beachfront", "Agonda", "Goa", "India", 15.0300, 73.9860, 5600, 4, 2, 2, 1, 1),
    ("Sea-view home above Vagator beach", "House", "beachfront", "Vagator", "Goa", "India", 15.6000, 73.7350, 8400, 5, 2, 3, 2, 2),
    ("Courtyard villa with a tiled pool", "Villa", "amazing-pools", "Assagao", "Goa", "India", 15.6100, 73.7700, 15200, 8, 4, 5, 4, 4),
    ("Mango orchard pool house", "Villa", "amazing-pools", "Siolim", "Goa", "India", 15.6160, 73.7670, 12600, 6, 3, 4, 3, 3),
    ("Portuguese home with a garden pool", "House", "amazing-pools", "Saligao", "Goa", "India", 15.5530, 73.7900, 9900, 5, 2, 3, 2, 2),
    ("Forest cabin with a cedar hot tub", "Cabin", "cabins", "Sethan", "Himachal Pradesh", "India", 32.2850, 77.2100, 6800, 4, 2, 2, 1, 1),
    ("Stone cottage below the Dhauladhar peaks", "Cottage", "cabins", "Bir", "Himachal Pradesh", "India", 32.0400, 76.7200, 4900, 3, 1, 2, 1, 3),
    ("Pine lodge on a quiet Manali slope", "Cabin", "cabins", "Naggar", "Himachal Pradesh", "India", 32.1140, 77.1740, 6100, 5, 2, 3, 2, 4),
    ("A-frame hideaway among deodar trees", "Cabin", "cabins", "Jibhi", "Himachal Pradesh", "India", 31.5860, 77.3460, 5200, 4, 2, 2, 1, 2),
    ("Tea garden cottage with a mountain porch", "Cottage", "countryside", "Vagamon", "Kerala", "India", 9.6860, 76.9060, 5700, 4, 2, 2, 2, 3),
    ("Cardamom plantation farmhouse", "Farm stay", "countryside", "Thekkady", "Kerala", "India", 9.6030, 77.1680, 6400, 6, 3, 4, 2, 1),
    ("Pepper farm cottage in the high ranges", "Cottage", "countryside", "Wayanad", "Kerala", "India", 11.6850, 76.1320, 5200, 4, 2, 2, 1, 4),
    ("Lotus pond homestead in the paddy fields", "Farm stay", "countryside", "Kumarakom", "Kerala", "India", 9.6170, 76.4300, 5900, 5, 2, 3, 2, 2),
    ("Designer home in a restored Jaipur haveli", "Villa", "design", "Jaipur", "Rajasthan", "India", 26.9230, 75.8130, 10800, 6, 3, 4, 3, 3),
    ("Indigo courtyard house in the old city", "House", "design", "Jodhpur", "Rajasthan", "India", 26.2970, 73.0240, 7600, 4, 2, 2, 2, 2),
    ("Lake palace apartment with a terrace", "Apartment", "lakefront", "Udaipur", "Rajasthan", "India", 24.5790, 73.6830, 8900, 4, 2, 2, 2, 1),
    ("Quiet cottage on Naini Lake", "Cottage", "lakefront", "Nainital", "Uttarakhand", "India", 29.3850, 79.4630, 6800, 4, 2, 2, 1, 4),
    ("Pine cabin above Bhimtal lake", "Cabin", "lakefront", "Bhimtal", "Uttarakhand", "India", 29.3440, 79.5620, 6300, 5, 2, 3, 2, 2),
    ("Riverside treehouse over the Kaveri", "Treehouse", "treehouses", "Madikeri", "Karnataka", "India", 12.4240, 75.7380, 7800, 3, 1, 2, 1, 3),
    ("Canopy cabin in a Coorg coffee estate", "Treehouse", "treehouses", "Kushalnagar", "Karnataka", "India", 12.4570, 75.9610, 6900, 4, 2, 2, 1, 1),
    ("Bamboo tree lodge above the tea valley", "Treehouse", "treehouses", "Munnar", "Kerala", "India", 10.0890, 77.0600, 7400, 3, 1, 2, 1, 2),
    ("Rainforest canopy stay with a forest deck", "Treehouse", "treehouses", "Wayanad", "Kerala", "India", 11.6050, 76.0830, 8200, 4, 2, 2, 1, 4),
    ("Compact cedar cabin with a valley window", "Tiny home", "tiny-homes", "Lansdowne", "Uttarakhand", "India", 29.8380, 78.6860, 4300, 2, 1, 1, 1, 1),
    ("Minimal hillside pod near the river", "Tiny home", "tiny-homes", "Rishikesh", "Uttarakhand", "India", 30.1220, 78.3240, 3900, 2, 1, 1, 1, 3),
    ("Desert sky dome with a private deck", "Tiny home", "tiny-homes", "Jaisalmer", "Rajasthan", "India", 26.9030, 70.9120, 5400, 3, 1, 2, 1, 2),
    ("Earth-built desert pod near the dunes", "Tiny home", "tiny-homes", "Pushkar", "Rajasthan", "India", 26.4890, 74.5510, 4100, 2, 1, 1, 1, 4),
    ("Mango orchard farm stay with a verandah", "Farm stay", "farms", "Ratnagiri", "Maharashtra", "India", 16.9940, 73.3120, 4600, 6, 3, 4, 2, 1),
    ("Pepper and coffee plantation bungalow", "Farm stay", "farms", "Chikmagalur", "Karnataka", "India", 13.3160, 75.7730, 6200, 5, 2, 3, 2, 3),
    ("Paddy field homestay with a breakfast garden", "Farm stay", "farms", "Alleppey", "Kerala", "India", 9.4980, 76.3380, 5100, 5, 2, 3, 2, 2),
    ("Tea estate farmhouse with sunrise views", "Farm stay", "farms", "Coonoor", "Tamil Nadu", "India", 11.3540, 76.7950, 6700, 6, 3, 4, 2, 4),
    ("Riverside estate bungalow near the ghats", "Villa", "amazing-views", "Rishikesh", "Uttarakhand", "India", 30.1030, 78.2870, 9600, 6, 3, 4, 3, 1),
    ("Tea valley home with a wide mountain balcony", "House", "amazing-views", "Darjeeling", "West Bengal", "India", 27.0410, 88.2660, 5800, 4, 2, 3, 2, 3),
    ("Clifftop cottage looking over the Arabian Sea", "Cottage", "amazing-views", "Varkala", "Kerala", "India", 8.7370, 76.7160, 6300, 3, 1, 2, 1, 2),
    ("Pine ridge lodge with a Himalayan panorama", "House", "amazing-views", "Kasauli", "Himachal Pradesh", "India", 30.8980, 76.9650, 7600, 5, 2, 3, 2, 4),
    ("Heritage mansion with a marble courtyard", "Villa", "mansions", "Jaipur", "Rajasthan", "India", 26.9120, 75.7870, 22800, 10, 5, 7, 5, 2),
    ("Tea planter's bungalow with a private lawn", "House", "mansions", "Darjeeling", "West Bengal", "India", 27.0500, 88.2670, 18400, 8, 4, 5, 4, 3),
    ("Hill estate mansion with a heated pool", "Villa", "mansions", "Ooty", "Tamil Nadu", "India", 11.4100, 76.6950, 24900, 10, 5, 6, 5, 4),
    ("Quiet riverside house near the old market", "House", "trending", "Rishikesh", "Uttarakhand", "India", 30.0860, 78.2680, 4700, 4, 2, 2, 1, 1),
    ("Light-filled city apartment by the lake", "Apartment", "trending", "Udaipur", "Rajasthan", "India", 24.5850, 73.7120, 5200, 3, 1, 2, 1, 2),
    ("Garden bungalow close to Fort Kochi", "House", "trending", "Kochi", "Kerala", "India", 9.9660, 76.2430, 6100, 4, 2, 2, 2, 3),
    ("Courtyard pool villa in a quiet Goa lane", "Villa", "amazing-pools", "Parra", "Goa", "India", 15.5900, 73.7850, 13700, 6, 3, 4, 3, 1),
    ("Walled garden palace home in Jaipur", "Villa", "mansions", "Jaipur", "Rajasthan", "India", 26.9350, 75.8120, 26500, 12, 6, 8, 6, 2),
]

CATEGORY_AMENITIES = {
    "amazing-pools": ["Pool", "Garden", "BBQ grill"],
    "beachfront": ["Beach access", "Balcony"],
    "cabins": ["Fireplace", "Heating"],
    "countryside": ["Garden", "Breakfast"],
    "design": ["Dedicated workspace", "Balcony"],
    "lakefront": ["Balcony", "BBQ grill"],
    "treehouses": ["Garden", "Breakfast"],
    "tiny-homes": ["Hot tub", "Heating"],
    "farms": ["Garden", "BBQ grill", "Pets allowed"],
    "mansions": ["Pool", "Gym", "Garden"],
    "amazing-views": ["Balcony", "Hot tub"],
    "trending": ["Dedicated workspace", "Washer"],
}

INTRO = {
    "amazing-pools": "Spend your days in the private pool and your evenings under the open sky.",
    "beachfront": "Wake up to the sound of waves — the sand is only a few steps from your door.",
    "cabins": "A warm, wood-panelled hideaway made for slow mornings and long evenings by the fire.",
    "countryside": "Quiet lanes, birdsong and fresh air: this is the countryside at its most soothing.",
    "design": "Thoughtfully designed with local craft, natural textures and plenty of natural light.",
    "lakefront": "Water views from nearly every room, with a deck made for watching the light change.",
    "treehouses": "Perched among the canopy, this stay feels like a grown-up version of a childhood dream.",
    "tiny-homes": "Small on footprint, big on charm — every inch has been designed to feel like a retreat.",
    "farms": "Pick your own produce, meet the animals and enjoy farm-fresh meals at a slower pace.",
    "mansions": "Generous, grand and perfect for gatherings, with space for everyone to spread out.",
    "amazing-views": "The view is the star here — floor-to-ceiling windows frame it from every angle.",
    "trending": "One of the most-loved stays in the area, a favourite with travellers this season.",
}

COMMENTS = [
    "Absolutely loved our stay. The host was incredibly responsive and the place was spotless.",
    "Exactly as pictured, and the location was perfect. We'd come back in a heartbeat.",
    "Beautiful space with thoughtful touches everywhere. Slept better than we have in months.",
    "Great value and a really comfortable bed. Check-in was smooth and easy.",
    "The view alone is worth it. Mornings on the terrace were the highlight of our trip.",
    "Cosy, clean and quiet. Good local recommendations from the host too.",
    "A little tricky to find after dark, but once we arrived it was a lovely retreat.",
    "Perfect for a family getaway. The kids did not want to leave.",
    "Stylish interiors and a well-equipped kitchen. Would happily recommend to friends.",
    "Peaceful and private. Exactly the reset we needed.",
    "Host went above and beyond to make our anniversary special. Thank you!",
    "Comfortable, charming and close to everything. Hot water took a minute but no complaints.",
]

HOST_ABOUT = [
    "You'll have the whole place to yourself, and I'm always a message away if you need anything.",
    "I'm happy to share my favourite cafés, walks and hidden spots in the area.",
    "The space is kept simple and calm so you can properly switch off.",
]


def _description(rng: random.Random, title: str, city: str, country: str, category: str,
                 beds: int, baths: float, guests: int) -> str:
    return (f"{INTRO[category]}\n\n"
            f"{title} sleeps up to {guests} guests across {beds} bed{'s' if beds != 1 else ''} with "
            f"{int(baths)} bathroom{'s' if int(baths) != 1 else ''}. It's in {city}, {country}, close to local "
            f"restaurants, markets and the best things the area has to offer.\n\n"
            f"{rng.choice(HOST_ABOUT)}")


PHOTO_THEME = {
    "amazing-pools": "pool-villa", "beachfront": "beach", "cabins": "mountain-cabin",
    "countryside": "countryside", "design": "city-design", "lakefront": "lake",
    "treehouses": "treehouse", "tiny-homes": "tiny-home", "farms": "farm",
    "mansions": "mansion", "amazing-views": "mountain-cabin", "trending": "countryside",
}


def _photo_urls(index: int, category: str, title: str, property_type: str,
                city: str, state: str) -> list[str]:
    """Select only present pool files, matching the listing and spreading row covers."""
    from pathlib import Path

    public = Path(__file__).resolve().parents[2] / "frontend" / "public"
    theme = _photo_theme(category, property_type, title, state)

    pool = public / "listings" / "pool" / theme
    available = sorted(
        int(path.stem)
        for path in pool.glob("*.jpg")
        if path.is_file() and path.stem.isdigit()
    )
    if not available:
        raise RuntimeError(f"No usable photos found in theme pool: {pool}")

    # Home destination rows are keyed by state. Other destinations are keyed by city.
    home_rows = {"Goa", "Rajasthan", "Kerala", "Uttarakhand"}
    row_key = state if state in home_rows else city
    same_row_theme_count = 0
    for previous in LISTINGS[:index - 1]:
        p_title, p_type, p_category, p_city, p_state = previous[:5]
        previous_row = p_state if p_state in home_rows else p_city
        if previous_row == row_key and _photo_theme(p_category, p_type, p_title, p_state) == theme:
            same_row_theme_count += 1
    first = same_row_theme_count % len(available)
    photo_count = min(3 + index % 2, len(available))
    chosen = [available[(first + offset) % len(available)] for offset in range(photo_count)]
    return [f"/listings/pool/{theme}/{photo}.jpg" for photo in chosen]


def _photo_theme(category: str, property_type: str, title: str, state: str) -> str:
    """Resolve a pool theme for row-level cover rotation and photo selection."""
    title_lower = title.lower()
    type_lower = property_type.lower()
    if type_lower == "houseboat":
        return "backwater-houseboat"
    if category == "mansions":
        return "mansion"
    if any(word in title_lower for word in ("haveli", "fort")) or (state == "Rajasthan" and category == "design"):
        return "fort-haveli"
    if category == "amazing-pools":
        return "pool-villa"
    if category == "beachfront":
        return "beach"
    if type_lower == "cabin":
        return "mountain-cabin"
    if type_lower == "treehouse" or category == "treehouses":
        return "treehouse"
    if type_lower == "farm stay" or category == "farms":
        return "farm"
    if category == "amazing-views":
        if any(word in title_lower for word in ("sea", "beach", "cliff", "coast", "island", "turquoise water")):
            return "beach"
        if any(word in title_lower for word in ("river", "riverside", "ghats")):
            return "countryside"
        return "mountain-cabin"
    return PHOTO_THEME[category]


def seed(conn: sqlite3.Connection) -> bool:
    """Populate the database if it is empty. Returns True when data was inserted."""
    if conn.execute("SELECT COUNT(*) c FROM listings").fetchone()["c"]:
        return False
    rng = random.Random(42)
    today = svc.today()

    conn.execute("BEGIN IMMEDIATE")
    try:
        for uid, name, email, bio, is_host, superhost, av, joined in USERS:
            conn.execute(
                "INSERT INTO users (id, name, email, avatar_url, bio, is_host, superhost, joined_at) "
                "VALUES (?,?,?,?,?,?,?,?)",
                (uid, name, email, f"/avatars/u{uid}.svg", bio, is_host, superhost, joined))
        conn.executemany("INSERT INTO amenities (name, icon) VALUES (?,?)", AMENITIES)
        amenity_ids = {r["name"]: r["id"] for r in conn.execute("SELECT id, name FROM amenities")}
        all_names = [a[0] for a in AMENITIES]
        base = ["Wifi", "Kitchen", "Air conditioning"]

        for i, (title, ptype, cat, city, state, country, lat, lng, price, guests, bdr, beds, baths, host) in enumerate(LISTINGS, 1):
            created = (today - timedelta(days=rng.randint(30, 900))).isoformat() + "T09:00:00+00:00"
            cur = conn.execute(
                "INSERT INTO listings (host_id, title, description, property_type, category, city, state, country, "
                "lat, lng, price_per_night, cleaning_fee, max_guests, bedrooms, beds, bathrooms, created_at) "
                "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (host, title, _description(rng, title, city, country, cat, beds, baths, guests), ptype, cat, city,
                 state, country, lat, lng, price, round(price * 0.08, -2) or 300, guests, bdr, beds, baths, created))
            lid = cur.lastrowid
            conn.executemany("INSERT INTO listing_photos (listing_id, url, position) VALUES (?,?,?)",
                             [(lid, u, p) for p, u in enumerate(_photo_urls(i, cat, title, ptype, city, state))])
            chosen = set(base) | set(CATEGORY_AMENITIES.get(cat, []))
            chosen |= set(rng.sample([n for n in all_names if n not in chosen], rng.randint(2, 4)))
            conn.executemany("INSERT INTO listing_amenities (listing_id, amenity_id) VALUES (?,?)",
                             [(lid, amenity_ids[n]) for n in sorted(chosen, key=lambda n: amenity_ids[n])])

        n_listings = len(LISTINGS)

        def book(lid: int, gid: int, ci, co, guests: int = 2, status: str = "confirmed") -> int | None:
            row = conn.execute("SELECT * FROM listings WHERE id = ?", (lid,)).fetchone()
            if not svc.is_available(conn, lid, ci.isoformat(), co.isoformat()):
                return None
            p = svc.price_breakdown(row["price_per_night"], row["cleaning_fee"], (co - ci).days)
            code = svc._new_code(conn)
            cur = conn.execute(
                "INSERT INTO bookings (confirmation_code, listing_id, guest_id, check_in, check_out, guests, nights, "
                "nightly_rate, cleaning_fee, service_fee, total, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (code, lid, gid, ci.isoformat(), co.isoformat(), min(guests, row["max_guests"]), p["nights"],
                 p["nightly_rate"], p["cleaning_fee"], p["service_fee"], p["total"], status,
                 (ci - timedelta(days=rng.randint(10, 60))).isoformat() + "T10:00:00+00:00"))
            return cur.lastrowid

        # Priya's trips (the default demo guest): two upcoming, two completed (one still unreviewed).
        book(1, DEMO_GUEST_ID, today + timedelta(days=21), today + timedelta(days=25), 2)
        book(7, DEMO_GUEST_ID, today + timedelta(days=45), today + timedelta(days=49), 3)
        past_reviewed = book(14, DEMO_GUEST_ID, today - timedelta(days=60), today - timedelta(days=57), 2)
        book(5, DEMO_GUEST_ID, today - timedelta(days=30), today - timedelta(days=27), 2)  # can review
        if past_reviewed:
            conn.execute("INSERT INTO reviews (listing_id, guest_id, booking_id, rating, comment, created_at) "
                         "VALUES (?,?,?,?,?,?)",
                         (14, DEMO_GUEST_ID, past_reviewed, 5,
                          "Woke up to the river every morning — such a peaceful place and a lovely host.",
                          (today - timedelta(days=55)).isoformat() + "T12:00:00+00:00"))

        reviewers = [6, 7, 8, 9, 10]
        for lid in range(1, n_listings + 1):
            cursor = today - timedelta(days=rng.randint(120, 240))
            for _ in range(rng.randint(3, 6)):
                nights = rng.randint(2, 5)
                ci, co = cursor, cursor + timedelta(days=nights)
                cursor = co + timedelta(days=rng.randint(4, 18))
                if co >= today - timedelta(days=2):
                    break
                gid = rng.choice(reviewers)
                bid = book(lid, gid, ci, co, rng.randint(1, 4))
                if bid:
                    rating = rng.choices([5, 4, 3], weights=[68, 27, 5])[0]
                    conn.execute(
                        "INSERT INTO reviews (listing_id, guest_id, booking_id, rating, comment, created_at) "
                        "VALUES (?,?,?,?,?,?)",
                        (lid, gid, bid, rating, rng.choice(COMMENTS), (co + timedelta(days=1)).isoformat() + "T12:00:00+00:00"))
            # a couple of upcoming bookings so some dates are blocked in the calendar
            for _ in range(rng.randint(1, 2)):
                ci = today + timedelta(days=rng.randint(5, 80))
                book(lid, rng.choice(reviewers), ci, ci + timedelta(days=rng.randint(2, 6)), rng.randint(1, 4))
            svc.recompute_rating(conn, lid)

        # a few wishlist items for the demo guest
        for lid in (3, 12, 21, 24):
            conn.execute("INSERT OR IGNORE INTO wishlists (user_id, listing_id, created_at) VALUES (?,?,?)",
                         (DEMO_GUEST_ID, lid, svc.now_iso()))
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    return True
