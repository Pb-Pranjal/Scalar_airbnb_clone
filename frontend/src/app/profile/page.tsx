"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import type { Booking } from "@/lib/types";
import { fmtMonthYear, fmtRange, locationLabel } from "@/lib/format";
import { Avatar, SuperhostBadge } from "@/components/ui";

type Tab = "about" | "trips" | "connections";

export default function ProfilePage() {
  const { ready, user, users, switchUser } = useApp();
  const [tab, setTab] = useState<Tab>("about");
  const [pastTrips, setPastTrips] = useState<Booking[] | null>(null);

  useEffect(() => {
    if (!ready || !user) return;
    api.bookings()
      .then((list) => setPastTrips(list.filter((b) => b.status === "confirmed" && b.is_past)))
      .catch(() => setPastTrips([]));
  }, [ready, user]);

  if (!ready || !user) {
    return (
      <div className="container page" style={{ maxWidth: 1080 }}>
        <div className="skel" style={{ height: 340 }} />
      </div>
    );
  }

  return (
    <div className="container page profile-page">
      <div className="profile-layout">
        <aside className="profile-nav" aria-label="Profile sections">
          <h1>Profile</h1>
          <button
            type="button"
            className={`profile-nav-item ${tab === "about" ? "active" : ""}`}
            onClick={() => setTab("about")}
          >
            <Avatar name={user.name} src={user.avatar_url} />
            <span>About me</span>
          </button>
          <button
            type="button"
            className={`profile-nav-item ${tab === "trips" ? "active" : ""}`}
            onClick={() => setTab("trips")}
          >
            <span className="profile-nav-ic" aria-hidden="true">🧳</span>
            <span>Past trips</span>
          </button>
          <button
            type="button"
            className={`profile-nav-item ${tab === "connections" ? "active" : ""}`}
            onClick={() => setTab("connections")}
          >
            <span className="profile-nav-ic" aria-hidden="true">👥</span>
            <span>Connections</span>
          </button>
        </aside>

        <section className="profile-main">
          {tab === "about" && (
            <>
              <div className="profile-head-row">
                <h2>About me</h2>
                <Link href="/account-settings" className="btn btn-outline btn-sm">
                  Account settings
                </Link>
              </div>

              <div className="profile-grid">
                <div className="profile-card">
                  <div className="host-avatar-wrap">
                    <Avatar name={user.name} src={user.avatar_url} size="xl" />
                    {user.superhost && <span className="sh-pin lg"><SuperhostBadge size={24} /></span>}
                  </div>
                  <h3>{user.name}</h3>
                  <span className="muted">
                    {user.is_host ? (user.superhost ? "Superhost" : "Host") : "Guest"}
                  </span>
                  <div className="profile-card-meta">
                    <div>
                      <b>{fmtMonthYear(user.joined_at)}</b>
                      <span>Joined Airbnb</span>
                    </div>
                  </div>
                </div>

                <div className="profile-info-col">
                  <div className="profile-box">
                    <h3>Bio &amp; details</h3>
                    <p className="muted" style={{ margin: "0 0 14px", lineHeight: 1.55 }}>
                      {user.bio || "Tell hosts and guests a little about yourself."}
                    </p>
                    <div className="profile-meta-line">
                      <span>Email</span>
                      <b>{user.email}</b>
                    </div>
                  </div>

                  <div className="profile-box">
                    <div className="row between" style={{ gap: 12 }}>
                      <div>
                        <h3>Identity verification</h3>
                        <p className="muted" style={{ margin: "4px 0 0", lineHeight: 1.45 }}>
                          Government ID verification is coming soon. Demo bookings currently work without verification.
                        </p>
                      </div>
                      <span className="tag" style={{ flex: "none" }}>Coming soon</span>
                    </div>
                  </div>

                  {users.length > 1 && (
                    <div className="profile-box">
                      <h3>Switch demo account</h3>
                      <p className="muted" style={{ margin: "0 0 12px", fontSize: 13 }}>
                        Try the app as a different guest or host.
                      </p>
                      <div className="profile-switch-row">
                        {users.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            className={`btn btn-sm ${u.id === user.id ? "btn-dark" : "btn-outline"}`}
                            onClick={() => switchUser(u.id)}
                          >
                            {u.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === "trips" && (
            <>
              <div className="profile-head-row">
                <h2>Past trips</h2>
                <Link href="/trips" className="link">All trips</Link>
              </div>
              {pastTrips === null ? (
                <div className="skel" style={{ height: 180 }} />
              ) : pastTrips.length === 0 ? (
                <div className="empty trips-empty">
                  <h3>No past trips yet</h3>
                  <p className="muted">Once you complete a stay, your travel history will appear here.</p>
                  <Link href="/" className="btn btn-dark">Start exploring</Link>
                </div>
              ) : (
                <div className="profile-trips-grid">
                  {pastTrips.map((b) => (
                    <Link href={`/trips/${b.id}`} key={b.id} className="profile-trip-tile">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {b.cover && <img src={b.cover} alt={b.title} />}
                      <div className="profile-trip-body">
                        <b>{b.city}</b>
                        <div className="muted">{b.title}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {fmtRange(b.check_in, b.check_out)} · {locationLabel(b)}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "connections" && (
            <>
              <div className="profile-head-row">
                <h2>Connections</h2>
              </div>
              <div className="empty trips-empty">
                <div style={{ fontSize: 40, marginBottom: 10 }}>👥</div>
                <h3>Connections — Coming soon</h3>
                <p className="muted">
                  Travel connections with people you book stays or experiences with will appear here soon.
                </p>
                <Link href="/" className="btn btn-dark">Back to explore</Link>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
