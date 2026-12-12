"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import type { Booking, Card } from "@/lib/types";
import { fmtRange, inr, locationLabel, rating, todayIso } from "@/lib/format";
import { Avatar, Modal, Star } from "@/components/ui";

type ResFilter = "today" | "upcoming" | "all";

function OpenBookIllustration() {
  return (
    <svg width="108" height="86" viewBox="0 0 120 96" fill="none" aria-hidden="true">
      <ellipse cx="60" cy="82" rx="44" ry="8" fill="#EDEDED" />
      <path d="M18 28L58 18V74L18 82V28Z" fill="#D9A36B" />
      <path d="M102 28L62 18V74L102 82V28Z" fill="#C48A50" />
      <path d="M22 24L59 14V68L22 76V24Z" fill="#FFFFFF" stroke="#DCDCDC" strokeWidth="1.2" />
      <path d="M98 24L61 14V68L98 76V24Z" fill="#F7F7F7" stroke="#DCDCDC" strokeWidth="1.2" />
      <path d="M29 33L52 27M29 41L52 35M29 49L52 43M29 57L52 51" stroke="#E0E0E0" strokeWidth="2" strokeLinecap="round" />
      <path d="M68 27L91 33M68 35L91 41M68 43L91 49M68 51L91 57" stroke="#D8D8D8" strokeWidth="2" strokeLinecap="round" />
      <path d="M35 66L43 64V83L39 79L35 83V66Z" fill="#E31C5F" />
    </svg>
  );
}

