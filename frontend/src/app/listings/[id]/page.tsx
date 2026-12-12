"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import type { Listing, Quote } from "@/lib/types";
import { fmtMonthYear, fmtRange, inr, locationLabel, fmtShort, nightsBetween, rating } from "@/lib/format";
import Gallery from "@/components/Gallery";
import DateRangePicker from "@/components/DateRangePicker";
import { AmenityIcon, Avatar, ChevronIcon, Heart, Laurel, Modal, ShareIcon, Star, SuperhostBadge, useOutside } from "@/components/ui";

function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const { ready, user, toast, isWished, toggleWish } = useApp();

  const [l, setL] = useState<Listing | null>(null);
  const [error, setError] = useState("");
  const [checkIn, setCheckIn] = useState(sp.get("check_in") ?? "");
  const [checkOut, setCheckOut] = useState(sp.get("check_out") ?? "");
  const [guests, setGuests] = useState(Math.max(1, Number(sp.get("guests") ?? 1)));
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteErr, setQuoteErr] = useState("");
  const [picker, setPicker] = useState(false);
  const [guestMenu, setGuestMenu] = useState(false);
  const [allAmenities, setAllAmenities] = useState(false);
  const [messageModal, setMessageModal] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [subNav, setSubNav] = useState(false);
  const [subCta, setSubCta] = useState(false);
  const pickerRef = useOutside<HTMLDivElement>(() => { setPicker(false); setGuestMenu(false); }, picker || guestMenu);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 744px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setSubNav(window.scrollY > 540);
      setSubCta(window.scrollY > 960);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!ready) return;
    api.listing(id).then(setL).catch((e: Error) => setError(e.message));
  }, [id, ready, user?.id]);

  // Re-validate and re-price whenever the selection changes.
  useEffect(() => {
    setQuote(null); setQuoteErr("");
    if (!l || !checkIn || !checkOut) return;
    let stale = false;
    api.quote(l.id, checkIn, checkOut, guests)
      .then((q) => !stale && setQuote(q))
      .catch((e: ApiError) => !stale && setQuoteErr(e.message));
    return () => { stale = true; };
  }, [l, checkIn, checkOut, guests]);

  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const reviews = useMemo(() => l?.reviews ?? [], [l]);

  if (error) {
    return (
      <div className="soon">
        <div className="big">🧭</div>
        <h1>{error}</h1>
        <Link className="btn btn-dark" href="/">Back to explore</Link>
      </div>
    );
  }
  if (!l) {
    return (
      <div className="narrow detail">
        <div className="skel" style={{ height: 32, width: "55%", borderRadius: 8, marginBottom: 16 }} />
        <div className="skel" style={{ height: 440, borderRadius: 12 }} />
      </div>
    );
  }

  const isOwner = user?.id === l.host_id;
  const wished = isWished(l);
  const isGuestFav = l.host.superhost && l.rating_avg >= 4.5;
  const hostYears = Math.max(1, new Date().getFullYear() - Number(l.host.joined_at.slice(0, 4)));

  const reserve = () => {
    if (!checkIn || !checkOut) {
      setPicker(true);
      document.getElementById("book-box")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    router.push(`/checkout?listing=${l.id}&check_in=${checkIn}&check_out=${checkOut}&guests=${guests}`);
  };

  return (
    <>
      {subNav && (
        <div className="detail-subnav hide-sm">
          <div className="narrow detail-subnav-inner">
            <nav className="detail-anchors" aria-label="Listing sections">
              <a href="#photos">Photos</a>
              <a href="#amenities">Amenities</a>
              <a href="#reviews">Reviews</a>
              <a href="#location">Location</a>
            </nav>
            {subCta && !isOwner && (
              <div className="row gap16">
                <div className="subnav-price">
                  <b>{inr(quote ? quote.total : l.price_per_night)}</b>{" "}
                  <span className="muted">{quote ? `for ${quote.nights} nights` : "night"}</span>
                  <div className="subnav-rt">
                    <Star size={11} /> {rating(l.rating_avg)} · <span className="muted">{l.review_count} reviews</span>
                  </div>
                </div>
                <button type="button" className="btn btn-primary btn-sm subnav-reserve" onClick={reserve} disabled={!!quoteErr}>
                  {checkIn && checkOut ? "Reserve" : "Check availability"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="narrow detail">
        <div className="detail-header-row">
          <h1>{l.title}</h1>
          <div className="row gap8 detail-actions">
            <button
              type="button"
              className="btn-ghost detail-action-btn"
              onClick={() => { navigator.clipboard?.writeText(window.location.href); toast("Link copied to clipboard"); }}
            >
              <ShareIcon size={15} />
              <span className="u">Share</span>
            </button>
            <button type="button" className="btn-ghost detail-action-btn" onClick={() => toggleWish(l)}>
              <span className={`heart inline-heart ${wished ? "on" : ""}`}>
                <Heart on={wished} />
              </span>
              <span className="u">{wished ? "Saved" : "Save"}</span>
            </button>
          </div>
        </div>

        <div id="photos">
          <Gallery photos={l.photos} title={l.title} />
        </div>

        <div className="detail-cols">
          <div>
            <div className="detail-place-head">
              <h2>Entire {l.property_type.toLowerCase()} in {locationLabel(l)}</h2>
              <span className="specs">
                {l.max_guests} guests · {l.bedrooms} bedroom{l.bedrooms === 1 ? "" : "s"} · {l.beds} bed{l.beds === 1 ? "" : "s"} · {l.bathrooms} bathroom{l.bathrooms === 1 ? "" : "s"}
              </span>
              {!isGuestFav && (
                <div className="row gap8 detail-rating-line">
                  <Star size={14} />
                  <b>{rating(l.rating_avg)}</b>
                  <span>·</span>
                  <a href="#reviews" className="link">{l.review_count} review{l.review_count === 1 ? "" : "s"}</a>
                </div>
              )}
            </div>

            {isGuestFav && (
              <a href="#reviews" className="gf-banner">
                <div className="gf-laurel">
                  <Laurel side="left" size={24} />
                  <span>Guest<br />favourite</span>
                  <Laurel side="right" size={24} />
                </div>
                <p className="gf-copy">One of the most loved homes on Airbnb, according to guests</p>
                <div className="gf-stat">
                  <b>{rating(l.rating_avg)}</b>
                  <span className="gf-stars">
                    {Array.from({ length: 5 }, (_, idx) => <Star key={idx} size={9} />)}
                  </span>
                </div>
                <div className="gf-div" />
                <div className="gf-stat">
                  <b>{l.review_count}</b>
                  <span className="u" style={{ fontSize: 12, fontWeight: 600 }}>Reviews</span>
                </div>
              </a>
            )}

            <div className="hostline">
              <div className="host-avatar-wrap">
                <Avatar name={l.host.name} src={l.host.avatar_url} size="md" />
                {l.host.superhost && <span className="sh-pin"><SuperhostBadge size={16} /></span>}
              </div>
              <div>
                <b>Hosted by {l.host.name}</b>
                <span className="muted">
                  {l.host.superhost ? "Superhost · " : ""}{hostYears} year{hostYears > 1 ? "s" : ""} hosting
                </span>
              </div>
            </div>

            <section className="section highlights">
              {l.host.superhost && (
                <div className="hl-row">
                  <span className="hl-ic"><SuperhostBadge size={22} /></span>
                  <div>
                    <b>{l.host.name} is a Superhost</b>
                    <p className="muted">Superhosts are experienced, highly rated hosts.</p>
                  </div>
                </div>
              )}
              {l.amenities[0] && (
                <div className="hl-row">
                  <span className="hl-ic"><AmenityIcon name={l.amenities[0].name} size={22} /></span>
                  <div>
                    <b>Featured amenity: {l.amenities[0].name}</b>
                    <p className="muted">Guests consistently highlight this space in {l.city}.</p>
                  </div>
                </div>
              )}
              <div className="hl-row">
                <span className="hl-ic">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
                  </svg>
                </span>
                <div>
                  <b>Free cancellation before check-in</b>
                  <p className="muted">Get a full refund if you change your plans before arrival.</p>
                </div>
              </div>
            </section>

            <section className="section">
              <p className={`desc ${!showFullDesc && l.description.length > 280 ? "desc-clamp" : ""}`}>{l.description}</p>
              {l.description.length > 280 && (
                <button type="button" className="show-more-link" onClick={() => setShowFullDesc((v) => !v)}>
                  <span>{showFullDesc ? "Show less" : "Show more"}</span>
                  <ChevronIcon dir="right" size={12} />
                </button>
              )}
            </section>

            <section className="section" id="amenities">
              <h2>What this place offers</h2>
              <div className="amen-grid">
                {l.amenities.slice(0, 6).map((a) => (
                  <div className="amen" key={a.id}>
                    <span className="ic"><AmenityIcon name={a.name} size={22} /></span>
                    <span>{a.name}</span>
                  </div>
                ))}
              </div>
              {l.amenities.length > 6 && (
                <button type="button" className="btn btn-outline btn-amen" style={{ marginTop: 24 }} onClick={() => setAllAmenities(true)}>
                  Show all {l.amenities.length} amenities
                </button>
              )}
            </section>

            <section className="section">
              <h2>{nights ? `${nights} night${nights > 1 ? "s" : ""} in ${l.city}` : "Select check-in date"}</h2>
              <p className="muted" style={{ marginTop: -8, marginBottom: 16 }}>
                {checkIn && checkOut ? `${fmtShort(checkIn)} – ${fmtShort(checkOut)}` : "Add your travel dates for exact pricing"}
              </p>
              <DateRangePicker
                months={isMobile ? 1 : 2}
                checkIn={checkIn}
                checkOut={checkOut}
                booked={l.booked_ranges}
                onChange={(a, b) => { setCheckIn(a); setCheckOut(b); }}
              />
            </section>
          </div>

          <aside id="book-box">
            <div className="book-card">
              <div className="row between" style={{ alignItems: "baseline" }}>
                <div className="price">{inr(l.price_per_night)} <small>night</small></div>
                <a href="#reviews" className="row gap8 book-rt">
                  <Star size={12} />
                  <b>{rating(l.rating_avg)}</b>
                  <span className="muted">· {l.review_count} reviews</span>
                </a>
              </div>

              <div className="fields" ref={pickerRef}>
                <div className="two">
                  <button type="button" className={`field ${picker ? "on" : ""}`} onClick={() => { setGuestMenu(false); setPicker(true); }}>
                    <span className="lbl">Check-in</span>
                    <span className={`val ${checkIn ? "" : "ph"}`}>{checkIn ? fmtShort(checkIn) : "Add date"}</span>
                  </button>
                  <button type="button" className={`field ${picker ? "on" : ""}`} onClick={() => { setGuestMenu(false); setPicker(true); }}>
                    <span className="lbl">Checkout</span>
                    <span className={`val ${checkOut ? "" : "ph"}`}>{checkOut ? fmtShort(checkOut) : "Add date"}</span>
                  </button>
                </div>
                <button
                  type="button"
                  className={`field bt ${guestMenu ? "on" : ""}`}
                  onClick={() => { setPicker(false); setGuestMenu((v) => !v); }}
                  aria-expanded={guestMenu}
                  aria-label="Guests"
                >
                  <span className="lbl">Guests</span>
                  <div className="select-wrap">
                    <span className="val">{guests} guest{guests > 1 ? "s" : ""}</span>
                    <ChevronIcon dir={guestMenu ? "up" : "down"} size={13} />
                  </div>
                </button>
                {guestMenu && (
                  <div className="guest-pop">
                    <div className="stepper">
                      <div>
                        <b style={{ fontWeight: 600 }}>Guests</b>
                        <br />
                        <span className="muted" style={{ fontSize: 12 }}>Max {l.max_guests} guests</span>
                      </div>
                      <div className="ctl">
                        <button
                          type="button"
                          aria-label="Fewer guests"
                          disabled={guests <= 1}
                          onClick={() => setGuests((g) => Math.max(1, g - 1))}
                        >
                          −
                        </button>
                        <span className="num">{guests}</span>
                        <button
                          type="button"
                          aria-label="More guests"
                          disabled={guests >= l.max_guests}
                          onClick={() => setGuests((g) => Math.min(l.max_guests, g + 1))}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div style={{ textAlign: "right", marginTop: 10 }}>
                      <button type="button" className="link" style={{ fontSize: 13 }} onClick={() => setGuestMenu(false)}>Close</button>
                    </div>
                  </div>
                )}
                {picker && (
                  <div className="dp-pop">
                    <DateRangePicker
                      months={isMobile ? 1 : 2}
                      checkIn={checkIn}
                      checkOut={checkOut}
                      booked={l.booked_ranges}
                      onChange={(a, b) => { setCheckIn(a); setCheckOut(b); if (a && b) setPicker(false); }}
                    />
                  </div>
                )}
              </div>

              {quoteErr && <div className="err">⚠ {quoteErr}</div>}
              {isOwner ? (
                <button type="button" className="btn btn-outline btn-block" onClick={() => router.push(`/host/listings/${l.id}/edit`)}>
                  Edit your listing
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-block" onClick={reserve} disabled={!!quoteErr}>
                  {checkIn && checkOut ? "Reserve" : "Check availability"}
                </button>
              )}
              {quote && !isOwner && (
                <>
                  <p className="note">You won’t be charged yet</p>
                  <div className="price-rows" style={{ marginTop: 20 }}>
                    <div><span className="u">{inr(quote.nightly_rate)} × {quote.nights} night{quote.nights > 1 ? "s" : ""}</span><span>{inr(quote.subtotal)}</span></div>
                    <div><span className="u">Cleaning fee</span><span>{inr(quote.cleaning_fee)}</span></div>
                    <div><span className="u">Airbnb service fee</span><span>{inr(quote.service_fee)}</span></div>
                    <div className="tot"><span>Total before taxes</span><span>{inr(quote.total)}</span></div>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>

        <section className="section" id="reviews">
          <div className="rating-head">
            <Star size={20} />
            <span>{rating(l.rating_avg)} · {l.review_count} review{l.review_count === 1 ? "" : "s"}</span>
          </div>
          {reviews.length === 0 ? <p className="muted">No reviews yet.</p> : (
            <div className="reviews">
              {reviews.slice(0, 8).map((r) => (
                <div className="review" key={r.id}>
                  <div className="who">
                    <Avatar name={r.author} src={r.author_avatar} size="md" />
                    <div>
                      <b>{r.author}</b>
                      <span className="muted" style={{ fontSize: 13 }}>{fmtMonthYear(r.created_at)}</span>
                    </div>
                  </div>
                  <div className="row gap8" style={{ marginBottom: 6 }}>
                    <span className="review-stars">
                      {Array.from({ length: r.rating }, (_, k) => <Star key={k} size={10} />)}
                    </span>
                    <span className="muted" style={{ fontSize: 12 }}>· Verified stay</span>
                  </div>
                  <p>{r.comment}</p>
                </div>
              ))}
            </div>
          )}
          <p className="muted" style={{ marginTop: 24 }}>
            Stayed here? Leave a review from your <Link href="/trips" className="link">Trips</Link>.
          </p>
        </section>

        <section className="section" id="location">
          <h2>Where you’ll be</h2>
          <p style={{ marginTop: 0, marginBottom: 16, fontSize: 16 }}>{locationLabel(l)}</p>
          {l.lat != null && l.lng != null ? (
            <iframe
              className="map"
              title="Map"
              loading="lazy"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${l.lng - 0.05}%2C${l.lat - 0.03}%2C${l.lng + 0.05}%2C${l.lat + 0.03}&layer=mapnik&marker=${l.lat}%2C${l.lng}`}
            />
          ) : <div className="map" />}
          <p className="muted" style={{ marginTop: 12 }}>Exact location is shared after booking is confirmed.</p>
        </section>

        <section className="section">
          <h2 style={{ marginBottom: 20 }}>Meet your host</h2>
          <div className="hostcard">
            <div className="host-badge-card">
              <div className="host-badge-left">
                <div className="host-avatar-wrap">
                  <Avatar name={l.host.name} src={l.host.avatar_url} size="xl" />
                  {l.host.superhost && <span className="sh-pin lg"><SuperhostBadge size={24} /></span>}
                </div>
                <h3>{l.host.name}</h3>
                <span className="muted" style={{ fontSize: 13 }}>{l.host.superhost ? "Superhost" : "Host"}</span>
              </div>
              <div className="host-badge-stats">
                <div><b>{l.review_count}</b><span>Reviews</span></div>
                <div><b>{rating(l.rating_avg)} ★</b><span>Rating</span></div>
                <div><b>{hostYears}</b><span>Year{hostYears > 1 ? "s" : ""} hosting</span></div>
              </div>
            </div>
            <div className="host-bio-col">
              {l.host.superhost && (
                <div style={{ marginBottom: 12 }}>
                  <b style={{ fontSize: 18 }}>{l.host.name} is a Superhost</b>
                  <p className="muted" style={{ margin: "4px 0 0" }}>
                    Superhosts are experienced, highly rated hosts who are committed to providing great stays for guests.
                  </p>
                </div>
              )}
              <p className="muted" style={{ margin: "0 0 8px" }}>
                Joined {fmtMonthYear(l.host.joined_at)} · {l.host.listing_count} listing{l.host.listing_count === 1 ? "" : "s"}
              </p>
              <p style={{ margin: "0 0 20px", fontSize: 15, lineHeight: 1.55 }}>{l.host.bio}</p>
              <button type="button" className="btn btn-dark" onClick={() => setMessageModal(true)}>
                Message host
              </button>
            </div>
          </div>
        </section>

        <section className="section" style={{ borderBottom: 0 }}>
          <h2>Things to know</h2>
          <div className="things-grid">
            <div className="things-col">
              <h3>House rules</h3>
              <p>Check-in after 2:00 pm</p>
              <p>Checkout before 11:00 am</p>
              <p>{l.max_guests} guest{l.max_guests > 1 ? "s" : ""} maximum</p>
            </div>
            <div className="things-col">
              <h3>Safety &amp; property</h3>
              <p>Smoke &amp; carbon monoxide safety info</p>
              <p>Verify quiet hours with your host</p>
              <p>Security &amp; access details shared after booking</p>
            </div>
            <div className="things-col">
              <h3>Cancellation policy</h3>
              <p>Free cancellation before check-in.</p>
              <p>Review your booking in <Link href="/trips" className="link">Trips</Link> for full refund details.</p>
            </div>
          </div>
        </section>

        {allAmenities && (
          <Modal title="What this place offers" onClose={() => setAllAmenities(false)}>
            <div style={{ display: "grid", gap: 18 }}>
              {l.amenities.map((a) => (
                <div className="amen" key={a.id} style={{ paddingBottom: 12, borderBottom: "1px solid #f0f0f0" }}>
                  <span className="ic"><AmenityIcon name={a.name} size={22} /></span>
                  <span>{a.name}</span>
                </div>
              ))}
            </div>
          </Modal>
        )}

        {messageModal && (
          <Modal
            size="sm"
            title={`Message ${l.host.name}`}
            onClose={() => setMessageModal(false)}
            footer={<button type="button" className="btn btn-dark" onClick={() => setMessageModal(false)}>Close</button>}
          >
            <div className="row gap12" style={{ marginBottom: 16 }}>
              <Avatar name={l.host.name} src={l.host.avatar_url} size="md" />
              <div>
                <b style={{ display: "block", fontSize: 16 }}>{l.host.name}</b>
                <span className="muted">{l.host.superhost ? "Superhost" : "Host"} · {l.city}</span>
              </div>
            </div>
            <div style={{ padding: 16, borderRadius: 12, background: "var(--soft)", border: "1px solid var(--line)" }}>
              <b style={{ display: "block", marginBottom: 4 }}>Messaging — Coming soon</b>
              <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
                Direct guest-to-host messaging isn’t active in this demo yet. You can still check availability and complete a booking directly on this page.
              </p>
            </div>
          </Modal>
        )}
      </div>

      {/* Mobile Fixed Bottom Reservation Bar */}
      <div className="mobile-book-bar">
        <div>
          <div className="mbb-price">
            <b>{inr(quote ? quote.total : l.price_per_night)}</b>{" "}
            <span className="muted">{quote ? `for ${quote.nights} nights` : "night"}</span>
          </div>
          <div className="mbb-dates">
            {checkIn && checkOut ? fmtRange(checkIn, checkOut) : "Select dates"}
          </div>
        </div>
        {isOwner ? (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => router.push(`/host/listings/${l.id}/edit`)}>
            Edit listing
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={reserve} disabled={!!quoteErr}>
            {checkIn && checkOut ? "Reserve" : "Check availability"}
          </button>
        )}
      </div>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={null}><ListingDetail /></Suspense>;
}
