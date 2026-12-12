"use client";

import Link from "next/link";
import { useState } from "react";
import { SearchIcon } from "@/components/ui";

type Filter = "all" | "travelling" | "support";

export default function MessagesPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);

  return (
    <div className="container page messages-page">
      <div className="messages-shell">
        <aside className="messages-sidebar">
          <div className="messages-head">
            <h1>Messages</h1>
            <button
              type="button"
              className="round-btn sm"
              aria-label="Search messages"
              onClick={() => setSearching((s) => !s)}
            >
              <SearchIcon size={13} />
            </button>
          </div>

          {searching && (
            <input
              type="search"
              className="input"
              style={{ padding: "9px 12px", fontSize: 14, marginBottom: 12 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search all messages"
              aria-label="Search all messages"
            />
          )}

          <div className="messages-pills">
            {(["all", "travelling", "support"] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                className={`msg-pill ${filter === f ? "on" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f[0].toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          <div className="messages-empty-list">
            <div style={{ fontSize: 32, marginBottom: 8 }}>💬</div>
            <b>You don’t have any messages</b>
            <p className="muted">
              {query
                ? `No conversations matching “${query}”.`
                : filter === "support"
                  ? "No active support threads right now."
                  : "When you receive a new message from a host or guest, it will appear here."}
            </p>
          </div>
        </aside>

        <section className="messages-main">
          <div className="messages-soon-card">
            <span className="tag" style={{ marginBottom: 10, display: "inline-block" }}>Coming soon</span>
            <h2>Messaging — Coming soon</h2>
            <p className="muted" style={{ margin: "8px 0 20px", lineHeight: 1.55, maxWidth: 420 }}>
              Direct guest-to-host messaging isn’t active in this demo yet. You can browse stays, check availability, and manage your reservations from Trips.
            </p>
            <div className="row gap12" style={{ justifyContent: "center", flexWrap: "wrap" }}>
              <Link href="/trips" className="btn btn-dark">View trips</Link>
              <Link href="/" className="btn btn-outline">Back to explore</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
