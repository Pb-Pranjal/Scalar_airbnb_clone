export interface Card {
  id: number;
  title: string;
  property_type: string;
  category: string;
  city: string;
  state: string;
  country: string;
  lat: number | null;
  lng: number | null;
  price_per_night: number;
  rating_avg: number;
  review_count: number;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  host_name: string;
  superhost: boolean;
  photos: string[];
  wishlisted: boolean;
  upcoming_bookings?: number;
  total_bookings?: number;
}

export interface Amenity { id: number; name: string; icon: string }
export interface Range { check_in: string; check_out: string }

export interface Review {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
  author: string;
  author_avatar: string | null;
}

export interface Host {
  id: number;
  name: string;
  avatar_url: string | null;
  bio: string;
  superhost: boolean;
  joined_at: string;
  listing_count: number;
}

export interface Listing extends Card {
  description: string;
  cleaning_fee: number;
  host_id: number;
  amenities: Amenity[];
  host: Host;
  reviews: Review[];
  booked_ranges: Range[];
}

export interface Quote {
  nights: number;
  nightly_rate: number;
  subtotal: number;
  cleaning_fee: number;
  service_fee: number;
  total: number;
}

export interface Booking {
  id: number;
  confirmation_code: string;
  listing_id: number;
  title: string;
  city: string;
  state: string;
  country: string;
  property_type: string;
  cover: string | null;
  check_in: string;
  check_out: string;
  guests: number;
  nights: number;
  nightly_rate: number;
  cleaning_fee: number;
  service_fee: number;
  total: number;
  status: "confirmed" | "cancelled";
  created_at: string;
  guest_name: string;
  guest_avatar: string | null;
  is_past: boolean;
  reviewed: boolean;
  can_review: boolean;
  can_cancel: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  bio: string;
  is_host: boolean;
  superhost: boolean;
  joined_at: string;
}

export interface Category { id: string; label: string; icon: string }

export interface Meta {
  categories: Category[];
  property_types: string[];
  amenities: Amenity[];
  price_range: { min: number; max: number };
  service_fee_rate: number;
  max_nights: number;
}

export interface SearchResult {
  results: Card[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface Filters {
  location: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  category: string;
  minPrice: number | null;
  maxPrice: number | null;
  propertyTypes: string[];
  amenities: string[];
  bedrooms: number;
  sort: string;
}

export const DEFAULT_FILTERS: Filters = {
  location: "",
  checkIn: "",
  checkOut: "",
  guests: 0,
  category: "trending",
  minPrice: null,
  maxPrice: null,
  propertyTypes: [],
  amenities: [],
  bedrooms: 0,
  sort: "recommended",
};

export interface ListingInput {
  title: string;
  description: string;
  property_type: string;
  category: string;
  city: string;
  state: string;
  country: string;
  lat: number | null;
  lng: number | null;
  price_per_night: number;
  cleaning_fee: number;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  photos: string[];
  amenities: string[];
}
