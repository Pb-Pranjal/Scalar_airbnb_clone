"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import type { Booking } from "@/lib/types";
import { fmtRange, inr, locationLabel } from "@/lib/format";
import { Modal } from "@/components/ui";

type Tab = "upcoming" | "past" | "cancelled";

export default function TripsPage() {
  const { ready, user, toast } = useApp();
  const [trips, setTrips] = useState<Booking[] | null>(null);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [reviewing, setReviewing] = useState<Booking | null>(null);
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.bookings().then(setTrips).catch((e: Error) => { setTrips([]); toast(e.message, "error"); });
  }, [toast]);
  useEffect(() => { if (ready) load(); }, [ready, user?.id, load]);

  const filtered = (trips ?? []).filter((t) =>
    tab === "cancelled" ? t.status === "cancelled" : t.status === "confirmed" && (tab === "past" ? t.is_past : !t.is_past));
  const counts = {
    upcoming: (trips ?? []).filter((t) => t.status === "confirmed" && !t.is_past).length,
    past: (trips ?? []).filter((t) => t.status === "confirmed" && t.is_past).length,
    cancelled: (trips ?? []).filter((t) => t.status === "cancelled").length,
  };

  const doCancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try { await api.cancelBooking(cancelling.id); toast("Trip cancelled. Those dates are open again."); setCancelling(null); load(); }
    catch (e) { toast((e as Error).message, "error"); }
    finally { setBusy(false); }
  };

  const doReview = async () => {
    if (!reviewing) return;
    setBusy(true);
    try {
      await api.addReview(reviewing.listing_id, reviewing.id, stars, text);
      toast("Thanks for your review!");
      setReviewing(null); setText(""); setStars(5); load();
    } catch (e) { toast((e as Error).message, "error"); }
    finally { setBusy(false); }
  };

  return (
    <div className="container page">
      <h1>Trips</h1>
      <div className="tabs">
        {(["upcoming", "past", "cancelled"] as Tab[]).map((t) => (
          <button key={t} className={`tab ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)} ({counts[t]})
          </button>
        ))}
      </div>

      {trips === null ? <div className="skel" style={{ height: 180 }} /> : filtered.length === 0 ? (
        <div className="empty trips-empty">
          <h2>
            {tab === "upcoming"
              ? "No upcoming trips yet"
              : tab === "past"
                ? "No past trips yet"
                : "No cancelled trips"}
          </h2>
          <p className="muted">
            {tab === "upcoming"
              ? "Time to dust off your bags and start planning your next adventure."
              : tab === "past"
                ? "Once you complete a stay, your trip history and reviews will appear here."
                : "Any reservations you cancel will be listed here for your records."}
          </p>
          <Link href="/" className="btn btn-dark">Start searching</Link>
        </div>
      ) : (
        <div className="trips">
          {filtered.map((t) => (
            <div className="trip" key={t.id}>
              <Link href={`/trips/${t.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {t.cover && <img src={t.cover} alt={t.title} />}
              </Link>
              <div>
                <span className={`status ${t.status === "cancelled" ? "cancelled" : t.is_past ? "past" : "confirmed"}`}>
                  {t.status === "cancelled" ? "Cancelled" : t.is_past ? "Completed" : "Confirmed"}
                </span>
                <h3 style={{ marginTop: 8 }}>{t.title}</h3>
                <div className="muted">{locationLabel(t)}</div>
                <div style={{ marginTop: 8 }}><b>{fmtRange(t.check_in, t.check_out)}</b> · {t.nights} night{t.nights > 1 ? "s" : ""} · {t.guests} guest{t.guests > 1 ? "s" : ""}</div>
                <div className="muted">Code {t.confirmation_code} · Total {inr(t.total)}</div>
              </div>
              <div className="actions">
                <Link href={`/trips/${t.id}`} className="btn btn-outline btn-sm">View details</Link>
                {t.can_review && <button className="btn btn-dark btn-sm" onClick={() => setReviewing(t)}>Leave a review</button>}
                {t.can_cancel && <button className="btn btn-danger btn-sm" onClick={() => setCancelling(t)}>Cancel trip</button>}
                {t.reviewed && <span className="muted" style={{ textAlign: "center" }}>✓ Reviewed</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {cancelling && (
        <Modal size="sm" title="Cancel this trip?" onClose={() => setCancelling(null)}
          footer={<><button className="btn-ghost" onClick={() => setCancelling(null)}>Keep trip</button>
            <button className="btn btn-dark" disabled={busy} onClick={doCancel}>{busy ? "Cancelling…" : "Yes, cancel"}</button></>}>
          <p style={{ marginTop: 0, fontSize: 16 }}><b>{cancelling.title}</b><br />{fmtRange(cancelling.check_in, cancelling.check_out)}</p>
          <p className="muted">You’ll get a full (mock) refund of {inr(cancelling.total)}.</p>
        </Modal>
      )}

      {reviewing && (
        <Modal size="sm" title="How was your stay?" onClose={() => setReviewing(null)}
          footer={<><span className="muted">{reviewing.title}</span>
            <button className="btn btn-dark" disabled={busy || text.trim().length < 5} onClick={doReview}>{busy ? "Posting…" : "Post review"}</button></>}>
          <div className="stars" style={{ marginBottom: 16 }}>
            {[1, 2, 3, 4, 5].map((n) => <button key={n} className={n <= stars ? "on" : ""} onClick={() => setStars(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`}>★</button>)}
          </div>
          <textarea className="input" placeholder="Share what you loved (and anything future guests should know)" value={text} onChange={(e) => setText(e.target.value)} />
        </Modal>
      )}
    </div>
  );
}
