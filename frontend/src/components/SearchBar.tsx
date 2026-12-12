"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DateRangePicker from "./DateRangePicker";
import { CloseIcon, NavTabIcon, SearchIcon, useOutside } from "./ui";
import { fmtRange, fmtShort } from "@/lib/format";
import { useApp } from "@/lib/AppContext";

export interface SearchValue { location: string; checkIn: string; checkOut: string; guests: number }

const DESTINATIONS = [
  { label: "Goa", sub: "Beaches and coastal villas", bg: "#EBF5FF", icon: "🏖️" },
  { label: "Jaipur", sub: "Palaces and heritage havelis", bg: "#FFF2EB", icon: "🏰" },
  { label: "Manali", sub: "Mountain cabins and pine views", bg: "#EEF7F2", icon: "🏔️" },
  { label: "Kerala", sub: "Backwaters and misty tea hills", bg: "#ECF8F6", icon: "🛶" },
  { label: "Mumbai", sub: "City lofts and sea views", bg: "#F4F1FF", icon: "🌆" },
  { label: "Uttarakhand", sub: "Rivers, hills and quiet retreats", bg: "#EFF6EC", icon: "🌲" },
  { label: "Italy", sub: "Vineyards, lakes and countryside", bg: "#FDF0F3", icon: "🍷" },
];

type Panel = "where" | "when" | "who" | null;

