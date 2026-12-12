"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/AppContext";
import { fmtRange, fmtShort } from "@/lib/format";
import { Avatar, Logo, MenuIcon, Modal, NavTabIcon, SearchIcon, UserCircleIcon } from "./ui";

type MenuGlyph =
  | "wishlists"
  | "trips"
  | "messages"
  | "profile"
  | "notifications"
  | "settings"
  | "language"
  | "help";

function MenuGlyphIcon({ id }: { id: MenuGlyph }) {
  if (id === "trips") return <Logo size={18} />;
  if (id === "wishlists") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20.5s-7.5-4.7-9.2-9.2C1.4 7.7 3.8 4.5 7 4.5c1.9 0 3.6 1 5 2.5 1.4-1.5 3.1-2.5 5-2.5 3.2 0 5.6 3.2 4.2 6.8-1.7 4.5-9.2 9.2-9.2 9.2z" />
      </svg>
    );
  }
  if (id === "messages") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9A2.5 2.5 0 0 1 17.5 17H9l-5 4v-4.5z" />
      </svg>
    );
  }
  if (id === "profile") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" />
        <circle cx="12" cy="9.5" r="3" />
        <path d="M6.8 18.8a6 6 0 0 1 10.4 0" />
      </svg>
    );
  }
  if (id === "notifications") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 10a6 6 0 1 0-12 0c0 5-2 7-2 7h16s-2-2-2-7z" />
        <path d="M10.3 20a1.9 1.9 0 0 0 3.4 0" />
      </svg>
    );
  }
  if (id === "settings") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    );
  }
  if (id === "language") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M2.5 12h19M12 2.5a14 14 0 0 1 0 19M12 2.5a14 14 0 0 0 0 19" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.6-2.5 2.1-2.5 3.6" />
      <circle cx="12" cy="17" r="0.6" fill="currentColor" />
    </svg>
  );
}

function HostMiniArt() {
  return (
    <svg width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
      <ellipse cx="21" cy="43" rx="11" ry="2.2" fill="#e8e8e8" />
      <path d="M16 30l-1 11.5h3.5l2.5-7 2.5 7H27L26 30z" fill="#4b4744" />
      <path d="M14.5 17.5c0-2 2-3.5 6.5-3.5s6.5 1.5 6.5 3.5l-1 12.5h-11z" fill="#e0523c" />
      <path d="M15.5 17.5l-4.8-3.2c-.8-.6-.4-1.8.6-2.2l4.2 2.4z" fill="#e0523c" />
      <circle cx="10.2" cy="12.6" r="1.7" fill="#d99b76" />
      <path d="M27.5 17.5l3 6.5-2.2 1.2-2-5z" fill="#cc4330" />
      <circle cx="21" cy="9.5" r="4.2" fill="#d99b76" />
      <path d="M16.8 9.2c0-2.6 2-4.6 4.4-4.6 2.2 0 4 1.6 4.1 4.2-.8-.8-2-1.2-4-1.2s-3.3.5-4.5 1.6z" fill="#2c2420" />
    </svg>
  );
}

