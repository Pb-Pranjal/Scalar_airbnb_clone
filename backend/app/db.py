"""SQLite connection helpers and schema for Nestly."""
from __future__ import annotations

import os
import sqlite3

DEFAULT_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "nestly.db")
DB_PATH = os.environ.get("DB_PATH") or os.environ.get("NESTLY_DB") or DEFAULT_DB_PATH

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    email       TEXT    NOT NULL UNIQUE,
    avatar_url  TEXT,
    bio         TEXT    NOT NULL DEFAULT '',
    is_host     INTEGER NOT NULL DEFAULT 0 CHECK (is_host IN (0, 1)),
    superhost   INTEGER NOT NULL DEFAULT 0 CHECK (superhost IN (0, 1)),
    joined_at   TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS amenities (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL UNIQUE,
    icon  TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS listings (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    host_id        INTEGER NOT NULL REFERENCES users(id),
    title          TEXT    NOT NULL,
    description    TEXT    NOT NULL,
    property_type  TEXT    NOT NULL,
    category       TEXT    NOT NULL,
    city           TEXT    NOT NULL,
    state          TEXT    NOT NULL DEFAULT '',
    country        TEXT    NOT NULL,
    lat            REAL,
    lng            REAL,
    price_per_night INTEGER NOT NULL CHECK (price_per_night > 0),
    cleaning_fee   INTEGER NOT NULL DEFAULT 0 CHECK (cleaning_fee >= 0),
    max_guests     INTEGER NOT NULL CHECK (max_guests >= 1),
    bedrooms       INTEGER NOT NULL DEFAULT 1,
    beds           INTEGER NOT NULL DEFAULT 1,
    bathrooms      REAL    NOT NULL DEFAULT 1,
    rating_avg     REAL    NOT NULL DEFAULT 0,   -- denormalised aggregate of reviews
    review_count   INTEGER NOT NULL DEFAULT 0,   -- denormalised aggregate of reviews
    is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),  -- soft delete
    created_at     TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_listings_host     ON listings(host_id);
CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category, is_active);
CREATE INDEX IF NOT EXISTS idx_listings_city     ON listings(city);
CREATE INDEX IF NOT EXISTS idx_listings_price    ON listings(price_per_night);

CREATE TABLE IF NOT EXISTS listing_photos (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id  INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    url         TEXT    NOT NULL,
    position    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_photos_listing ON listing_photos(listing_id, position);

CREATE TABLE IF NOT EXISTS listing_amenities (
    listing_id  INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    amenity_id  INTEGER NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
    PRIMARY KEY (listing_id, amenity_id)
);

CREATE TABLE IF NOT EXISTS bookings (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    confirmation_code TEXT    NOT NULL UNIQUE,
    listing_id        INTEGER NOT NULL REFERENCES listings(id),
    guest_id          INTEGER NOT NULL REFERENCES users(id),
    check_in          TEXT    NOT NULL,           -- ISO date, inclusive
    check_out         TEXT    NOT NULL,           -- ISO date, exclusive (checkout morning)
    guests            INTEGER NOT NULL CHECK (guests >= 1),
    nights            INTEGER NOT NULL CHECK (nights >= 1),
    nightly_rate      INTEGER NOT NULL,           -- price snapshot at booking time
    cleaning_fee      INTEGER NOT NULL,
    service_fee       INTEGER NOT NULL,
    total             INTEGER NOT NULL,
    status            TEXT    NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    created_at        TEXT    NOT NULL,
    CHECK (check_out > check_in)
);
CREATE INDEX IF NOT EXISTS idx_bookings_listing ON bookings(listing_id, status, check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_bookings_guest   ON bookings(guest_id);

CREATE TABLE IF NOT EXISTS reviews (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id  INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    guest_id    INTEGER NOT NULL REFERENCES users(id),
    booking_id  INTEGER NOT NULL UNIQUE REFERENCES bookings(id),  -- one review per stay
    rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     TEXT    NOT NULL,
    created_at  TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reviews_listing ON reviews(listing_id, created_at);

CREATE TABLE IF NOT EXISTS wishlists (
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id  INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    created_at  TEXT    NOT NULL,
    PRIMARY KEY (user_id, listing_id)
);
"""


def connect(path: str | None = None) -> sqlite3.Connection:
    """Open a connection in autocommit mode (transactions are managed explicitly)."""
    target = path or os.environ.get("DB_PATH") or os.environ.get("NESTLY_DB") or DB_PATH
    if target != ":memory:" and not target.startswith("file:"):
        parent = os.path.dirname(os.path.abspath(target))
        if parent:
            os.makedirs(parent, exist_ok=True)
    conn = sqlite3.connect(target, isolation_level=None, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        conn.execute("PRAGMA journal_mode = WAL")
    except sqlite3.DatabaseError:
        pass
    return conn


def init_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(SCHEMA)
