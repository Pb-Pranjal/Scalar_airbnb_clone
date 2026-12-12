"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import type { Booking, Listing } from "@/lib/types";
import { fmtLong, fmtRange, inr, locationLabel } from "@/lib/format";
import { Avatar, Modal } from "@/components/ui";

function TripDetail() {
  const { id } = useParams<{ id: string }>();
  const fresh = useSearchParams().get("new") === "1";
  const { ready, user, toast } = useApp();
  const [b, setB] = useState<Booking | null>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");
  const [messageModal, setMessageModal] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready) return;
    api.booking(id)
      .then((booking) => {
        setB(booking);
        api.listing(booking.listing_id).then(setListing).catch(() => setListing(null));
      })
      .catch((e: Error) => setError(e.message));
  }, [id, ready, user?.id]);

  const doCancel = async () => {
    if (!b) return;
    setBusy(true);
    try {
      const updated = await api.cancelBooking(b.id);
      setB(updated);
      setConfirmCancel(false);
      toast("Trip cancelled. Those dates are open again.");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="soon"><div className="big">🔍</div><h1>{error}</h1><Link href="/trips" className="btn btn-dark">Back to trips</Link></div>;
  if (!b) return <div className="container page trip-confirm-wrap"><div className="skel" style={{ height: 360 }} /></div>;

  const canCancel = b.can_cancel && (!listing || user?.id !== listing.host_id);

  return (
    <div className="container page trip-confirm-wrap">
      {fresh && b.status === "confirmed" ? (
        <div className="success trip-confirm-hero">
          <div className="tick" aria-hidden="true">✓</div>
          <span className="status confirmed" style={{ marginBottom: 10 }}>Confirmed</span>
          <h1>You’re going to {b.city}!</h1>
          <p style={{ margin: "6px 0 0", fontSize: 16, fontWeight: 500 }}>{b.title}</p>
          <p className="muted">
            Your booking is confirmed. Confirmation code <b>{b.confirmation_code}</b>
          </p>
        </div>
      ) : (
        <div className="trip-confirm-head">
          <div className="row gap12" style={{ flexWrap: "wrap", marginBottom: 8 }}>
            <span className={`status ${b.status === "cancelled" ? "cancelled" : b.is_past ? "past" : "confirmed"}`}>
              {b.status === "cancelled" ? "Cancelled" : b.is_past ? "Completed" : "Confirmed"}
            </span>
            <span className="muted" style={{ fontSize: 14 }}>
              Confirmation code <b style={{ color: "var(--ink)" }}>{b.confirmation_code}</b>
            </span>
          </div>
          <h1>{b.title}</h1>
        </div>
      )}

      <div className="trip-confirm-grid">
        <div className="trip-confirm-main">
          <div className="trip trip-detail-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {b.cover && <img src={b.cover} alt={b.title} />}
            <div style={{ minWidth: 0 }}>
              <span className={`status ${b.status === "cancelled" ? "cancelled" : b.is_past ? "past" : "confirmed"}`}>
                {b.status === "cancelled" ? "Cancelled" : b.is_past ? "Completed" : "Confirmed"}
              </span>
              <h3 style={{ marginTop: 8 }}>{b.title}</h3>
              <div className="muted" style={{ marginBottom: 6 }}>{b.property_type} · {locationLabel(b)}</div>
              {listing && (
                <div className="muted" style={{ fontSize: 14, marginBottom: 10 }}>
                  Hosted by <b style={{ color: "var(--ink)" }}>{listing.host.name}</b>
                </div>
              )}
              <div className="row gap12" style={{ flexWrap: "wrap", marginTop: 6 }}>
                <Link href={`/listings/${b.listing_id}`} className="link">View listing</Link>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setMessageModal(true)}>
                  Message host
                </button>
              </div>
            </div>
          </div>

          <div className="cblock">
            <h2>Trip details</h2>
            <div className="kv"><div><b>Check-in</b>{fmtLong(b.check_in)}</div></div>
            <div className="kv"><div><b>Check-out</b>{fmtLong(b.check_out)}</div></div>
            <div className="kv"><div><b>Nights</b>{b.nights} night{b.nights > 1 ? "s" : ""}</div></div>
            <div className="kv" style={{ marginBottom: 0 }}>
              <div><b>Guests</b>{b.guests} guest{b.guests > 1 ? "s" : ""}</div>
            </div>
          </div>

          <div className="cblock" style={canCancel ? undefined : { borderBottom: 0 }}>
            <h2>Cancellation policy</h2>
            <p className="trip-confirm-policy">
              Free cancellation before check-in. Review your booking in{" "}
              <Link href="/trips" className="link">Trips</Link> for full refund details.
            </p>
          </div>

          {canCancel && (
            <div className="cblock" style={{ borderBottom: 0 }}>
              <h2>Cancel trip</h2>
              <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>
                Need to change your plans? You can cancel this upcoming booking for a full (mock) refund.
              </p>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmCancel(true)}>
                Cancel trip
              </button>
            </div>
          )}
        </div>

        <aside className="trip-confirm-side">
          <div className="summary-card">
            <h2>Price details</h2>
            <div className="price-rows compact">
              <div>
                <span>{inr(b.nightly_rate)} × {b.nights} night{b.nights > 1 ? "s" : ""}</span>
                <span>{inr(b.nightly_rate * b.nights)}</span>
              </div>
              <div>
                <span>Cleaning fee</span>
                <span>{inr(b.cleaning_fee)}</span>
              </div>
              <div>
                <span>Airbnb service fee</span>
                <span>{inr(b.service_fee)}</span>
              </div>
              <div className="tot">
                <span>Total (INR)</span>
                <span>{inr(b.total)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="trip-confirm-actions">
        <Link href="/trips" className="btn btn-primary">View my trips</Link>
        <Link href="/" className="btn btn-outline">Back to explore</Link>
      </div>

      {messageModal && (
        <Modal
          size="sm"
          title={listing ? `Message ${listing.host.name}` : "Message host"}
          onClose={() => setMessageModal(false)}
          footer={<button type="button" className="btn btn-dark" onClick={() => setMessageModal(false)}>Close</button>}
        >
          {listing && (
            <div className="row gap12" style={{ marginBottom: 16 }}>
              <Avatar name={listing.host.name} src={listing.host.avatar_url} size="md" />
              <div>
                <b style={{ display: "block", fontSize: 16 }}>{listing.host.name}</b>
                <span className="muted">{listing.host.superhost ? "Superhost" : "Host"} · {b.city}</span>
              </div>
            </div>
          )}
          <div style={{ padding: 16, borderRadius: 12, background: "var(--soft)", border: "1px solid var(--line)" }}>
            <b style={{ display: "block", marginBottom: 4 }}>Messaging — Coming soon</b>
            <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
              Direct guest-to-host messaging isn’t active in this demo yet. You can still view your reservation details and manage your booking on this page.
            </p>
          </div>
        </Modal>
      )}

      {confirmCancel && (
        <Modal
          size="sm"
          title="Cancel this trip?"
          onClose={() => setConfirmCancel(false)}
          footer={
            <>
              <button type="button" className="btn-ghost" onClick={() => setConfirmCancel(false)}>Keep trip</button>
              <button type="button" className="btn btn-dark" disabled={busy} onClick={doCancel}>
                {busy ? "Cancelling…" : "Yes, cancel"}
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0, fontSize: 16 }}>
            <b>{b.title}</b>
            <br />
            {fmtRange(b.check_in, b.check_out)}
          </p>
          <p className="muted">You’ll get a full (mock) refund of {inr(b.total)}.</p>
        </Modal>
      )}
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={null}><TripDetail /></Suspense>;
}