export default function Header() {
  const {
    user, users, switchUser, homeTab, setHomeTab,
    hostSection, setHostSection,
    searchActive, searchSummary, triggerSearch, resetHome,
  } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [localeOpen, setLocaleOpen] = useState(false);
  const [localeTab, setLocaleTab] = useState<"lang" | "curr">("lang");
  const [helpOpen, setHelpOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const home = pathname === "/";
  const isHostRoot = pathname === "/host";
  const isHostWizard = pathname.startsWith("/host/listings/");
  const isAccountSettings = pathname.startsWith("/account-settings");
  const isCheckout = pathname.startsWith("/checkout");

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (!home) { setScrolled(false); return; }
    const onScroll = () => setScrolled(window.scrollY > 105);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [home]);

  const showCompactSearch = !isCheckout && !isHostRoot && !isHostWizard && !isAccountSettings && (!home || scrolled || searchActive);
  const hideBottomNav = pathname.startsWith("/listings/") || isCheckout || isHostWizard || isAccountSettings;

  const whereText = searchSummary.location || (searchActive ? "Homes nearby" : "Anywhere");
  const whenText = searchSummary.checkIn && searchSummary.checkOut
    ? fmtRange(searchSummary.checkIn, searchSummary.checkOut)
    : searchSummary.checkIn
      ? fmtShort(searchSummary.checkIn)
      : "Any week";
  const whoText = searchSummary.guests
    ? `${searchSummary.guests} guest${searchSummary.guests > 1 ? "s" : ""}`
    : "Add guests";

  const handleMiniSearchClick = () => {
    if (home) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      triggerSearch();
    } else {
      router.push("/");
      triggerSearch();
    }
  };

  return (
    <>
      <header className={`header ${home && !showCompactSearch ? "header-home" : "header-compact"} ${isAccountSettings ? "header-acct" : ""}`}>
        <div className="container header-inner">
          <Link
            href="/"
            className={`logo ${isAccountSettings ? "logo-mono" : ""}`}
            aria-label="Airbnb home"
            onClick={resetHome}
          >
            <Logo size={32} />
            {!isAccountSettings && <span className="logo-word">airbnb</span>}
          </Link>

          {isHostWizard || isAccountSettings ? (
            <div style={{ flex: 1 }} />
          ) : isHostRoot ? (
            <nav className="host-header-tabs hide-sm" aria-label="Hosting navigation">
              <button
                type="button"
                className={hostSection === "today" ? "active" : ""}
                onClick={() => setHostSection("today")}
              >
                Today
              </button>
              <button
                type="button"
                className={hostSection === "listings" ? "active" : ""}
                onClick={() => setHostSection("listings")}
              >
                Listings
              </button>
              <Link href="/host/listings/new">Create listing</Link>
              <Link href="/messages">Messages</Link>
            </nav>
          ) : isCheckout ? (
            <div style={{ flex: 1 }} />
          ) : !showCompactSearch ? (
            <nav className="header-center" aria-label="Primary navigation">
              <button
                type="button"
                className={`nav-tab ${homeTab === "all" ? "active" : ""}`}
                onClick={() => setHomeTab("all")}
              >
                <NavTabIcon id="all" />
                <span>All</span>
              </button>
              <button
                type="button"
                className={`nav-tab ${homeTab === "homes" ? "active" : ""}`}
                onClick={() => setHomeTab("homes")}
              >
                <NavTabIcon id="homes" />
                <span>Homes</span>
              </button>
              <Link href="/experiences" className="nav-tab">
                <NavTabIcon id="experiences" />
                <span>Experiences</span>
              </Link>
              <Link href="/services" className="nav-tab">
                <NavTabIcon id="services" />
                <span>Services</span>
              </Link>
            </nav>
          ) : (
            <button type="button" className="mini-search" onClick={handleMiniSearchClick} aria-label="Start a search">
              <span className="mini-ic hide-sm"><NavTabIcon id="homes" /></span>
              <span>{whereText}</span>
              <span className="sep hide-sm" />
              <span className="hide-sm">{whenText}</span>
              <span className="sep hide-sm" />
              <span className="hide-sm">{whoText}</span>
              <span className="go"><SearchIcon size={12} /></span>
            </button>
          )}

          {isAccountSettings ? (
            <div className="header-right">
              <Link href="/" className="acct-done-btn">Done</Link>
            </div>
          ) : isHostWizard ? (
            <div className="header-right">
              <button type="button" className="wizard-exit-btn" onClick={() => setHelpOpen(true)}>
                Questions?
              </button>
              <Link href="/host" className="wizard-exit-btn">Save &amp; exit</Link>
            </div>
          ) : (
            <div className="header-right">
              {isHostRoot ? (
                <Link href="/" className="btn-ghost host-cta">
                  Switch to travelling
                </Link>
              ) : (
                <Link href="/host" className="btn-ghost host-cta">
                  {user?.is_host ? "Switch to hosting" : "Become a host"}
                </Link>
              )}
              <button
                type="button"
                className="round-btn"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setOpen((o) => !o)}
                aria-label="Account"
              >
                {user ? <Avatar name={user.name} src={user.avatar_url} /> : <UserCircleIcon size={26} />}
              </button>
              <button
                type="button"
                className="round-btn"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="Menu"
              >
                <MenuIcon size={16} />
              </button>
            </div>
          )}
        </div>
      </header>

      {open && (
        <div className="menu-pop" role="menu" ref={menuRef}>
          <Link href="/wishlist" onClick={() => setOpen(false)}>
            <MenuGlyphIcon id="wishlists" />
            <span>Wishlists</span>
          </Link>
          <Link href="/trips" onClick={() => setOpen(false)}>
            <MenuGlyphIcon id="trips" />
            <span>Trips</span>
          </Link>
          <Link href="/messages" onClick={() => setOpen(false)}>
            <MenuGlyphIcon id="messages" />
            <span>Messages</span>
          </Link>
          <Link href="/profile" onClick={() => setOpen(false)}>
            <MenuGlyphIcon id="profile" />
            <span>Profile</span>
          </Link>

          <div className="sep" />

          <Link href="/notifications" onClick={() => setOpen(false)}>
            <MenuGlyphIcon id="notifications" />
            <span>Notifications</span>
          </Link>
          <Link href="/account-settings" onClick={() => setOpen(false)}>
            <MenuGlyphIcon id="settings" />
            <span>Account settings</span>
          </Link>
          <button
            type="button"
            className="item"
            onClick={() => { setOpen(false); setLocaleTab("lang"); setLocaleOpen(true); }}
          >
            <MenuGlyphIcon id="language" />
            <span>Languages &amp; currency</span>
          </button>
          <Link href="/help" onClick={() => setOpen(false)}>
            <MenuGlyphIcon id="help" />
            <span>Help Centre</span>
          </Link>

          <div className="sep" />

          <Link href="/host" className="menu-host-promo" onClick={() => setOpen(false)}>
            <div className="menu-host-copy">
              <b>Become a host</b>
              <span>It’s easy to start hosting and earn extra income.</span>
            </div>
            <HostMiniArt />
          </Link>

          <div className="sep" />

          <button
            type="button"
            className="item"
            onClick={() => {
              setOpen(false);
              setInfoModal({
                title: "Refer a host",
                body: "Host referrals and rewards are coming soon in a future update.",
              });
            }}
          >
            <span>Refer a host</span>
          </button>
          <button
            type="button"
            className="item"
            onClick={() => {
              setOpen(false);
              setInfoModal({
                title: "Find a co-host",
                body: "Co-host matching and management tools are coming soon in a future update.",
              });
            }}
          >
            <span>Find a co-host</span>
          </button>

          <div className="sep" />

          <button
            type="button"
            className="item"
            onClick={() => { setOpen(false); setAccountModalOpen(true); }}
          >
            <span>Log out</span>
          </button>

          {users.length > 0 && (
            <div className="menu-demo-foot">
              <button
                type="button"
                className="menu-demo-toggle"
                onClick={() => setSwitchOpen((s) => !s)}
              >
                <span>Demo: <b>{user?.name ?? "Guest"}</b></span>
                <span className="u">{switchOpen ? "Hide" : "Switch account"}</span>
              </button>
              {switchOpen && (
                <div className="menu-demo-list">
                  {users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className={`item ${u.id === user?.id ? "active-user" : ""}`}
                      onClick={() => { switchUser(u.id); setSwitchOpen(false); setOpen(false); }}
                    >
                      <Avatar name={u.name} src={u.avatar_url} />
                      <span style={{ flex: 1 }}>{u.name}</span>
                      <span className="tag">{u.is_host ? (u.superhost ? "Superhost" : "Host") : "Guest"}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {!hideBottomNav && (
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <Link href="/" className={pathname === "/" ? "active" : ""} onClick={resetHome}>
            <SearchIcon size={20} />
            <span>Explore</span>
          </Link>
          <Link href="/wishlist" className={pathname === "/wishlist" ? "active" : ""}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M12 21s-7.5-4.7-9.5-9.5C1 7.8 3.5 4.5 7 4.5c2 0 3.7 1 5 2.6 1.3-1.6 3-2.6 5-2.6 3.5 0 6 3.3 4.5 7C19.5 16.3 12 21 12 21z" />
            </svg>
            <span>Wishlists</span>
          </Link>
          <Link href="/trips" className={pathname.startsWith("/trips") ? "active" : ""}>
            <Logo size={20} />
            <span>Trips</span>
          </Link>
          <Link href="/host" className={pathname.startsWith("/host") ? "active" : ""}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9z" />
            </svg>
            <span>Hosting</span>
          </Link>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setOpen((o) => !o)}
            className={open ? "active" : ""}
          >
            {user ? <Avatar name={user.name} src={user.avatar_url} /> : <UserCircleIcon size={20} />}
            <span>Profile</span>
          </button>
        </nav>
      )}

      {localeOpen && (
        <Modal
          size="md"
          title="Languages and currency"
          onClose={() => setLocaleOpen(false)}
          footer={<button type="button" className="btn btn-dark" onClick={() => setLocaleOpen(false)}>Done</button>}
        >
          <div className="tabs" style={{ marginTop: 0 }}>
            <button
              type="button"
              className={`tab ${localeTab === "lang" ? "on" : ""}`}
              onClick={() => setLocaleTab("lang")}
            >
              Language and region
            </button>
            <button
              type="button"
              className={`tab ${localeTab === "curr" ? "on" : ""}`}
              onClick={() => setLocaleTab("curr")}
            >
              Currency
            </button>
          </div>
          {localeTab === "lang" ? (
            <div className="locale-grid">
              <div className="locale-tile on">
                <b>English</b>
                <span>India</span>
              </div>
              <div className="locale-tile">
                <b>हिन्दी</b>
                <span>भारत</span>
              </div>
              <div className="locale-tile">
                <b>English</b>
                <span>United Kingdom</span>
              </div>
              <div className="locale-tile">
                <b>English</b>
                <span>United States</span>
              </div>
            </div>
          ) : (
            <div className="locale-grid">
              <div className="locale-tile on">
                <b>Indian rupee</b>
                <span>INR – ₹</span>
              </div>
              <div className="locale-tile">
                <b>United States dollar</b>
                <span>USD – $</span>
              </div>
              <div className="locale-tile">
                <b>Euro</b>
                <span>EUR – €</span>
              </div>
              <div className="locale-tile">
                <b>Pound sterling</b>
                <span>GBP – £</span>
              </div>
            </div>
          )}
          <p className="muted" style={{ margin: "18px 0 0", fontSize: 13 }}>
            This demo is configured for Airbnb India (English IN · ₹ INR). Multi-currency switching is coming soon.
          </p>
        </Modal>
      )}

      {accountModalOpen && (
        <Modal
          size="sm"
          title="Switch demo account"
          onClose={() => setAccountModalOpen(false)}
          footer={<button type="button" className="btn btn-dark" onClick={() => setAccountModalOpen(false)}>Close</button>}
        >
          <p className="muted" style={{ marginTop: 0 }}>
            Choose a guest or host account to continue exploring or managing listings.
          </p>
          <div style={{ display: "grid", gap: 8 }}>
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                className={`item ${u.id === user?.id ? "active-user" : ""}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: u.id === user?.id ? "1.5px solid var(--ink)" : "1px solid var(--line)",
                  textAlign: "left",
                }}
                onClick={() => { switchUser(u.id); setAccountModalOpen(false); }}
              >
                <Avatar name={u.name} src={u.avatar_url} />
                <div style={{ flex: 1 }}>
                  <b style={{ display: "block", fontSize: 14 }}>{u.name}</b>
                  <span className="muted" style={{ fontSize: 12 }}>{u.email}</span>
                </div>
                <span className="tag">{u.is_host ? (u.superhost ? "Superhost" : "Host") : "Guest"}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {infoModal && (
        <Modal
          size="sm"
          title={infoModal.title}
          onClose={() => setInfoModal(null)}
          footer={<button type="button" className="btn btn-dark" onClick={() => setInfoModal(null)}>Got it</button>}
        >
          <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{infoModal.body}</p>
        </Modal>
      )}

      {helpOpen && (
        <Modal
          size="sm"
          title="Listing setup help"
          onClose={() => setHelpOpen(false)}
          footer={<button type="button" className="btn btn-dark" onClick={() => setHelpOpen(false)}>Got it</button>}
        >
          <div style={{ display: "grid", gap: 14 }}>
            <div>
              <b style={{ display: "block", marginBottom: 4 }}>Photos &amp; cover image</b>
              <p className="muted" style={{ margin: 0 }}>Upload JPG/PNG images up to 1.5 MB each or paste image URLs. You can set any photo as your cover image.</p>
            </div>
            <div>
              <b style={{ display: "block", marginBottom: 4 }}>Map pin &amp; privacy</b>
              <p className="muted" style={{ margin: 0 }}>Your approximate location appears on search maps; exact coordinates are only for confirmed guests.</p>
            </div>
            <div>
              <b style={{ display: "block", marginBottom: 4 }}>Pricing &amp; edits</b>
              <p className="muted" style={{ margin: 0 }}>You can update your nightly rate, description, and amenities anytime from your Host dashboard.</p>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
