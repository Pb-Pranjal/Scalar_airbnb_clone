"""FastAPI application: a thin HTTP layer over app.services."""
from __future__ import annotations

from contextlib import asynccontextmanager
import os
from typing import Iterator

from fastapi import Depends, FastAPI, Header, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from . import db, seed, services as svc


def _allowed_origins() -> list[str]:
    raw = os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000")
    origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    return origins or ["http://localhost:3000"]


@asynccontextmanager
async def _lifespan(_: FastAPI):
    conn = db.connect()
    try:
        db.init_schema(conn)
        seed.seed(conn)
    finally:
        conn.close()
    yield


app = FastAPI(title="Nestly API", version="1.0.0", lifespan=_lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(svc.ServiceError)
async def _service_error(_: Request, exc: svc.ServiceError) -> JSONResponse:
    return JSONResponse(status_code=exc.status, content={"detail": exc.message})


def get_conn() -> Iterator:
    conn = db.connect()
    try:
        yield conn
    finally:
        conn.close()


def optional_user(x_user_id: int | None = Header(default=None)) -> int | None:
    return x_user_id


def require_user(conn=Depends(get_conn), x_user_id: int | None = Header(default=None)) -> int:
    """Mock auth: the frontend sends the id of the user chosen in the account switcher."""
    if not x_user_id or not svc.get_user(conn, x_user_id):
        raise svc.ServiceError(401, "Please choose an account to continue.")
    return x_user_id


# ----------------------------------------------------------------------- request models
class ListingIn(BaseModel):
    title: str
    description: str
    property_type: str
    category: str
    city: str
    state: str = ""
    country: str
    lat: float | None = None
    lng: float | None = None
    price_per_night: int = Field(gt=0)
    cleaning_fee: int = Field(default=0, ge=0)
    max_guests: int = Field(ge=1)
    bedrooms: int = 1
    beds: int = 1
    bathrooms: int = 1
    photos: list[str] = []
    amenities: list[str] = []


class BookingIn(BaseModel):
    listing_id: int
    check_in: str
    check_out: str
    guests: int = Field(ge=1)


class ReviewIn(BaseModel):
    booking_id: int
    rating: int = Field(ge=1, le=5)
    comment: str


# ----------------------------------------------------------------------- routes
@app.get("/health")
def health(conn=Depends(get_conn)):
    conn.execute("SELECT 1").fetchone()
    return {"status": "ok"}


@app.get("/api/meta")
def meta(conn=Depends(get_conn)):
    return svc.get_meta(conn)


@app.get("/api/users")
def users(conn=Depends(get_conn)):
    return svc.list_users(conn)


@app.get("/api/me")
def me(conn=Depends(get_conn), uid: int | None = Depends(optional_user)):
    return svc.get_user(conn, uid)


@app.get("/api/listings")
def search(
    location: str | None = None, check_in: str | None = None, check_out: str | None = None,
    guests: int | None = Query(None, ge=1), category: str | None = None,
    min_price: int | None = Query(None, ge=0), max_price: int | None = Query(None, ge=0),
    property_type: list[str] = Query(default=[]), amenity: list[str] = Query(default=[]),
    bedrooms: int | None = Query(None, ge=0), sort: str = "recommended",
    page: int = Query(1, ge=1), page_size: int = Query(12, ge=1, le=svc.PAGE_SIZE_MAX),
    conn=Depends(get_conn), uid: int | None = Depends(optional_user),
):
    return svc.search_listings(
        conn, location=location, check_in=check_in, check_out=check_out, guests=guests, category=category,
        min_price=min_price, max_price=max_price, property_types=property_type, amenities=amenity,
        bedrooms=bedrooms, sort=sort, page=page, page_size=page_size, user_id=uid)


@app.get("/api/listings/{listing_id}")
def listing(listing_id: int, conn=Depends(get_conn), uid: int | None = Depends(optional_user)):
    return svc.get_listing(conn, listing_id, uid)


@app.get("/api/listings/{listing_id}/availability")
def availability(listing_id: int, conn=Depends(get_conn)):
    return svc.get_availability(conn, listing_id)


@app.get("/api/listings/{listing_id}/quote")
def quote(listing_id: int, check_in: str, check_out: str, guests: int = 1, conn=Depends(get_conn)):
    return svc.quote(conn, listing_id, check_in, check_out, guests)


@app.post("/api/listings", status_code=201)
def create_listing(body: ListingIn, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.create_listing(conn, uid, body.model_dump())


@app.put("/api/listings/{listing_id}")
def update_listing(listing_id: int, body: ListingIn, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.update_listing(conn, uid, listing_id, body.model_dump())


@app.delete("/api/listings/{listing_id}")
def delete_listing(listing_id: int, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.delete_listing(conn, uid, listing_id)


@app.post("/api/listings/{listing_id}/reviews", status_code=201)
def add_review(listing_id: int, body: ReviewIn, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.add_review(conn, uid, listing_id, body.booking_id, body.rating, body.comment)


@app.post("/api/bookings", status_code=201)
def create_booking(body: BookingIn, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.create_booking(conn, uid, body.listing_id, body.check_in, body.check_out, body.guests)


@app.get("/api/bookings")
def my_bookings(conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.list_my_bookings(conn, uid)


@app.get("/api/bookings/{booking_id}")
def booking(booking_id: int, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.get_booking(conn, uid, booking_id)


@app.post("/api/bookings/{booking_id}/cancel")
def cancel_booking(booking_id: int, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.cancel_booking(conn, uid, booking_id)


@app.get("/api/host/listings")
def host_listings(conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.host_listings(conn, uid)


@app.get("/api/host/bookings")
def host_bookings(conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.host_bookings(conn, uid)


@app.get("/api/wishlist")
def wishlist(conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.list_wishlist(conn, uid)


@app.post("/api/wishlist/{listing_id}")
def wishlist_add(listing_id: int, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.toggle_wishlist(conn, uid, listing_id, True)


@app.delete("/api/wishlist/{listing_id}")
def wishlist_remove(listing_id: int, conn=Depends(get_conn), uid: int = Depends(require_user)):
    return svc.toggle_wishlist(conn, uid, listing_id, False)
