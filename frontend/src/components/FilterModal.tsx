"use client";

import { useState } from "react";
import type { Filters, Meta } from "@/lib/types";
import { inr } from "@/lib/format";
import { AmenityIcon, CategoryIcon, ChevronIcon, Modal } from "./ui";

const SORTS = [
  ["recommended", "Recommended"], ["price_low", "Price: low to high"],
  ["price_high", "Price: high to low"], ["rating", "Top rated"], ["newest", "Newest"],
] as const;

const HISTOGRAM_BARS = [
  14, 20, 32, 46, 62, 78, 92, 100, 90, 74, 82, 66, 54, 48, 42, 34, 28, 22, 18, 14, 12, 9, 8, 6,
];

const POPULAR_AMENITIES = ["Air conditioning", "Wifi", "Washer", "Hot tub", "TV", "Pool"];

function RecommendedTileIcon({ name }: { name: string }) {
  if (name === "Kitchen") {
    return (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="8" y="6" width="3" height="12" rx="1.2" fill="#B0BEC5" />
        <rect x="8.8" y="18" width="1.4" height="12" rx="0.7" fill="#37474F" />
        <ellipse cx="17.5" cy="11" rx="3" ry="4.5" fill="#C68B59" />
        <rect x="16.7" y="15" width="1.6" height="15" rx="0.8" fill="#A47148" />
        <path d="M25 7v11M23.5 9c0-2 3-2 3 0l-.5 9h-2l-.5-9z" stroke="#546E7A" strokeWidth="1.4" fill="#CFD8DC" />
        <rect x="24.2" y="18" width="1.6" height="12" rx="0.8" fill="#455A64" />
      </svg>
    );
  }
  if (name === "Washer") {
    return (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="7" y="5" width="22" height="26" rx="3" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="1.2" />
        <path d="M7 10.5h22" stroke="#CFD8DC" strokeWidth="1.2" />
        <rect x="10" y="7" width="4" height="1.8" rx="0.6" fill="#78909C" />
        <circle cx="24" cy="7.9" r="1.1" fill="#4CAF50" />
        <circle cx="18" cy="20.5" r="6.5" fill="#455A64" />
        <circle cx="18" cy="20.5" r="4.6" fill="#90CAF9" />
        <path d="M13.8 21c1.8-1.5 3.6-1 5.2 0 1.4.8 2.4.7 3.2-.2" stroke="#1E88E5" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "Free parking") {
    return (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <circle cx="18" cy="18" r="12" fill="#00A859" />
        <circle cx="18" cy="18" r="10.2" stroke="#fff" strokeWidth="1.2" opacity="0.55" />
        <path d="M14.5 24V12h4.4a3.6 3.6 0 0 1 0 7.2h-4.4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="6" y="15" width="24" height="14" rx="4" fill="#4FC3F7" />
      <path d="M9 21c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M13 18V8.5a2 2 0 0 1 4 0M21 18V8.5a2 2 0 0 1 4 0M13 12h8" stroke="#90A4AE" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const RECOMMENDED = [
  { amenity: "Kitchen", label: "Kitchen" },
  { amenity: "Washer", label: "Washing machine" },
  { amenity: "Free parking", label: "Free parking" },
  { amenity: "Pool", label: "Pool" },
];

export default function FilterModal({
  meta, filters, onApply, onClose,
}: { meta: Meta; filters: Filters; onApply: (f: Filters) => void; onClose: () => void }) {
  const [f, setF] = useState<Filters>(filters);
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const [openAcc, setOpenAcc] = useState<"cat" | "ptype" | "sort" | null>(null);

  const lo = Math.floor(meta.price_range.min / 500) * 500;
  const hi = Math.ceil(meta.price_range.max / 500) * 500;
  const minV = Math.max(lo, Math.min(f.minPrice ?? lo, hi - 500));
  const maxV = Math.min(hi, Math.max(f.maxPrice ?? hi, lo + 500));
  const span = Math.max(1, hi - lo);
  const leftPct = ((minV - lo) / span) * 100;
  const rightPct = ((maxV - lo) / span) * 100;

  const toggle = (key: "propertyTypes" | "amenities", v: string) =>
    setF((p) => ({ ...p, [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v] }));

  const clear = () => setF({
    ...f,
    category: "trending",
    minPrice: null,
    maxPrice: null,
    propertyTypes: [],
    amenities: [],
    bedrooms: 0,
    sort: "recommended",
  });

  const nonRoomTypes = meta.property_types.filter((t) => t !== "Hotel room");
  const placeMode: "any" | "room" | "entire" =
    f.propertyTypes.length === 0
      ? "any"
      : f.propertyTypes.length === 1 && f.propertyTypes[0] === "Hotel room"
        ? "room"
        : "entire";

  const visibleAmenities = showAllAmenities
    ? meta.amenities
    : meta.amenities.filter((a) => POPULAR_AMENITIES.includes(a.name));

  return (
    <Modal
      title="Filters"
      size="filter"
      closeRight
      onClose={onClose}
      footer={
        <>
          <button type="button" className="fm-clear" onClick={clear}>Clear all</button>
          <button type="button" className="btn btn-dark fm-apply" onClick={() => { onApply(f); onClose(); }}>
            Show places
          </button>
        </>
      }
    >
      <div className="fsec">
        <h3>Recommended for you</h3>
        <div className="rec-grid">
          {RECOMMENDED.map((item) => {
            const on = f.amenities.includes(item.amenity);
            return (
              <button
                type="button"
                key={item.amenity}
                className={`rec-card ${on ? "on" : ""}`}
                onClick={() => toggle("amenities", item.amenity)}
              >
                <RecommendedTileIcon name={item.amenity} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="fsec">
        <h3>Type of place</h3>
        <div className="seg-place" role="group" aria-label="Type of place">
          <button
            type="button"
            aria-pressed={placeMode === "any"}
            className={placeMode === "any" ? "on" : ""}
            onClick={() => setF({ ...f, propertyTypes: [] })}
          >
            Any type
          </button>
          <button
            type="button"
            aria-pressed={placeMode === "room"}
            className={placeMode === "room" ? "on" : ""}
            onClick={() => setF({ ...f, propertyTypes: ["Hotel room"] })}
          >
            Room
          </button>
          <button
            type="button"
            aria-pressed={placeMode === "entire"}
            className={placeMode === "entire" ? "on" : ""}
            onClick={() => setF({ ...f, propertyTypes: nonRoomTypes })}
          >
            Entire home
          </button>
        </div>
      </div>

      <div className="fsec">
        <h3>Price range</h3>
        <p className="muted" style={{ marginTop: -8, marginBottom: 14 }}>Nightly prices before fees and taxes</p>

        <div className="histogram" aria-hidden="true">
          {HISTOGRAM_BARS.map((h, idx) => {
            const pct = (idx / (HISTOGRAM_BARS.length - 1)) * 100;
            const inRange = pct >= leftPct && pct <= rightPct;
            return <span key={idx} className={inRange ? "on" : ""} style={{ height: `${h}%` }} />;
          })}
        </div>

        <div className="dual-range pink">
          <div className="dual-track" />
          <div className="dual-fill pink" style={{ left: `${leftPct}%`, width: `${Math.max(0, rightPct - leftPct)}%` }} />
          <input
            type="range"
            min={lo}
            max={hi}
            step={500}
            value={minV}
            aria-label="Minimum price"
            onChange={(e) => setF({ ...f, minPrice: Math.min(Number(e.target.value), maxV - 500) })}
          />
          <input
            type="range"
            min={lo}
            max={hi}
            step={500}
            value={maxV}
            aria-label="Maximum price"
            onChange={(e) => setF({ ...f, maxPrice: Math.max(Number(e.target.value), minV + 500) })}
          />
        </div>

        <div className="price-inputs">
          <div className="price-box">
            <span>Minimum</span>
            <strong>{inr(minV)}</strong>
          </div>
          <span className="muted" style={{ flex: 1 }} />
          <div className="price-box">
            <span>Maximum</span>
            <strong>{inr(maxV)}{maxV >= hi ? "+" : ""}</strong>
          </div>
        </div>
      </div>

      <div className="fsec">
        <h3>Rooms and beds</h3>
        <div className="stepper">
          <span style={{ fontSize: 16 }}>Bedrooms</span>
          <div className="ctl">
            <button
              type="button"
              aria-label="Fewer bedrooms"
              disabled={f.bedrooms <= 0}
              onClick={() => setF({ ...f, bedrooms: Math.max(0, f.bedrooms - 1) })}
            >
              −
            </button>
            <span className="num" style={{ minWidth: 36 }}>{f.bedrooms === 0 ? "Any" : f.bedrooms === 5 ? "5+" : f.bedrooms}</span>
            <button
              type="button"
              aria-label="More bedrooms"
              disabled={f.bedrooms >= 5}
              onClick={() => setF({ ...f, bedrooms: Math.min(5, f.bedrooms + 1) })}
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="fsec">
        <h3>Amenities</h3>
        <div className="chips">
          {visibleAmenities.map((a) => {
            const on = f.amenities.includes(a.name);
            return (
              <button
                type="button"
                key={a.id}
                className={`chip chip-ic ${on ? "on" : ""}`}
                onClick={() => toggle("amenities", a.name)}
              >
                <AmenityIcon name={a.name} size={18} />
                <span>{a.name === "Washer" ? "Washing machine" : a.name}</span>
              </button>
            );
          })}
        </div>
        {meta.amenities.length > 6 && (
          <button
            type="button"
            className="show-more-link"
            style={{ fontSize: 14, marginTop: 14 }}
            onClick={() => setShowAllAmenities((v) => !v)}
          >
            <span>{showAllAmenities ? "Show less" : "Show more"}</span>
            <ChevronIcon dir={showAllAmenities ? "up" : "down"} size={12} />
          </button>
        )}
      </div>

      <div className="fsec acc-sec">
        <button
          type="button"
          className="acc-row"
          onClick={() => setOpenAcc((cur) => (cur === "cat" ? null : "cat"))}
          aria-expanded={openAcc === "cat"}
        >
          <span>Category</span>
          <ChevronIcon dir={openAcc === "cat" ? "up" : "down"} size={14} />
        </button>
        {openAcc === "cat" && (
          <div className="chips" style={{ marginTop: 14 }}>
            {meta.categories.map((c) => (
              <button
                type="button"
                key={c.id}
                className={`chip chip-ic ${f.category === c.id ? "on" : ""}`}
                onClick={() => setF({ ...f, category: c.id })}
              >
                <CategoryIcon id={c.id} size={16} />
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="fsec acc-sec">
        <button
          type="button"
          className="acc-row"
          onClick={() => setOpenAcc((cur) => (cur === "ptype" ? null : "ptype"))}
          aria-expanded={openAcc === "ptype"}
        >
          <span>Property type</span>
          <ChevronIcon dir={openAcc === "ptype" ? "up" : "down"} size={14} />
        </button>
        {openAcc === "ptype" && (
          <div className="chips" style={{ marginTop: 14 }}>
            {meta.property_types.map((t) => (
              <button
                type="button"
                key={t}
                className={`chip ${f.propertyTypes.includes(t) ? "on" : ""}`}
                onClick={() => toggle("propertyTypes", t)}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="fsec acc-sec">
        <button
          type="button"
          className="acc-row"
          onClick={() => setOpenAcc((cur) => (cur === "sort" ? null : "sort"))}
          aria-expanded={openAcc === "sort"}
        >
          <span>Sort by</span>
          <ChevronIcon dir={openAcc === "sort" ? "up" : "down"} size={14} />
        </button>
        {openAcc === "sort" && (
          <div className="chips" style={{ marginTop: 14 }}>
            {SORTS.map(([v, label]) => (
              <button type="button" key={v} className={`chip ${f.sort === v ? "on" : ""}`} onClick={() => setF({ ...f, sort: v })}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

export function activeFilterCount(f: Filters, meta: Meta | null) {
  const isEntireHome = !!meta && f.propertyTypes.length === meta.property_types.length - 1 && !f.propertyTypes.includes("Hotel room");
  const typeCount = isEntireHome ? 1 : f.propertyTypes.length;
  return (
    (f.minPrice != null && meta && f.minPrice > meta.price_range.min ? 1 : 0) +
    (f.maxPrice != null ? 1 : 0) + typeCount + f.amenities.length +
    (f.bedrooms ? 1 : 0) + (f.sort !== "recommended" ? 1 : 0)
  );
}
