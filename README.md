# Airbnb Clone

A full-stack stays marketplace replicating Airbnb India's visual design, layout, and end-to-end booking & hosting workflows. Guests can browse curated rows and categories, search by destination/dates/guests with a live interactive map, reserve stays with double-booking protection, manage trips, save wishlists, and switch into Host mode to create, edit, and manage listings.

## Live Demo

- **Frontend:** [https://scalar-airbnb-clone.vercel.app/](https://scalar-airbnb-clone.vercel.app/)
- **Backend API:** [https://scalar-airbnb-clone.onrender.com](https://scalar-airbnb-clone.onrender.com)

The backend runs on Render's free tier. Its first request after an idle period can take up to a minute, and its SQLite data resets when the service restarts.

> Built on the **Nestly** codebase (`backend/nestly.db`, `NST...` confirmation codes) with the user-facing **Airbnb** UI, segmented search, interactive map pins, split-screen search/host flows, and local SVG user avatars (`/avatars/u1.svg`–`/avatars/u10.svg`).

---

## Tech Stack

| Layer | Choice |
| --- | --- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, plain CSS (`frontend/src/app/globals.css`) |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic v2 |
| **Database** | SQLite via Python standard-library `sqlite3` (no ORM; schema in `backend/app/db.py`) |

---

## Setup Instructions

### Prerequisites

- **Python 3.10+** (with `pip` and `venv`)
- **Node.js 18+** and `npm`

### 1. Backend (`http://localhost:8000`)

```bash
cd backend
python -m venv .venv
# Linux / macOS:
source .venv/bin/activate
# Windows PowerShell:
# .venv\Scripts\activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- On startup (`lifespan` in `backend/app/main.py`), `db.init_schema(conn)` creates tables/indexes in `backend/nestly.db` (override path with `DB_PATH`, or the `NESTLY_DB` fallback) and `seed.seed(conn)` populates 10 users, 19 amenities, 77 listings, 469 bookings, 354 reviews, and wishlists if `listings` is empty.
- Interactive OpenAPI docs: `http://localhost:8000/docs`
- Run backend unit tests (standard library `unittest`, 14 tests in `backend/tests/test_core.py`):

```bash
cd backend
python -m unittest discover -s tests -v
```

### 2. Frontend (`http://localhost:3000`)

```bash
cd frontend
cp .env.local.example .env.local    # Sets NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```

- TypeScript check: `cd frontend && npm run typecheck` (`tsc --noEmit`)
- Production build: `cd frontend && npm run build && npm run start`

## Deployment

### Frontend (Vercel)

- Set the project root directory to `frontend`.
- Set `NEXT_PUBLIC_API_URL` to the deployed backend URL, such as `https://scalar-airbnb-clone.onrender.com`.

### Backend (Render)

- Set the project root directory to `backend`.
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Configure `ALLOWED_ORIGINS` with the frontend origin(s). `DB_PATH` optionally sets the SQLite file path (`NESTLY_DB` is also accepted as a fallback); Render supplies `PORT` for the start command.
- Health check endpoint: `GET /health`

---

## Architecture Overview

```text
frontend/ (Next.js 14 App Router)              backend/ (FastAPI + SQLite)
┌──────────────────────────────────┐  HTTP/JSON ┌──────────────────────────────────────┐
│ app/          Page routes        │ ─────────► │ app/main.py      HTTP routes/schemas │
│ components/   Shared UI widgets  │  X-User-Id │ app/services.py  Business rules      │
│ lib/api.ts    Typed fetch client │ ◄───────── │ app/db.py        Schema & SQLite WAL │
│ lib/AppContext.tsx  Global state │            │ app/seed.py      Seed dataset        │
└──────────────────────────────────┘            └──────────────────┬───────────────────┘
                                                                   ▼
                                                         backend/nestly.db
```

### Frontend Structure (`frontend/src/`)

- **Global Context (`lib/AppContext.tsx`)**: Manages active demo account (`localStorage` key `nestly_user`, default `5`), fetched `/api/meta` and `/api/users`, optimistic wishlist state, global toast queue, and home/host navigation mode.
- **API Client (`lib/api.ts`)**: Attaches `X-User-Id` from `localStorage` and surfaces backend `{"detail": "..."}` errors via `ApiError`.
- **Pages (`app/`)**:
  - `/` (`page.tsx`): Home carousels (`HomeRows.tsx`), `Where | When | Who` segmented `SearchBar.tsx`, category/amenity bar, `FilterModal.tsx`, and split-screen results with `ExploreMap.tsx` (OpenStreetMap tiles + interactive `₹` price pins + preview cards).
  - `/listings/[id]`: 5-photo grid + full-screen `Gallery.tsx` modal, sticky subnav & reservation card, two-month `DateRangePicker.tsx` with struck-through booked dates, live price quote, amenities modal, reviews, map, host bio, `"Message host"` modal, and `"Things to know"`.
  - `/checkout`: Request-to-book view with inline `"Change"` modals for dates/guests, simulated card payment, and error fallback with `"Go back"`.
  - `/trips` & `/trips/[id]`: Upcoming / Past / Cancelled trip tabs, booking confirmation hero (`?new=1`), snapshot price breakdown, `"Message host"` modal, cancellation modal, and post-stay review submission.
  - `/wishlist`: Live-updating saved stays grid.
  - `/host`, `/host/listings/new`, `/host/listings/[id]/edit`: Host dashboard (`Today` / `Upcoming` / `All reservations` table, stats cards, listing management) and 3-phase multi-step `ListingForm.tsx` wizard (image upload up to 1.5 MB or URL, map pin placement, amenities, pricing).
  - `/profile`, `/account-settings`, `/notifications`, `/help`, `/experiences`, `/services`, `/messages`: Account, split-screen settings, help guides, and `"Coming soon"` placeholder screens.

### Backend Design (`backend/app/`)

- **Layered separation**: `main.py` validates request payloads via Pydantic models (`ListingIn`, `BookingIn`, `ReviewIn`) and delegates to `services.py`. Business logic uses only Python's standard library and `sqlite3`, enabling fast unit tests without running HTTP servers.
- **Concurrency & Double-Booking Prevention**: `services.create_booking` begins an `IMMEDIATE` SQLite write transaction (`BEGIN IMMEDIATE`), verifies half-open interval overlap (`check_in < existing_check_out AND check_out > existing_check_in`), and inserts the booking atomically. Same-day turnover (e.g., booking ending `Jan 6` and next starting `Jan 6`) is allowed.
- **Price Integrity & Snapshots**: Server computes `subtotal = nights * price_per_night`, `service_fee = round(subtotal * 0.14)`, and `total = subtotal + cleaning_fee + service_fee` in integer INR. `bookings` stores `nightly_rate`, `cleaning_fee`, `service_fee`, and `total` at booking time so later listing edits never alter existing reservations.
- **Error Handling**: Domain errors raise `ServiceError(status, message)` (e.g., `400`, `401`, `403`, `404`, `409`), returned cleanly as `{"detail": "..."}`.

---

## Database Schema (`backend/app/db.py`)

SQLite runs with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`.

```sql
users (
  id INTEGER PK, name TEXT, email TEXT UNIQUE, avatar_url TEXT, bio TEXT,
  is_host INTEGER CHECK(0|1), superhost INTEGER CHECK(0|1), joined_at TEXT
)

amenities (
  id INTEGER PK, name TEXT UNIQUE, icon TEXT
)

listings (
  id INTEGER PK, host_id INTEGER -> users(id), title TEXT, description TEXT,
  property_type TEXT, category TEXT, city TEXT, state TEXT, country TEXT,
  lat REAL, lng REAL, price_per_night INTEGER CHECK(>0), cleaning_fee INTEGER CHECK(>=0),
  max_guests INTEGER CHECK(>=1), bedrooms INTEGER, beds INTEGER, bathrooms REAL,
  rating_avg REAL, review_count INTEGER, is_active INTEGER CHECK(0|1), created_at TEXT
)

listing_photos (
  id INTEGER PK, listing_id INTEGER -> listings(id) ON DELETE CASCADE,
  url TEXT, position INTEGER
)

listing_amenities (
  listing_id INTEGER -> listings(id) ON DELETE CASCADE,
  amenity_id INTEGER -> amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (listing_id, amenity_id)
)

bookings (
  id INTEGER PK, confirmation_code TEXT UNIQUE,
  listing_id INTEGER -> listings(id), guest_id INTEGER -> users(id),
  check_in TEXT, check_out TEXT, guests INTEGER CHECK(>=1), nights INTEGER CHECK(>=1),
  nightly_rate INTEGER, cleaning_fee INTEGER, service_fee INTEGER, total INTEGER,
  status TEXT CHECK('confirmed'|'cancelled'), created_at TEXT,
  CHECK(check_out > check_in)
)

reviews (
  id INTEGER PK, listing_id INTEGER -> listings(id) ON DELETE CASCADE,
  guest_id INTEGER -> users(id), booking_id INTEGER UNIQUE -> bookings(id),
  rating INTEGER CHECK(1..5), comment TEXT, created_at TEXT
)

wishlists (
  user_id INTEGER -> users(id) ON DELETE CASCADE,
  listing_id INTEGER -> listings(id) ON DELETE CASCADE,
  created_at TEXT, PRIMARY KEY (user_id, listing_id)
)
```

### Schema Design Notes

- **Indexes**:
  - `idx_listings_host (host_id)`, `idx_listings_category (category, is_active)`, `idx_listings_city (city)`, `idx_listings_price (price_per_night)`
  - `idx_photos_listing (listing_id, position)`
  - `idx_bookings_listing (listing_id, status, check_in, check_out)`, `idx_bookings_guest (guest_id)`
  - `idx_reviews_listing (listing_id, created_at)`
- **Denormalized Aggregates**: `listings.rating_avg` and `listings.review_count` are recomputed when reviews are added (`svc.recompute_rating`), avoiding runtime review joins during search pagination.
- **Soft Delete**: `DELETE /api/listings/{id}` marks `is_active = 0` and removes associated wishlist entries so historical guest trips and reviews remain intact. Deleting a listing with upcoming confirmed bookings is blocked with `409 Conflict`.

---

## REST API Overview (Base: `/api`)

Authentication is simulated via the `X-User-Id` HTTP header (required on protected routes; missing/invalid returns `401`).

### Meta & Users

| Method & Endpoint | Auth | Description |
| --- | --- | --- |
| `GET /api/meta` | Public | Categories, property types, amenities, `price_range`, `service_fee_rate` (`0.14`), `max_nights` (`30`) |
| `GET /api/users` | Public | List seeded guest and host accounts for account switching |
| `GET /api/me` | Optional | Current user profile from `X-User-Id` (or `null`) |

### Listings, Availability, Quotes & Reviews

| Method & Endpoint | Auth | Description |
| --- | --- | --- |
| `GET /api/listings` | Optional | Search & filter active listings (`location`, `check_in`, `check_out`, `guests`, `category`, `min_price`, `max_price`, `property_type[]`, `amenity[]`, `bedrooms`, `sort`, `page`, `page_size` <= 48). Returns `{ results, total, page, page_size, has_more }` |
| `GET /api/listings/{listing_id}` | Optional | Full listing details, photos, amenities, host summary, reviews, and upcoming `booked_ranges` |
| `GET /api/listings/{listing_id}/availability` | Public | Booked date intervals `[{ check_in, check_out }]` |
| `GET /api/listings/{listing_id}/quote` | Public | Computes quote (`nights`, `nightly_rate`, `subtotal`, `cleaning_fee`, `service_fee`, `total`) for `check_in`, `check_out`, `guests`; returns `400`/`409`/`422` on invalid dates, capacity exceeded, or conflicts |
| `POST /api/listings` | Host (`201`) | Create a listing (`ListingIn`) |
| `PUT /api/listings/{listing_id}` | Owner (`200`) | Update own listing (`403` for non-owners) |
| `DELETE /api/listings/{listing_id}` | Owner (`200`) | Soft-delete own listing (`409` if upcoming confirmed bookings exist) |
| `POST /api/listings/{listing_id}/reviews` | Guest (`201`) | Submit a 1–5 star review for a completed, unreviewed stay (`ReviewIn`) |

### Bookings & Trips

| Method & Endpoint | Auth | Description |
| --- | --- | --- |
| `POST /api/bookings` | User (`201`) | Create reservation (`BookingIn`: `listing_id`, `check_in`, `check_out`, `guests`) under write lock; returns booking with `NST...` confirmation code (`409` on overlap) |
| `GET /api/bookings` | User | List current user's bookings (newest `check_in` first) |
| `GET /api/bookings/{booking_id}` | Guest or Host | Retrieve single booking detail (`404` for other users) |
| `POST /api/bookings/{booking_id}/cancel` | Guest | Cancel an upcoming confirmed booking and free dates (`400` if started, `409` if already cancelled) |

### Host Dashboard & Wishlists

| Method & Endpoint | Auth | Description |
| --- | --- | --- |
| `GET /api/host/listings` | Host | Active listings owned by current user with booking counts |
| `GET /api/host/bookings` | Host | Reservations on owned listings plus `{ upcoming, earnings, total }` stats |
| `GET /api/wishlist` | User | Saved listings for current user |
| `POST /api/wishlist/{listing_id}` | User | Save listing to wishlist |
| `DELETE /api/wishlist/{listing_id}` | User | Remove listing from wishlist |

---

## Demo Accounts & Assumptions

- **Seeded Users**:
  - `Priya Sharma` (ID `5`, default guest): upcoming & past stays, wishlist items
  - `Rohan Verma` (`6`), `Sofia Alvarez` (`7`), `Ananya Iyer` (`8`), `Daniel Kim` (`9`), `Mei Tanaka` (`10`): seeded guests
  - `Arjun Mehta` (`1`), `Isabella Rossi` (`2`), `Liam Carter` (`4`): Superhosts
  - `Kavya Nair` (`3`): Host
- **Scope & Limitations**:
  - Account switcher replaces real passwords/OAuth sessions.
  - Payments, messaging, identity verification, experiences, and services are intentionally mocked (`Coming soon`).
  - Host-uploaded images are stored as inline base64 data URLs (`<= 1.5 MB` each), while seeded listings use local themed photos from `frontend/public/listings/pool/`. The photos are from Pixabay; uploader and source page credits are in `frontend/public/listings/pool/credits.json`. User avatars are local files (`frontend/public/avatars/u*.svg`).
  - Stays are capped at 30 nights with a flat 14% service fee in INR (`₹`).

## Known Limitations

- Search filters are not synced to the URL.
- The full-screen gallery is a photo grid without keyboard or swipe paging.
- Dark mode is not implemented.
- Backend data is stored on Render's free tier and resets when the service restarts.
