import type {
  Booking, Card, Filters, Listing, ListingInput, Meta, Quote, Range, SearchResult, User,
} from "./types";

const BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");
const USER_KEY = "nestly_user";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStoredUserId(): number | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(USER_KEY);
  return v ? Number(v) : null;
}

export function storeUserId(id: number) {
  window.localStorage.setItem(USER_KEY, String(id));
}

async function request<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const uid = getStoredUserId();
  if (uid) headers["X-User-Id"] = String(uid);
  let body = init.body;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  }
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, { ...init, headers: { ...headers, ...(init.headers as object) }, body, cache: "no-store" });
  } catch {
    throw new ApiError(0, "Can't reach the server. Is the API running on " + BASE + "?");
  }
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const data = await res.json();
      msg = typeof data.detail === "string" ? data.detail : data.detail?.[0]?.msg ?? msg;
    } catch { /* ignore */ }
    throw new ApiError(res.status, msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  meta: () => request<Meta>("/meta"),
  users: () => request<User[]>("/users"),

  search(f: Filters, page: number, pageSize = 12) {
    const q = new URLSearchParams({ page: String(page), page_size: String(pageSize), sort: f.sort });
    if (f.location) q.set("location", f.location);
    if (f.checkIn && f.checkOut) { q.set("check_in", f.checkIn); q.set("check_out", f.checkOut); }
    if (f.guests) q.set("guests", String(f.guests));
    if (f.category && f.category !== "trending") q.set("category", f.category);
    if (f.minPrice != null) q.set("min_price", String(f.minPrice));
    if (f.maxPrice != null) q.set("max_price", String(f.maxPrice));
    if (f.bedrooms) q.set("bedrooms", String(f.bedrooms));
    f.propertyTypes.forEach((t) => q.append("property_type", t));
    f.amenities.forEach((a) => q.append("amenity", a));
    return request<SearchResult>(`/listings?${q.toString()}`).then((r) => {
      if (!r || !Array.isArray(r.results)) {
        throw new ApiError(0, `Unexpected response from ${BASE}/api/listings. Make sure the Nestly backend is the server running on that address.`);
      }
      return r;
    });
  },

  listing: (id: number | string) => request<Listing>(`/listings/${id}`),
  availability: (id: number | string) => request<Range[]>(`/listings/${id}/availability`),
  quote: (id: number | string, checkIn: string, checkOut: string, guests: number) =>
    request<Quote>(`/listings/${id}/quote?check_in=${checkIn}&check_out=${checkOut}&guests=${guests}`),

  createListing: (data: ListingInput) => request<Listing>("/listings", { method: "POST", json: data }),
  updateListing: (id: number, data: ListingInput) => request<Listing>(`/listings/${id}`, { method: "PUT", json: data }),
  deleteListing: (id: number) => request<{ ok: boolean }>(`/listings/${id}`, { method: "DELETE" }),
  addReview: (listingId: number, bookingId: number, rating: number, comment: string) =>
    request<{ ok: boolean }>(`/listings/${listingId}/reviews`, { method: "POST", json: { booking_id: bookingId, rating, comment } }),

  book: (listing_id: number, check_in: string, check_out: string, guests: number) =>
    request<Booking>("/bookings", { method: "POST", json: { listing_id, check_in, check_out, guests } }),
  bookings: () => request<Booking[]>("/bookings"),
  booking: (id: number | string) => request<Booking>(`/bookings/${id}`),
  cancelBooking: (id: number) => request<Booking>(`/bookings/${id}/cancel`, { method: "POST" }),

  hostListings: () => request<Card[]>("/host/listings"),
  hostBookings: () => request<{ bookings: Booking[]; stats: { upcoming: number; earnings: number; total: number } }>("/host/bookings"),

  wishlist: () => request<Card[]>("/wishlist"),
  wish: (id: number, on: boolean) =>
    request<{ listing_id: number; wishlisted: boolean }>(`/wishlist/${id}`, { method: on ? "POST" : "DELETE" }),
};
