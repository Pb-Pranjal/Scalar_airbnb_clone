"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/lib/AppContext";
import { SearchIcon } from "@/components/ui";

type RoleTab = "guest" | "host";

interface GuideItem {
  id: string;
  role: RoleTab;
  tag: string;
  title: string;
  summary: string;
  href?: string;
  cta?: string;
}

const GUIDES: GuideItem[] = [
  {
    id: "book",
    role: "guest",
    tag: "Booking",
    title: "Booking your stay and choosing dates",
    summary: "Select your check-in and check-out dates directly on any listing’s calendar. Dates reserved by existing bookings are automatically blocked so double bookings cannot occur.",
    href: "/",
    cta: "Explore stays",
  },
  {
    id: "cancel",
    role: "guest",
    tag: "Cancellations",
    title: "Cancelling a reservation for a full refund",
    summary: "Upcoming confirmed bookings can be cancelled anytime before check-in from Trips or the reservation details page. Your booked dates immediately reopen on the listing calendar.",
    href: "/trips",
    cta: "Go to Trips",
  },
  {
    id: "checkout",
    role: "guest",
    tag: "Payments",
    title: "How demo checkout and price breakdowns work",
    summary: "Every reservation saves a snapshot of the nightly rate, cleaning fee, service fee, and total paid. Checkout uses simulated card inputs and creates bookings immediately.",
  },
  {
    id: "verify",
    role: "guest",
    tag: "Account",
    title: "Identity verification and profile settings",
    summary: "Government ID verification is marked Coming soon in this demo environment. You can switch between guest and host accounts anytime from the top-right account menu.",
    href: "/account-settings",
    cta: "Account settings",
  },
  {
    id: "create",
    role: "host",
    tag: "Getting started",
    title: "How to list your place on Airbnb",
    summary: "Use the guided listing wizard to pick your property category, guest capacity, address, photos (via upload up to 1.5 MB or URL), amenities, and nightly pricing.",
    href: "/host/listings/new",
    cta: "Create a listing",
  },
  {
    id: "manage",
    role: "host",
    tag: "Reservations",
    title: "Managing listings and tracking earnings",
    summary: "Visit your Host dashboard to switch between Today and Upcoming reservations, check active listings, edit prices or photos, or remove unbooked listings.",
    href: "/host",
    cta: "Host dashboard",
  },
  {
    id: "protection",
    role: "host",
    tag: "Protection",
    title: "Why listings with upcoming stays can’t be deleted",
    summary: "To protect confirmed guests, listings with active upcoming reservations cannot be deleted until those bookings pass or are cancelled.",
  },
  {
    id: "cohost",
    role: "host",
    tag: "Co-hosting",
    title: "Refer a host & find a co-host",
    summary: "Referral rewards and co-host matching tools are coming soon in a future release.",
  },
];

export default function HelpCentrePage() {
  const { user } = useApp();
  const [role, setRole] = useState<RoleTab>("guest");
  const [q, setQ] = useState("");
  const firstName = user?.name?.split(" ")[0] ?? "there";

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return GUIDES.filter((g) => {
      if (term) {
        return (
          g.title.toLowerCase().includes(term) ||
          g.summary.toLowerCase().includes(term) ||
          g.tag.toLowerCase().includes(term)
        );
      }
      return g.role === role;
    });
  }, [role, q]);

  return (
    <div className="container page help-page">
      <div className="help-hero">
        <h1>Hi {firstName}, how can we help?</h1>
        <div className="help-search">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search how-tos and more"
            aria-label="Search help articles"
          />
          <span className="help-search-btn" aria-hidden="true">
            <SearchIcon size={16} />
          </span>
        </div>
      </div>

      {!q.trim() && (
        <div className="tabs" style={{ justifyContent: "center" }}>
          <button type="button" className={`tab ${role === "guest" ? "on" : ""}`} onClick={() => setRole("guest")}>
            Guest
          </button>
          <button type="button" className={`tab ${role === "host" ? "on" : ""}`} onClick={() => setRole("host")}>
            Host
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="empty trips-empty">
          <h2>No articles found</h2>
          <p className="muted">Try searching for booking, cancellation, checkout, or listing setup.</p>
          <button type="button" className="btn btn-dark" onClick={() => setQ("")}>Clear search</button>
        </div>
      ) : (
        <div className="help-grid">
          {visible.map((g) => (
            <div className="help-card" key={g.id}>
              <span className="tag" style={{ alignSelf: "flex-start" }}>{g.tag}</span>
              <h3>{g.title}</h3>
              <p className="muted">{g.summary}</p>
              {g.href && g.cta && (
                <Link href={g.href} className="link" style={{ marginTop: "auto" }}>{g.cta}</Link>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="help-contact-band">
        <div>
          <b>Need to get in touch?</b>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Live 24/7 customer support chat and callback requests are coming soon in this demo.
          </p>
        </div>
        <span className="tag">Support — Coming soon</span>
      </div>
    </div>
  );
}
