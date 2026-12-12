"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import type { Listing, Quote } from "@/lib/types";
import { fmtRange, inr, rating } from "@/lib/format";
import DateRangePicker from "@/components/DateRangePicker";
import { Avatar, ChevronIcon, Laurel, Modal, Star, SuperhostBadge } from "@/components/ui";

function Checkout() {
  const sp = useSearchParams();
  const router = useRouter();
  const { ready, user, toast } = useApp();
  const listingId = sp.get("listing") ?? "";
  const [checkIn, setCheckIn] = useState(sp.get("check_in") ?? "");
  const [checkOut, setCheckOut] = useState(sp.get("check_out") ?? "");
  const [guests, setGuests] = useState(Math.max(1, Number(sp.get("guests") ?? 1)));

  const [l, setL] = useState<Listing | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [hostMsg, setHostMsg] = useState("");
  const [editDates, setEditDates] = useState(false);
  const [editGuests, setEditGuests] = useState(false);
  const [draftDates, setDraftDates] = useState({ checkIn: "", checkOut: "" });
  const [draftGuests, setDraftGuests] = useState(1);
  const [card, setCard] = useState({ number: "4242 4242 4242 4242", exp: "12/30", cvv: "123", zip: "110001" });

  useEffect(() => {
    if (!ready) return;
    api.listing(listingId).then(setL).catch((e: Error) => setError(e.message));
  }, [ready, listingId]);

  useEffect(() => {
    if (!ready || !listingId || !checkIn || !checkOut) return;
    setError("");
    api.quote(listingId, checkIn, checkOut, guests)
      .then(setQuote)
      .catch((e: Error) => setError(e.message));
  }, [ready, listingId, checkIn, checkOut, guests]);

  const confirm = async () => {
    if (!l) return;
    setBusy(true); setError("");
    try {
      const b = await api.book(l.id, checkIn, checkOut, guests);
      toast("Booking confirmed! Your dates are reserved.");
      router.push(`/trips/${b.id}?new=1`);
    } catch (e) {
      setError((e as Error).message);
      toast((e as Error).message, "error");
      setBusy(false);
    }
  };

  if (error && (!l || !quote)) {
    return (
      <div className="soon">
        <div className="big">⚠️</div>
        <h1>{error}</h1>
        <Link className="btn btn-dark" href={listingId ? `/listings/${listingId}` : "/"}>Go back</Link>
      </div>
    );
  }
  if (!l || !quote) return <div className="narrow"><div className="skel" style={{ height: 420, marginTop: 48 }} /></div>;

  const valid = card.number.replace(/\s/g, "").length >= 12 && card.exp.length >= 4 && card.cvv.length >= 3;
  const hostYear = l.host.joined_at.slice(0, 4);
  const isGuestFav = l.host.superhost && l.rating_avg >= 4.5;
  const backHref = `/listings/${l.id}?check_in=${checkIn}&check_out=${checkOut}&guests=${guests}`;

  return (
    <div className="checkout-wrap">
      <div className="checkout-head-row">
        <Link href={backHref} className="checkout-back" aria-label="Back to listing">
          <ChevronIcon dir="left" size={16} />
        </Link>
        <h1>Request to book</h1>
      </div>

      <div className="checkout">
        <div>
          <div className="checkout-card">
            <h2>Message the host</h2>
            <p className="muted" style={{ margin: "4px 0 18px", lineHeight: 1.45 }}>
              Before you can continue, let {l.host.name} know a little about your trip and why their place is a good fit.
            </p>
            <div className="checkout-host-row">
              <div className="host-avatar-wrap">
                <Avatar name={l.host.name} src={l.host.avatar_url} size="md" />
                {l.host.superhost && <span className="sh-pin"><SuperhostBadge size={16} /></span>}
              </div>
              <div>
                <b style={{ display: "block", fontSize: 15 }}>{l.host.name}</b>
                <span className="muted" style={{ fontSize: 13 }}>Hosting since {hostYear}</span>
              </div>
            </div>
            <textarea
              className="input checkout-msg"
              value={hostMsg}
              onChange={(e) => setHostMsg(e.target.value)}
              placeholder={`Example: "Hi ${l.host.name}, we're visiting ${l.city} for a short getaway and your place looks like a great fit."`}
              aria-label="Message to host"
            />
          </div>

          <div className="cblock">
            <h2>Proceed to payment</h2>
            <p style={{ margin: "0 0 12px", fontSize: 15 }}>
              Complete your demo payment below to confirm this reservation immediately.
            </p>
            <div className="mock-pill">🧪 Demo checkout — no real payment is processed. Any card details work.</div>
            <div className="input-group">
              <input className="input" aria-label="Card number" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} placeholder="Card number" inputMode="numeric" />
              <div className="cols">
                <input className="input" aria-label="Expiration" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} placeholder="MM/YY" />
                <input className="input" aria-label="CVV" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value })} placeholder="CVV" inputMode="numeric" />
              </div>
              <input className="input" aria-label="Postal code" value={card.zip} onChange={(e) => setCard({ ...card, zip: e.target.value })} placeholder="Postal code" />
            </div>
          </div>

          <div className="cblock" style={{ borderBottom: 0 }}>
            <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
              By selecting the button, I agree to the <span className="u">booking terms</span> and house rules for this demo reservation.
            </p>
            {error && <div className="err">⚠ {error}</div>}
            {user?.id === l.host_id && <div className="err">You can’t book your own listing.</div>}
            <button
              type="button"
              className="btn btn-primary btn-block checkout-submit"
              disabled={busy || !valid || !user || user.id === l.host_id}
              onClick={confirm}
            >
              {busy ? "Confirming…" : "Confirm and pay"}
            </button>
          </div>
        </div>

        <aside className="summary-col">
          <div className="summary-badge-top">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#008a05" aria-hidden="true">
              <path d="M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z" />
            </svg>
            <span>Instant confirmation in this demo</span>
          </div>

          <div className="summary-card">
            <div className="summary-top">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.photos[0]} alt={l.title} />
              <div style={{ minWidth: 0 }}>
                <div className="summary-title">{l.title}</div>
                <div className="row gap8 summary-meta">
                  <span className="row" style={{ gap: 4, fontWeight: 600 }}>
                    <Star size={11} />
                    {rating(l.rating_avg)} ({l.review_count})
                  </span>
                  {isGuestFav && (
                    <span className="row" style={{ gap: 4, fontWeight: 600 }}>
                      <Laurel side="left" size={11} />
                      Guest favourite
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="summary-row">
              <b>Free cancellation</b>
              <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.45 }}>
                Cancel any time before check-in for a full refund.
              </p>
            </div>

            <div className="summary-row flex">
              <div>
                <b>Dates</b>
                <div>{fmtRange(checkIn, checkOut)} {checkOut.slice(0, 4)}</div>
              </div>
              <button
                type="button"
                className="change-pill"
                onClick={() => { setDraftDates({ checkIn, checkOut }); setEditDates(true); }}
              >
                Change
              </button>
            </div>

            <div className="summary-row flex">
              <div>
                <b>Guests</b>
                <div>{guests} guest{guests > 1 ? "s" : ""}</div>
              </div>
              <button
                type="button"
                className="change-pill"
                onClick={() => { setDraftGuests(guests); setEditGuests(true); }}
              >
                Change
              </button>
            </div>

            <div className="summary-price-sec">
              <b style={{ display: "block", fontSize: 15, marginBottom: 10 }}>Price details</b>
              <div className="price-rows compact">
                <div><span>{quote.nights} night{quote.nights > 1 ? "s" : ""} × {inr(quote.nightly_rate)}</span><span>{inr(quote.subtotal)}</span></div>
                <div><span>Cleaning fee</span><span>{inr(quote.cleaning_fee)}</span></div>
                <div><span>Airbnb service fee</span><span>{inr(quote.service_fee)}</span></div>
                <div className="tot"><span>Total (INR)</span><span>{inr(quote.total)}</span></div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {editDates && (
        <Modal
          title="Change dates"
          onClose={() => setEditDates(false)}
          footer={
            <>
              <button type="button" className="link" onClick={() => setDraftDates({ checkIn: "", checkOut: "" })}>Clear dates</button>
              <button
                type="button"
                className="btn btn-dark"
                disabled={!draftDates.checkIn || !draftDates.checkOut}
                onClick={() => {
                  setCheckIn(draftDates.checkIn);
                  setCheckOut(draftDates.checkOut);
                  setEditDates(false);
                }}
              >
                Save
              </button>
            </>
          }
        >
          <DateRangePicker
            checkIn={draftDates.checkIn}
            checkOut={draftDates.checkOut}
            booked={l.booked_ranges}
            onChange={(a, b) => setDraftDates({ checkIn: a, checkOut: b })}
          />
        </Modal>
      )}

      {editGuests && (
        <Modal
          size="sm"
          title="Change guests"
          onClose={() => setEditGuests(false)}
          footer={
            <button
              type="button"
              className="btn btn-dark btn-block"
              onClick={() => { setGuests(draftGuests); setEditGuests(false); }}
            >
              Save
            </button>
          }
        >
          <div className="stepper">
            <div>
              <b style={{ fontWeight: 600, fontSize: 16 }}>Guests</b>
              <br />
              <span className="muted" style={{ fontSize: 13 }}>Maximum {l.max_guests} guests</span>
            </div>
            <div className="ctl">
              <button
                type="button"
                aria-label="Fewer guests"
                disabled={draftGuests <= 1}
                onClick={() => setDraftGuests((g) => Math.max(1, g - 1))}
              >
                −
              </button>
              <span className="num">{draftGuests}</span>
              <button
                type="button"
                aria-label="More guests"
                disabled={draftGuests >= l.max_guests}
                onClick={() => setDraftGuests((g) => Math.min(l.max_guests, g + 1))}
              >
                +
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Checkout /></Suspense>;
}
