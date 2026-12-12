"use client";

import Link from "next/link";
import { useState } from "react";

type Tab = "all" | "account" | "updates";

export default function NotificationsPage() {
  const [tab, setTab] = useState<Tab>("all");

  return (
    <div className="container page" style={{ maxWidth: 820 }}>
      <div className="crumb">
        <Link href="/account-settings" className="link">Account</Link>
        <span>›</span>
        <span>Notifications</span>
      </div>
      <h1>Notifications</h1>

      <div className="tabs">
        {(["all", "account", "updates"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            className={`tab ${tab === t ? "on" : ""}`}
            onClick={() => setTab(t)}
          >
            {t === "all" ? "All" : t === "account" ? "Account & trips" : "Offers & updates"}
          </button>
        ))}
      </div>

      <div className="empty trips-empty">
        <div style={{ fontSize: 40, marginBottom: 10 }}>🔔</div>
        <h2>You’re all caught up</h2>
        <p className="muted">
          {tab === "updates"
            ? "Travel tips, seasonal highlights, and promo preferences are coming soon."
            : "Booking confirmations, host updates, and account alerts will show up here."}
        </p>
        <div className="row gap12" style={{ justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/trips" className="btn btn-dark">View trips</Link>
          <Link href="/account-settings" className="btn btn-outline">Account settings</Link>
        </div>
      </div>
    </div>
  );
}