export default function SearchBar({ value, onSearch }: { value: SearchValue; onSearch: (v: SearchValue) => void }) {
  const { homeTab, setHomeTab, searchTrigger } = useApp();
  const [draft, setDraft] = useState<SearchValue>(value);
  const [panel, setPanel] = useState<Panel>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileStep, setMobileStep] = useState<"where" | "when" | "who">("where");
  const ref = useOutside<HTMLDivElement>(() => setPanel(null), panel !== null);

  useEffect(() => {
    setDraft(value);
  }, [value.location, value.checkIn, value.checkOut, value.guests]);

  useEffect(() => {
    if (searchTrigger > 0) {
      setPanel("where");
    }
  }, [searchTrigger]);

  const submit = () => {
    setPanel(null);
    setMobileOpen(false);
    onSearch(draft);
  };

  const clearDates = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraft({ ...draft, checkIn: "", checkOut: "" });
  };

  const whenLabel = draft.checkIn && draft.checkOut
    ? fmtRange(draft.checkIn, draft.checkOut)
    : draft.checkIn
      ? fmtShort(draft.checkIn)
      : "Add dates";

  const mobileSummary = [
    draft.location || "Anywhere",
    whenLabel === "Add dates" ? "Any week" : whenLabel,
    draft.guests ? `${draft.guests} guest${draft.guests > 1 ? "s" : ""}` : "Add guests",
  ].join(" · ");

  return (
    <div className="search-wrap">
      {/* Desktop / Tablet 3-Segment Search Bar matching Airbnb India */}
      <div className={`search ${panel ? "active" : ""}`} ref={ref}>
        <div
          className={`seg seg-where ${panel === "where" ? "on" : ""}`}
          onClick={() => setPanel("where")}
        >
          <span className="lbl">Where</span>
          <input
            value={draft.location}
            placeholder="Search destinations"
            onFocus={() => setPanel("where")}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            onChange={(e) => setDraft({ ...draft, location: e.target.value })}
            aria-label="Where"
          />
          {draft.location && panel === "where" && (
            <button
              type="button"
              className="clear-x"
              aria-label="Clear location"
              onClick={(e) => { e.stopPropagation(); setDraft({ ...draft, location: "" }); }}
            >
              <CloseIcon size={10} />
            </button>
          )}
        </div>

        <span className="seg-sep" />

        <button
          type="button"
          className={`seg seg-when ${panel === "when" ? "on" : ""}`}
          onClick={() => setPanel("when")}
        >
          <span className="lbl">When</span>
          <span className={`val ${draft.checkIn ? "set" : ""}`}>{whenLabel}</span>
          {draft.checkIn && panel === "when" && (
            <span
              role="button"
              tabIndex={0}
              className="clear-x"
              aria-label="Clear dates"
              onClick={clearDates}
              onKeyDown={(e) => e.key === "Enter" && clearDates(e as unknown as React.MouseEvent)}
            >
              <CloseIcon size={10} />
            </span>
          )}
        </button>

        <span className="seg-sep" />

        <button
          type="button"
          className={`seg seg-who last ${panel === "who" ? "on" : ""}`}
          onClick={() => setPanel("who")}
        >
          <span className="lbl">Who</span>
          <span className={`val ${draft.guests ? "set" : ""}`}>
            {draft.guests ? `${draft.guests} guest${draft.guests > 1 ? "s" : ""}` : "Add guests"}
          </span>
          {draft.guests > 0 && panel === "who" && (
            <span
              role="button"
              tabIndex={0}
              className="clear-x clear-who"
              aria-label="Clear guests"
              onClick={(e) => { e.stopPropagation(); setDraft({ ...draft, guests: 0 }); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setDraft({ ...draft, guests: 0 }); } }}
            >
              <CloseIcon size={10} />
            </span>
          )}
        </button>

        <button type="button" className={`search-go ${panel ? "expanded" : ""}`} onClick={submit} aria-label="Search">
          <SearchIcon size={16} />
          {panel && <span>Search</span>}
        </button>

        {panel === "where" && (
          <div className="pop where">
            <div className="pop-heading">Suggested destinations</div>
            {DESTINATIONS.filter((d) => d.label.toLowerCase().includes(draft.location.toLowerCase())).map((d) => (
              <button
                type="button"
                key={d.label}
                className="dest"
                onClick={() => { setDraft({ ...draft, location: d.label }); setPanel("when"); }}
              >
                <span className="ic" style={{ background: d.bg }}>{d.icon}</span>
                <span>
                  <b style={{ fontWeight: 600 }}>{d.label}</b>
                  <br />
                  <span className="muted" style={{ fontSize: 13 }}>{d.sub}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {panel === "when" && (
          <div className="pop dates">
            <DateRangePicker
              checkIn={draft.checkIn}
              checkOut={draft.checkOut}
              onChange={(a, b) => {
                setDraft({ ...draft, checkIn: a, checkOut: b });
                if (a && b) setPanel("who");
              }}
            />
          </div>
        )}

        {panel === "who" && (
          <div className="pop who">
            <div className="stepper">
              <div>
                <b style={{ fontWeight: 600, fontSize: 16 }}>Guests</b>
                <br />
                <span className="muted" style={{ fontSize: 13 }}>Ages 2 and up</span>
              </div>
              <div className="ctl">
                <button
                  type="button"
                  aria-label="Fewer guests"
                  disabled={draft.guests <= 0}
                  onClick={() => setDraft({ ...draft, guests: Math.max(0, draft.guests - 1) })}
                >
                  −
                </button>
                <span className="num">{draft.guests}</span>
                <button
                  type="button"
                  aria-label="More guests"
                  disabled={draft.guests >= 16}
                  onClick={() => setDraft({ ...draft, guests: draft.guests + 1 })}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Compact Search Pill + Scrollable Nav Tabs */}
      <div className="mobile-search-shell">
        <button
          type="button"
          className="mobile-search-pill"
          onClick={() => { setMobileStep("where"); setMobileOpen(true); }}
          aria-label="Start your search"
        >
          <SearchIcon size={16} />
          <div className="mobile-search-text">
            <span className="mobile-search-title">
              {draft.location || draft.checkIn || draft.guests ? "Search stays" : "Start your search"}
            </span>
            <span className="mobile-search-sub">{mobileSummary}</span>
          </div>
        </button>

        <div className="mobile-nav-pills" role="tablist" aria-label="Explore sections">
          <button
            type="button"
            className={`mobile-nav-pill ${homeTab === "all" ? "active" : ""}`}
            onClick={() => setHomeTab("all")}
          >
            <NavTabIcon id="all" />
            <span>All</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-pill ${homeTab === "homes" ? "active" : ""}`}
            onClick={() => setHomeTab("homes")}
          >
            <NavTabIcon id="homes" />
            <span>Homes</span>
          </button>
          <Link href="/experiences" className="mobile-nav-pill">
            <NavTabIcon id="experiences" />
            <span>Experiences</span>
          </Link>
          <Link href="/services" className="mobile-nav-pill">
            <NavTabIcon id="services" />
            <span>Services</span>
          </Link>
        </div>
      </div>

      {/* Mobile Full-screen Search Sheet */}
      {mobileOpen && (
        <div className="mobile-search-sheet" role="dialog" aria-modal="true" aria-label="Search stays">
          <div className="mobile-sheet-head">
            <button type="button" className="icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close search">
              <CloseIcon size={14} />
            </button>
            <span style={{ fontWeight: 600, fontSize: 16 }}>Stays</span>
            <span style={{ width: 32 }} />
          </div>

          <div className="mobile-sheet-body">
            <div className="mobile-acc">
              <button type="button" className="mobile-acc-head" onClick={() => setMobileStep("where")}>
                <span>Where</span>
                <b>{draft.location || "I'm flexible"}</b>
              </button>
              {mobileStep === "where" && (
                <div className="mobile-acc-body">
                  <input
                    className="input"
                    value={draft.location}
                    placeholder="Search destinations"
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    aria-label="Where"
                  />
                  <div style={{ marginTop: 12 }}>
                    {DESTINATIONS.filter((d) => d.label.toLowerCase().includes(draft.location.toLowerCase())).map((d) => (
                      <button
                        type="button"
                        key={d.label}
                        className="dest"
                        onClick={() => { setDraft({ ...draft, location: d.label }); setMobileStep("when"); }}
                      >
                        <span className="ic" style={{ background: d.bg }}>{d.icon}</span>
                        <span><b style={{ fontWeight: 600 }}>{d.label}</b><br /><span className="muted" style={{ fontSize: 13 }}>{d.sub}</span></span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mobile-acc">
              <button type="button" className="mobile-acc-head" onClick={() => setMobileStep("when")}>
                <span>When</span>
                <b>{whenLabel}</b>
              </button>
              {mobileStep === "when" && (
                <div className="mobile-acc-body">
                  <DateRangePicker
                    months={1}
                    checkIn={draft.checkIn}
                    checkOut={draft.checkOut}
                    onChange={(a, b) => setDraft({ ...draft, checkIn: a, checkOut: b })}
                  />
                </div>
              )}
            </div>

            <div className="mobile-acc">
              <button type="button" className="mobile-acc-head" onClick={() => setMobileStep("who")}>
                <span>Who</span>
                <b>{draft.guests ? `${draft.guests} guest${draft.guests > 1 ? "s" : ""}` : "Add guests"}</b>
              </button>
              {mobileStep === "who" && (
                <div className="mobile-acc-body">
                  <div className="stepper">
                    <div><b style={{ fontWeight: 600 }}>Guests</b><br /><span className="muted" style={{ fontSize: 13 }}>Ages 2 and up</span></div>
                    <div className="ctl">
                      <button type="button" aria-label="Fewer guests" disabled={draft.guests <= 0}
                        onClick={() => setDraft({ ...draft, guests: Math.max(0, draft.guests - 1) })}>−</button>
                      <span className="num">{draft.guests}</span>
                      <button type="button" aria-label="More guests" disabled={draft.guests >= 16}
                        onClick={() => setDraft({ ...draft, guests: draft.guests + 1 })}>+</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mobile-sheet-foot">
            <button
              type="button"
              className="link"
              onClick={() => setDraft({ location: "", checkIn: "", checkOut: "", guests: 0 })}
            >
              Clear all
            </button>
            <button type="button" className="btn btn-primary" onClick={submit}>
              <SearchIcon size={15} />
              <span>Search</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