export default function HostDashboard() {
  const { ready, user, users, switchUser, hostSection, setHostSection, toast } = useApp();
  const [resFilter, setResFilter] = useState<ResFilter>("upcoming");
  const [listings, setListings] = useState<Card[] | null>(null);
  const [res, setRes] = useState<{ bookings: Booking[]; stats: { upcoming: number; earnings: number; total: number } } | null>(null);
  const [deleting, setDeleting] = useState<Card | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    Promise.all([api.hostListings(), api.hostBookings()])
      .then(([l, r]) => { setListings(l); setRes(r); })
      .catch((e: Error) => { setListings([]); toast(e.message, "error"); });
  }, [toast]);

  useEffect(() => { if (ready && user?.is_host) load(); }, [ready, user, load]);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try { await api.deleteListing(deleting.id); toast("Listing deleted"); setDeleting(null); load(); }
    catch (e) { toast((e as Error).message, "error"); setDeleting(null); }
    finally { setBusy(false); }
  };

  const today = todayIso();
  const filteredBookings = useMemo(() => {
    const all = res?.bookings ?? [];
    if (resFilter === "today") {
      return all.filter((b) => b.status === "confirmed" && b.check_in <= today && b.check_out >= today);
    }
    if (resFilter === "upcoming") {
      return all.filter((b) => b.status === "confirmed" && !b.is_past);
    }
    return all;
  }, [res?.bookings, resFilter, today]);

  if (ready && user && !user.is_host) {
    return (
      <div className="soon">
        <div className="big">🏡</div>
        <h1>Hosting needs a host account</h1>
        <p className="muted">You’re signed in as {user.name}, a guest. Switch to one of the demo hosts to manage listings.</p>
        <div className="row gap12" style={{ justifyContent: "center", flexWrap: "wrap", marginTop: 16 }}>
          {users.filter((u) => u.is_host).map((u) => (
            <button type="button" key={u.id} className="btn btn-outline" onClick={() => switchUser(u.id)}>
              <Avatar name={u.name} src={u.avatar_url} />{u.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="host-shell">
      <div className="container page">
        <div className="row between" style={{ flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div>
            <h1>{hostSection === "today" ? `Welcome back, ${user?.name.split(" ")[0] ?? "Host"}` : "Your listings"}</h1>
            <p className="muted" style={{ margin: 0 }}>
              {hostSection === "today"
                ? "Manage your reservations, payouts, and hosting activity."
                : `${listings?.length ?? 0} active listing${listings?.length === 1 ? "" : "s"}`}
            </p>
          </div>
          <div className="row gap8">
            <button
              type="button"
              className={`host-mode-btn ${hostSection === "today" ? "on" : ""}`}
              onClick={() => setHostSection("today")}
            >
              Reservations
            </button>
            <button
              type="button"
              className={`host-mode-btn ${hostSection === "listings" ? "on" : ""}`}
              onClick={() => setHostSection("listings")}
            >
              Listings ({listings?.length ?? 0})
            </button>
            <Link href="/host/listings/new" className="btn btn-dark btn-sm" style={{ borderRadius: 999, padding: "10px 18px" }}>
              + Create listing
            </Link>
          </div>
        </div>

        <div className="stats">
          <div className="stat"><span className="muted">Active listings</span><b>{listings?.length ?? "–"}</b></div>
          <div className="stat"><span className="muted">Upcoming reservations</span><b>{res?.stats.upcoming ?? "–"}</b></div>
          <div className="stat"><span className="muted">Earnings (before fees)</span><b>{res ? inr(res.stats.earnings) : "–"}</b></div>
        </div>

        {hostSection === "today" ? (
          <>
            <div className="host-pills" role="tablist" aria-label="Reservation filters">
              <button
                type="button"
                role="tab"
                aria-selected={resFilter === "today"}
                className={`host-pill ${resFilter === "today" ? "on" : ""}`}
                onClick={() => setResFilter("today")}
              >
                Today
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={resFilter === "upcoming"}
                className={`host-pill ${resFilter === "upcoming" ? "on" : ""}`}
                onClick={() => setResFilter("upcoming")}
              >
                Upcoming ({res?.stats.upcoming ?? 0})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={resFilter === "all"}
                className={`host-pill ${resFilter === "all" ? "on" : ""}`}
                onClick={() => setResFilter("all")}
              >
                All reservations ({res?.stats.total ?? 0})
              </button>
            </div>

            {res === null ? (
              <div className="skel" style={{ height: 220 }} />
            ) : filteredBookings.length === 0 ? (
              <div className="host-empty">
                <OpenBookIllustration />
                <h2>You don’t have any {resFilter === "today" ? "check-ins today" : resFilter === "upcoming" ? "upcoming reservations" : "reservations"}</h2>
                <p className="muted">
                  {resFilter === "today"
                    ? "Check Upcoming or All reservations to review scheduled stays."
                    : "To get booked, keep your listing availability and pricing up to date."}
                </p>
                <div className="row gap12" style={{ justifyContent: "center", marginTop: 18 }}>
                  {resFilter === "today" && (res.stats.upcoming > 0 || res.stats.total > 0) ? (
                    <button type="button" className="btn btn-dark" onClick={() => setResFilter("upcoming")}>
                      View upcoming ({res.stats.upcoming})
                    </button>
                  ) : (
                    <Link href="/host/listings/new" className="btn btn-dark">Create a listing</Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr><th>Guest</th><th>Listing</th><th>Dates</th><th>Guests</th><th>Payout</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((b) => (
                      <tr key={b.id}>
                        <td><div className="row gap8"><Avatar name={b.guest_name} src={b.guest_avatar} /><b>{b.guest_name}</b></div></td>
                        <td><Link href={`/listings/${b.listing_id}`} className="link">{b.title}</Link></td>
                        <td>{fmtRange(b.check_in, b.check_out)} <span className="muted">({b.nights}n)</span></td>
                        <td>{b.guests}</td>
                        <td><b>{inr(b.nights * b.nightly_rate + b.cleaning_fee)}</b></td>
                        <td>
                          <span className={`status ${b.status === "cancelled" ? "cancelled" : b.is_past ? "past" : "confirmed"}`}>
                            {b.status === "cancelled" ? "Cancelled" : b.is_past ? "Completed" : "Upcoming"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : listings === null ? (
          <div className="skel" style={{ height: 220 }} />
        ) : listings.length === 0 ? (
          <div className="host-empty">
            <OpenBookIllustration />
            <h2>No listings yet</h2>
            <p className="muted">Create your first listing to start welcoming guests.</p>
            <Link href="/host/listings/new" className="btn btn-dark" style={{ marginTop: 14 }}>Create listing</Link>
          </div>
        ) : (
          <div className="host-listings-grid">
            {listings.map((c) => (
              <div className="host-lcard" key={c.id}>
                <Link href={`/listings/${c.id}`} className="host-lcard-img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.photos[0]} alt={c.title} />
                  <span className="host-listed-pill">
                    <i className="green-dot" />
                    Listed
                  </span>
                </Link>
                <div className="host-lcard-body">
                  <div className="row between gap8">
                    <Link href={`/listings/${c.id}`} className="host-lcard-title">{c.title}</Link>
                    <span className="row" style={{ gap: 3, fontSize: 13, flex: "none" }}>
                      <Star size={11} />
                      {c.review_count ? rating(c.rating_avg) : "New"}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 13 }}>{c.property_type} · {locationLabel(c)}</div>
                  <div className="host-lcard-meta">
                    <span><b>{inr(c.price_per_night)}</b> / night</span>
                    <span className="muted">{c.upcoming_bookings ?? 0} upcoming</span>
                  </div>
                  <div className="row gap8" style={{ marginTop: 12 }}>
                    <Link href={`/host/listings/${c.id}/edit`} className="btn btn-outline btn-sm" style={{ flex: 1 }}>Edit</Link>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(c)}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {deleting && (
          <Modal
            size="sm"
            title="Delete this listing?"
            onClose={() => setDeleting(null)}
            footer={
              <>
                <button type="button" className="btn-ghost" onClick={() => setDeleting(null)}>Keep it</button>
                <button type="button" className="btn btn-dark" disabled={busy} onClick={remove}>
                  {busy ? "Deleting…" : "Delete listing"}
                </button>
              </>
            }
          >
            <p style={{ marginTop: 0, fontSize: 16 }}><b>{deleting.title}</b></p>
            <p className="muted">It will be removed from search. Listings with upcoming bookings can’t be deleted.</p>
          </Modal>
        )}
      </div>
    </div>
  );
}
