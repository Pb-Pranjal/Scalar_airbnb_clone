"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/lib/AppContext";
import { Avatar, Modal } from "@/components/ui";

type SectionId =
  | "personal"
  | "security"
  | "privacy"
  | "notifications"
  | "taxes"
  | "payments"
  | "languages"
  | "permissions"
  | "work";

interface NavItem {
  id: SectionId;
  label: string;
  isNew?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: "personal", label: "Personal information" },
  { id: "security", label: "Login & security" },
  { id: "privacy", label: "Privacy" },
  { id: "notifications", label: "Notifications" },
  { id: "taxes", label: "Taxes" },
  { id: "payments", label: "Payments & payouts", isNew: true },
  { id: "languages", label: "Languages & translation", isNew: true },
  { id: "permissions", label: "Booking permissions", isNew: true },
  { id: "work", label: "Travel for work" },
];

function SectionIcon({ id }: { id: SectionId }) {
  const props = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  if (id === "personal") {
    return (
      <svg {...props}>
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 19.5a7 7 0 0 1 14 0" />
      </svg>
    );
  }
  if (id === "security") {
    return (
      <svg {...props}>
        <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
        <path d="M12 8v8" />
      </svg>
    );
  }
  if (id === "privacy") {
    return (
      <svg {...props}>
        <path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11m0-4.5V5a1.5 1.5 0 0 1 3 0v6m0-4.5V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7s-5.5-2.6-5.5-6v-2.5a1.5 1.5 0 0 1 2.5-1.1" />
      </svg>
    );
  }
  if (id === "notifications") {
    return (
      <svg {...props}>
        <path d="M18 10a6 6 0 1 0-12 0c0 5-2 7-2 7h16s-2-2-2-7z" />
        <path d="M10.3 20a1.9 1.9 0 0 0 3.4 0" />
      </svg>
    );
  }
  if (id === "taxes") {
    return (
      <svg {...props}>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </svg>
    );
  }
  if (id === "payments") {
    return (
      <svg {...props}>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.2" />
        <path d="M7 9.5v5M17 9.5v5" />
      </svg>
    );
  }
  if (id === "languages") {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
      </svg>
    );
  }
  if (id === "permissions") {
    return (
      <svg {...props}>
        <circle cx="8.5" cy="10" r="3" />
        <path d="M11.5 10H20v3M17 10v2.5M4 17h14l2-2" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <rect x="4" y="6" width="16" height="10" rx="2" />
      <path d="M8 16v3M16 16v3M9 6V4h6v2" />
    </svg>
  );
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  if (local.length <= 2) return `${local[0] ?? "*"}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export default function AccountSettingsPage() {
  const { ready, user, users, switchUser } = useApp();
  const [section, setSection] = useState<SectionId>("personal");
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  if (!ready || !user) {
    return (
      <div className="acct-split">
        <div className="acct-side"><div className="skel" style={{ height: 320 }} /></div>
        <div className="acct-main"><div className="skel" style={{ height: 420 }} /></div>
      </div>
    );
  }

  const openSoon = (title: string, body: string) => setNotice({ title, body });
  const activeMeta = NAV_ITEMS.find((n) => n.id === section)!;

  return (
    <div className="acct-split">
      <aside className="acct-side" aria-label="Account settings navigation">
        <h1>Account settings</h1>
        <nav className="acct-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`acct-nav-item ${section === item.id ? "active" : ""}`}
              onClick={() => setSection(item.id)}
            >
              <SectionIcon id={item.id} />
              <span>{item.label}</span>
              {item.isNew && <span className="acct-new-pill">New</span>}
            </button>
          ))}
        </nav>
      </aside>

      <main className="acct-main">
        <div className="acct-content">
          <h2>{activeMeta.label}</h2>

          {section === "personal" && (
            <div className="acct-rows">
              <div className="acct-row">
                <div>
                  <b>Legal name</b>
                  <p>{user.name}</p>
                </div>
                <button
                  type="button"
                  className="acct-action"
                  onClick={() => openSoon("Legal name", "Editing personal info isn’t active in this demo yet. You can switch demo accounts under Login & security.")}
                >
                  Edit
                </button>
              </div>

              <div className="acct-row">
                <div>
                  <b>Preferred first name</b>
                  <p>Not provided</p>
                </div>
                <button
                  type="button"
                  className="acct-action"
                  onClick={() => openSoon("Preferred first name", "Adding a preferred first name is coming soon.")}
                >
                  Add
                </button>
              </div>

              <div className="acct-row">
                <div>
                  <b>Email address</b>
                  <p>{maskEmail(user.email)}</p>
                </div>
                <button
                  type="button"
                  className="acct-action"
                  onClick={() => openSoon("Email address", `Signed in with ${user.email}. Email editing is coming soon.`)}
                >
                  Edit
                </button>
              </div>

              <div className="acct-row">
                <div>
                  <b>Phone numbers</b>
                  <p>
                    Add a number so confirmed guests and Airbnb can get in touch. You can add other numbers and choose how they’re used.
                  </p>
                </div>
                <button
                  type="button"
                  className="acct-action"
                  onClick={() => openSoon("Phone numbers", "Phone number verification is coming soon in this demo.")}
                >
                  Add
                </button>
              </div>

              <div className="acct-row">
                <div>
                  <b>Identity verification</b>
                  <p>Not started</p>
                </div>
                <button
                  type="button"
                  className="acct-action"
                  onClick={() => openSoon(
                    "Identity verification — Coming soon",
                    `Government ID and selfie verification for ${user.name} will be available here in a future update. Demo bookings currently work without verification.`,
                  )}
                >
                  Start
                </button>
              </div>

              <div className="acct-row">
                <div>
                  <b>Residential address</b>
                  <p>Provided</p>
                </div>
                <button
                  type="button"
                  className="acct-action"
                  onClick={() => openSoon("Residential address", "Address updates are coming soon in this demo.")}
                >
                  Edit
                </button>
              </div>
            </div>
          )}

          {section === "security" && (
            <div className="acct-rows">
              <div className="acct-row acct-row-col">
                <div>
                  <b>Demo account switcher</b>
                  <p>Switch between seeded guest and host accounts in this demo environment.</p>
                </div>
                <div style={{ display: "grid", gap: 8, width: "100%", marginTop: 12 }}>
                  {users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className="account-switch-btn"
                      data-on={u.id === user.id ? "1" : "0"}
                      onClick={() => switchUser(u.id)}
                    >
                      <Avatar name={u.name} src={u.avatar_url} />
                      <div style={{ flex: 1, textAlign: "left" }}>
                        <b style={{ display: "block", fontSize: 14 }}>{u.name}</b>
                        <span className="muted" style={{ fontSize: 12 }}>{u.email}</span>
                      </div>
                      <span className="tag">{u.is_host ? (u.superhost ? "Superhost" : "Host") : "Guest"}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="acct-row">
                <div>
                  <b>Password &amp; two-factor security</b>
                  <p>Managed automatically in demo mode · Coming soon</p>
                </div>
                <button type="button" className="acct-action" onClick={() => openSoon("Security", "Password and 2FA settings are coming soon.")}>
                  Update
                </button>
              </div>
            </div>
          )}

          {section === "privacy" && (
            <div className="acct-rows">
              <div className="acct-row">
                <div><b>Profile &amp; visibility</b><p>Control what other Airbnb users see on your profile</p></div>
                <Link href="/profile" className="acct-action">View</Link>
              </div>
              <div className="acct-row">
                <div><b>Data sharing &amp; read receipts</b><p>Privacy preferences are coming soon</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("Privacy", "Detailed privacy toggles are coming soon.")}>Edit</button>
              </div>
            </div>
          )}

          {section === "notifications" && (
            <div className="acct-rows">
              <div className="acct-row">
                <div><b>Offers and updates</b><p>Travel inspiration and promos · Coming soon</p></div>
                <Link href="/notifications" className="acct-action">Open</Link>
              </div>
              <div className="acct-row">
                <div><b>Account &amp; trip notifications</b><p>Reservation confirmations and host messages</p></div>
                <Link href="/notifications" className="acct-action">Open</Link>
              </div>
            </div>
          )}

          {section === "taxes" && (
            <div className="acct-rows">
              <div className="acct-row">
                <div><b>Taxpayer information</b><p>Tax ID &amp; PAN details for hosting payouts — Coming soon</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("Taxes", "Taxpayer info management is coming soon.")}>Add</button>
              </div>
              <div className="acct-row">
                <div><b>GST invoices</b><p>Download tax documents — Coming soon</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("GST invoices", "Tax document downloads are coming soon.")}>View</button>
              </div>
            </div>
          )}

          {section === "payments" && (
            <div className="acct-rows">
              <div className="acct-row">
                <div><b>Payment methods</b><p>Simulated card checkout is active for demo bookings</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("Payments — Coming soon", "Real payment methods are mocked in this demo. Any card number works during checkout.")}>Manage</button>
              </div>
              <div className="acct-row">
                <div><b>Payout methods</b><p>Receive host payouts — Coming soon</p></div>
                <Link href="/host" className="acct-action">Host dashboard</Link>
              </div>
            </div>
          )}

          {section === "languages" && (
            <div className="acct-rows">
              <div className="acct-row">
                <div><b>Preferred language</b><p>English (India)</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("Languages & translation", "English (India) is active. Multi-language support is coming soon.")}>Edit</button>
              </div>
              <div className="acct-row">
                <div><b>Preferred currency</b><p>Indian rupee (INR – ₹)</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("Currency", "Prices in this Airbnb India demo display in Indian Rupee (₹ INR).")}>Edit</button>
              </div>
              <div className="acct-row">
                <div><b>Automatic translation</b><p>Translate descriptions and reviews automatically — Coming soon</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("Translation", "Automatic review translation is coming soon.")}>Edit</button>
              </div>
            </div>
          )}

          {section === "permissions" && (
            <div className="acct-rows">
              <div className="acct-row">
                <div><b>Booking permissions</b><p>Manage who can book or co-manage stays — Coming soon</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("Booking permissions", "Co-traveller & team booking permissions are coming soon.")}>Set up</button>
              </div>
            </div>
          )}

          {section === "work" && (
            <div className="acct-rows">
              <div className="acct-row">
                <div><b>Add your work email</b><p>Access Airbnb for Work benefits on business trips — Coming soon</p></div>
                <button type="button" className="acct-action" onClick={() => openSoon("Travel for work", "Work travel profiles and expensing are coming soon.")}>Add</button>
              </div>
            </div>
          )}
        </div>
      </main>

      {notice && (
        <Modal
          size="sm"
          title={notice.title}
          onClose={() => setNotice(null)}
          footer={<button type="button" className="btn btn-dark" onClick={() => setNotice(null)}>Got it</button>}
        >
          <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{notice.body}</p>
        </Modal>
      )}
    </div>
  );
}
