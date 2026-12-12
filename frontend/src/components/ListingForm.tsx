"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useApp } from "@/lib/AppContext";
import { inr } from "@/lib/format";
import type { ListingInput } from "@/lib/types";
import { AmenityIcon, CategoryIcon, SearchIcon } from "./ui";

export const EMPTY_LISTING: ListingInput = {
  title: "", description: "", property_type: "House", category: "trending",
  city: "", state: "", country: "India", lat: null, lng: null,
  price_per_night: 5000, cleaning_fee: 500, max_guests: 4, bedrooms: 1, beds: 2, bathrooms: 1,
  photos: [], amenities: ["Wifi", "Kitchen"],
};

const MAX_UPLOAD = 1_500_000;

const CITY_COORDS: Record<string, { lat: number; lng: number; state: string }> = {
  goa: { lat: 15.55, lng: 73.75, state: "Goa" },
  anjuna: { lat: 15.5736, lng: 73.7413, state: "Goa" },
  jaipur: { lat: 26.9124, lng: 75.7873, state: "Rajasthan" },
  udaipur: { lat: 24.5854, lng: 73.7125, state: "Rajasthan" },
  manali: { lat: 32.2396, lng: 77.1887, state: "Himachal Pradesh" },
  shimla: { lat: 31.1048, lng: 77.1734, state: "Himachal Pradesh" },
  mumbai: { lat: 19.0596, lng: 72.8295, state: "Maharashtra" },
  delhi: { lat: 28.6139, lng: 77.2090, state: "Delhi" },
  "new delhi": { lat: 28.6139, lng: 77.2090, state: "Delhi" },
  kerala: { lat: 10.0889, lng: 77.0595, state: "Kerala" },
  munnar: { lat: 10.0889, lng: 77.0595, state: "Kerala" },
  rishikesh: { lat: 30.0869, lng: 78.2676, state: "Uttarakhand" },
  coorg: { lat: 12.3375, lng: 75.8069, state: "Karnataka" },
  chandigarh: { lat: 30.7333, lng: 76.7794, state: "Chandigarh" },
};

const CATEGORY_DESC: Record<string, string> = {
  trending: "A popular, welcoming home suited for all kinds of stays.",
  "amazing-views": "Scenic panoramas of mountains, valleys, or coastlines.",
  beachfront: "Direct or quick walking access right onto the beach.",
  cabins: "Cosy wood or mountain hideaways built for quiet escapes.",
  countryside: "Peaceful rural retreats surrounded by nature and open fields.",
  design: "Thoughtfully curated architecture and interior craftsmanship.",
  "amazing-pools": "Featuring a standout private or infinity swimming pool.",
  lakefront: "Positioned directly alongside calm lake or backwater views.",
  treehouses: "Elevated stays nestled among forest canopies and trees.",
  "tiny-homes": "Compact, clever footprints designed for big comfort.",
  farms: "Working farms or orchards with fresh air and outdoor space.",
  mansions: "Expansive, grand estates ideal for larger group gatherings.",
};

type StepKey =
  | "setup"
  | "step1-intro"
  | "place-type"
  | "place-category"
  | "address"
  | "map-pin"
  | "basics"
  | "step2-intro"
  | "amenities"
  | "photos"
  | "title"
  | "step3-intro"
  | "price";

const FLOW: { key: StepKey; label: string; phase: 1 | 2 | 3; editable: boolean }[] = [
  { key: "setup", label: "Start", phase: 1, editable: false },
  { key: "step1-intro", label: "Step 1", phase: 1, editable: false },
  { key: "place-type", label: "Place", phase: 1, editable: true },
  { key: "place-category", label: "Category", phase: 1, editable: true },
  { key: "address", label: "Address", phase: 1, editable: true },
  { key: "map-pin", label: "Map pin", phase: 1, editable: true },
  { key: "basics", label: "Basics", phase: 1, editable: true },
  { key: "step2-intro", label: "Step 2", phase: 2, editable: false },
  { key: "amenities", label: "Amenities", phase: 2, editable: true },
  { key: "photos", label: "Photos", phase: 2, editable: true },
  { key: "title", label: "Title", phase: 2, editable: true },
  { key: "step3-intro", label: "Step 3", phase: 3, editable: false },
  { key: "price", label: "Price", phase: 3, editable: true },
];

function PropertyIcon({ type }: { type: string }) {
  const p = { width: 28, height: 28, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  switch (type) {
    case "Apartment":
      return <svg {...p}><rect x="5" y="3" width="14" height="18" rx="1.5" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-5h4v5" /></svg>;
    case "Villa":
      return <svg {...p}><path d="M3 11l9-6 9 6" /><path d="M5 10v10h14V10" /><path d="M9 20v-5h6v5" /><path d="M2 20h20" /></svg>;
    case "Cabin":
      return <svg {...p}><path d="M3 12l9-7 9 7" /><path d="M5 10.5V20h14v-9.5M5 14h14M10 20v-4h4v4" /></svg>;
    case "Cottage":
      return <svg {...p}><path d="M4 12l8-7 8 7v8H4v-8z" /><path d="M10 20v-5h4v5" /><circle cx="12" cy="9.5" r="1" /></svg>;
    case "Treehouse":
      return <svg {...p}><path d="M12 3l-5 6h2.5L6 14h12l-3.5-5H17L12 3z" /><path d="M12 14v7M9 21h6" /></svg>;
    case "Farm stay":
      return <svg {...p}><path d="M4 20V10l8-5 8 5v10H4z" /><path d="M9 20v-6h6v6" /><path d="M9 14l6 6M15 14l-6 6" /></svg>;
    case "Houseboat":
      return <svg {...p}><path d="M3 16c2-1 4-1 6 0s4 1 6 0 4-1 6 0" /><path d="M5 13l2-6h10l2 6" /><path d="M9 7V4h6v3" /></svg>;
    case "Tiny home":
      return <svg {...p}><path d="M5 12l7-6 7 6v8H5v-8z" /><rect x="10" y="14" width="4" height="6" /></svg>;
    case "Hotel room":
      return <svg {...p}><path d="M3 17V7h18v10" /><path d="M3 13h18M7 10h3" /><path d="M3 20v-3M21 20v-3" /></svg>;
    default:
      return <svg {...p}><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z" /><path d="M9 21v-7h6v7" /></svg>;
  }
}

function SetupHomeIllustration() {
  return (
    <svg viewBox="0 0 520 480" fill="none" className="wiz-setup-art" aria-hidden="true">
      <defs>
        <linearGradient id="skyBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CBE4FA" />
          <stop offset="100%" stopColor="#EAF4FD" />
        </linearGradient>
      </defs>
      <rect width="520" height="480" rx="28" fill="url(#skyBg)" />
      {/* Lawn */}
      <path d="M0 340C120 322 360 326 520 350V480H0V340Z" fill="#63A343" />
      <path d="M0 370C180 350 380 365 520 390V480H0V370Z" fill="#529134" />
      {/* Picket fence */}
      <path d="M40 315h140v28H40z" fill="#F8FAFC" opacity="0.92" />
      {/* House main body */}
      <path d="M125 220L275 110L430 220V365H125V220Z" fill="#2F4963" />
      <path d="M125 220L275 110L340 160V365H125V220Z" fill="#3B5B7A" />
      {/* Porch */}
      <path d="M105 265L210 205L315 265V365H105V265Z" fill="#36536E" />
      <path d="M96 270L210 200L324 270L314 282L210 218L106 282Z" fill="#1F3244" />
      {/* Main Roof */}
      <path d="M112 226L275 102L442 226L428 242L275 124L126 242Z" fill="#1B2A38" />
      {/* White front door & windows */}
      <rect x="192" y="284" width="38" height="81" rx="2" fill="#FFFFFF" />
      <rect x="200" y="294" width="22" height="26" fill="#DCE9F5" />
      <rect x="142" y="290" width="28" height="46" rx="2" fill="#FFFFFF" />
      <rect x="147" y="295" width="18" height="36" fill="#B8D4EC" />
      <rect x="250" y="290" width="28" height="46" rx="2" fill="#FFFFFF" />
      <rect x="255" y="295" width="18" height="36" fill="#B8D4EC" />
      <rect x="254" y="168" width="42" height="40" rx="2" fill="#FFFFFF" />
      <rect x="259" y="173" width="32" height="30" fill="#B8D4EC" />
      {/* Pink blossoming tree */}
      <path d="M72 365V225" stroke="#5A4032" strokeWidth="10" strokeLinecap="round" />
      <circle cx="62" cy="145" r="56" fill="#E85D8A" />
      <circle cx="110" cy="175" r="46" fill="#F47CA3" />
      <circle cx="44" cy="195" r="42" fill="#D94877" />
      <circle cx="96" cy="120" r="40" fill="#F99BB9" />
      {/* Front steps */}
      <rect x="180" y="365" width="62" height="12" fill="#E5E7EB" />
      <rect x="174" y="377" width="74" height="14" fill="#D1D5DB" />
    </svg>
  );
}

function StepIllustration({ phase }: { phase: 1 | 2 | 3 }) {
  if (phase === 1) {
    return (
      <svg viewBox="0 0 320 260" fill="none" className="wiz-iso-svg" aria-hidden="true">
        <ellipse cx="160" cy="215" rx="115" ry="26" fill="#F2F2F2" />
        <path d="M55 120L160 65L265 120V195L160 245L55 195V120Z" fill="#FAF7F2" stroke="#E0D9CE" strokeWidth="2" />
        <path d="M55 120L160 65V145L55 195V120Z" fill="#EFEAE1" />
        <path d="M160 65L265 120V195L160 145V65Z" fill="#F7F4EE" />
        {/* Bed & sofa */}
        <path d="M84 156L124 136L146 147L106 167Z" fill="#D4A373" />
        <path d="M84 156L106 167V180L84 169Z" fill="#BC8A5F" />
        <path d="M180 156L222 135L242 145L200 166Z" fill="#2A6F97" />
        <path d="M180 156L200 166V179L180 169Z" fill="#1D4E6E" />
        <path d="M160 145L210 170L160 195L110 170Z" fill="#E6CCB2" opacity="0.5" />
      </svg>
    );
  }
  if (phase === 2) {
    return (
      <svg viewBox="0 0 320 260" fill="none" className="wiz-iso-svg" aria-hidden="true">
        <ellipse cx="160" cy="215" rx="115" ry="26" fill="#F2F2F2" />
        <rect x="78" y="68" width="164" height="122" rx="18" fill="#FFF" stroke="#DDDDDD" strokeWidth="2" />
        <rect x="94" y="84" width="132" height="78" rx="10" fill="#FFE6EC" />
        <circle cx="126" cy="110" r="12" fill="#FF385C" opacity="0.85" />
        <path d="M100 154L138 118L170 146L194 126L220 154H100Z" fill="#E31C5F" opacity="0.7" />
        <rect x="94" y="170" width="84" height="8" rx="4" fill="#222222" />
        <rect x="188" y="170" width="38" height="8" rx="4" fill="#D0D0D0" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 260" fill="none" className="wiz-iso-svg" aria-hidden="true">
      <ellipse cx="160" cy="215" rx="110" ry="24" fill="#F2F2F2" />
      <circle cx="160" cy="126" r="64" fill="#FFF0F4" />
      <path d="M122 132L160 100L198 132V178H122V132Z" fill="#fff" stroke="#222222" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="148" y="146" width="24" height="32" rx="3" fill="#FF385C" />
      <circle cx="166" cy="162" r="2.2" fill="#fff" />
      <circle cx="196" cy="96" r="22" fill="#222222" />
      <path d="M188 96l5 5 11-11" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TILE = 256;
function lngToX(lng: number, z: number) { return ((lng + 180) / 360) * TILE * Math.pow(2, z); }
function latToY(lat: number, z: number) {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * Math.pow(2, z);
}

function MapPinPicker({ lat, lng, onPick }: { lat: number; lng: number; onPick: (lat: number, lng: number) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [reposition, setReposition] = useState(false);
  const z = 12;
  const w = 620;
  const h = 360;
  const cx = lngToX(lng, z);
  const cy = latToY(lat, z);
  const maxT = Math.pow(2, z);

  const tiles = useMemo(() => {
    const left = cx - w / 2;
    const top = cy - h / 2;
    const x0 = Math.floor(left / TILE);
    const x1 = Math.floor((left + w) / TILE);
    const y0 = Math.floor(top / TILE);
    const y1 = Math.floor((top + h) / TILE);
    const out: { key: string; tx: number; ty: number; left: number; top: number }[] = [];
    for (let ty = y0; ty <= y1; ty++) {
      if (ty < 0 || ty >= maxT) continue;
      for (let tx = x0; tx <= x1; tx++) {
        out.push({ key: `${z}-${tx}-${ty}`, tx: ((tx % maxT) + maxT) % maxT, ty, left: tx * TILE - left, top: ty * TILE - top });
      }
    }
    return out;
  }, [cx, cy, maxT]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!reposition || (e.target as HTMLElement).closest("button")) return;
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const nx = cx + dx;
    const ny = cy + dy;
    const newLng = Number(((nx / (TILE * maxT)) * 360 - 180).toFixed(4));
    const n = Math.PI - (2 * Math.PI * ny) / (TILE * maxT);
    const newLat = Number(((180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))).toFixed(4));
    onPick(newLat, newLng);
    setReposition(false);
  };

  return (
    <div className={`wiz-map-box ${reposition ? "reposition" : ""}`} ref={boxRef} onClick={handleClick}>
      <div className="map-tiles" aria-hidden="true">
        {tiles.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={t.key} src={`https://tile.openstreetmap.org/${z}/${t.tx}/${t.ty}.png`} alt="" draggable={false} style={{ left: t.left, top: t.top, width: TILE, height: TILE }} />
        ))}
      </div>
      <div className="wiz-map-ring" aria-hidden="true">
        <div className="wiz-map-pin">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3l9 7.5V21h-6v-6H9v6H3V10.5L12 3z" />
          </svg>
        </div>
      </div>
      <button
        type="button"
        className={`wiz-reposition-btn ${reposition ? "on" : ""}`}
        onClick={() => setReposition((r) => !r)}
      >
        {reposition ? "Click map to place pin" : "Reposition pin ✎"}
      </button>
    </div>
  );
}

export default function ListingForm({
  initial, submitLabel, isEdit = false, onSubmit,
}: {
  initial: ListingInput;
  submitLabel: string;
  isEdit?: boolean;
  onSubmit: (v: ListingInput) => Promise<void>;
}) {
  const { meta, toast } = useApp();
  const [v, setV] = useState<ListingInput>(initial);
  const [idx, setIdx] = useState(() => (isEdit ? FLOW.findIndex((s) => s.key === "place-type") : 0));
  const [addressQuery, setAddressQuery] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const cur = FLOW[idx];
  const set = <K extends keyof ListingInput>(k: K, val: ListingInput[K]) => setV((p) => ({ ...p, [k]: val }));

  const applyCityHint = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const hit = CITY_COORDS[clean.toLowerCase()];
    setV((p) => ({
      ...p,
      city: p.city || clean,
      state: p.state || hit?.state || p.state,
      lat: p.lat ?? hit?.lat ?? 20.5937,
      lng: p.lng ?? hit?.lng ?? 78.9629,
    }));
  };

  const addUrl = () => {
    const u = url.trim();
    if (!/^https?:\/\//i.test(u)) { toast("Enter a full image URL starting with http(s)://", "error"); return; }
    set("photos", [...v.photos, u]);
    setUrl("");
  };

  const onFiles = (files: FileList | null) => {
    Array.from(files ?? []).forEach((f) => {
      if (!f.type.startsWith("image/")) { toast(`${f.name} isn’t an image`, "error"); return; }
      if (f.size > MAX_UPLOAD) { toast(`${f.name} is larger than 1.5 MB`, "error"); return; }
      const r = new FileReader();
      r.onload = () => setV((p) => ({ ...p, photos: [...p.photos, String(r.result)] }));
      r.readAsDataURL(f);
    });
  };

  const validateStep = (key: StepKey) => {
    const e: string[] = [];
    if (key === "address" && (!v.city.trim() || !v.country.trim())) e.push("City and country are required.");
    if (key === "basics" && v.max_guests < 1) e.push("At least 1 guest must be allowed.");
    if (key === "photos" && v.photos.length === 0) e.push("Add at least one photo.");
    if (key === "title") {
      if (v.title.trim().length < 3) e.push("Add a title (at least 3 characters).");
      if (v.description.trim().length < 10) e.push("Add a description (at least 10 characters).");
    }
    if (key === "price" && v.price_per_night < 1) e.push("Nightly price must be greater than 0.");
    return e;
  };

  const validateAll = () => {
    const e: string[] = [];
    if (v.title.trim().length < 3) e.push("Add a title (at least 3 characters).");
    if (v.description.trim().length < 10) e.push("Add a description (at least 10 characters).");
    if (!v.city.trim() || !v.country.trim()) e.push("City and country are required.");
    if (v.price_per_night < 1) e.push("Nightly price must be greater than 0.");
    if (v.max_guests < 1) e.push("At least 1 guest must be allowed.");
    if (v.photos.length === 0) e.push("Add at least one photo.");
    return e;
  };

  const goNext = () => {
    const e = validateStep(cur.key);
    setErrors(e);
    if (e.length) return;
    if (cur.key === "setup" && addressQuery.trim()) applyCityHint(addressQuery);
    if (cur.key === "address" && (v.lat == null || v.lng == null)) applyCityHint(v.city);
    setIdx((i) => Math.min(FLOW.length - 1, i + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async () => {
    const e = validateAll();
    setErrors(e);
    if (e.length) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setBusy(true);
    try { await onSubmit(v); } catch (err) { toast((err as Error).message, "error"); setErrors([(err as Error).message]); setBusy(false); }
  };

  const toggleAmenity = (n: string) =>
    set("amenities", v.amenities.includes(n) ? v.amenities.filter((a) => a !== n) : [...v.amenities, n]);

  const makeCover = (index: number) => {
    if (index === 0) return;
    const next = [...v.photos];
    const [picked] = next.splice(index, 1);
    set("photos", [picked, ...next]);
  };

  // Phase progress bar percentages
  const p1 = cur.phase > 1 ? 100 : cur.key === "setup" ? 0 : Math.round(((idx) / 6) * 100);
  const p2 = cur.phase > 2 ? 100 : cur.phase === 2 ? Math.round(((idx - 6) / 4) * 100) : 0;
  const p3 = cur.phase === 3 ? (cur.key === "price" ? 100 : 40) : 0;
  const estGuestService = Math.round(v.price_per_night * 0.14);
  const mapLat = v.lat ?? CITY_COORDS[v.city.trim().toLowerCase()]?.lat ?? 20.5937;
  const mapLng = v.lng ?? CITY_COORDS[v.city.trim().toLowerCase()]?.lng ?? 78.9629;

  return (
    <div className="wiz-wrap wide">
      {isEdit && (
        <div className="wiz-steps" role="tablist" aria-label="Listing sections">
          {FLOW.filter((s) => s.editable).map((s) => {
            const targetIdx = FLOW.findIndex((x) => x.key === s.key);
            return (
              <button
                type="button"
                key={s.key}
                role="tab"
                aria-selected={cur.key === s.key}
                className={`wiz-step-pill ${cur.key === s.key ? "on" : idx > targetIdx ? "done" : ""}`}
                onClick={() => { setErrors([]); setIdx(targetIdx); }}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="wiz-body">
        {errors.length > 0 && (
          <div className="mock-pill" style={{ background: "#fdecea", borderColor: "#f5b5ae", color: "#8a1f14", display: "block", marginBottom: 20 }}>
            {errors.map((e) => <div key={e}>• {e}</div>)}
          </div>
        )}

        {cur.key === "setup" && (
          <section className="wiz-hero">
            <div className="wiz-hero-left">
              <h1>Set up your<br />Airbnb listing</h1>
              <p className="muted">It’s easy to create a great listing – let’s start with your address.</p>
              <div className="wiz-addr-pill">
                <SearchIcon size={16} />
                <input
                  value={addressQuery}
                  onChange={(e) => setAddressQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && goNext()}
                  placeholder="Enter your address"
                  aria-label="Enter your address"
                />
              </div>
              <p className="wiz-hero-note">
                Not listing a home? Host an{" "}
                <Link href="/experiences" className="u">experience</Link> or{" "}
                <Link href="/services" className="u">service</Link>.
              </p>
            </div>
            <div className="wiz-hero-right">
              <SetupHomeIllustration />
            </div>
          </section>
        )}

        {(cur.key === "step1-intro" || cur.key === "step2-intro" || cur.key === "step3-intro") && (
          <section className="wiz-intro-split">
            <div>
              <span className="wiz-step-tag">
                {cur.key === "step1-intro" ? "Step 1" : cur.key === "step2-intro" ? "Step 2" : "Step 3"}
              </span>
              <h1>
                {cur.key === "step1-intro"
                  ? "Tell us about your place"
                  : cur.key === "step2-intro"
                    ? "Make your place stand out"
                    : "Finish up and publish"}
              </h1>
              <p className="wiz-intro-copy">
                {cur.key === "step1-intro"
                  ? "In this step, we’ll ask you which type of property you have and what kind of stay guests can expect. Then let us know the location and how many guests can stay."
                  : cur.key === "step2-intro"
                    ? "In this step, you’ll add some of the amenities your place offers, plus photos. Then, you’ll create a title and description."
                    : "Finally, you’ll set your nightly price and cleaning fee, review your guest price, and publish your listing."}
              </p>
            </div>
            <StepIllustration phase={cur.phase} />
          </section>
        )}

        {cur.key === "place-type" && (
          <section className="wiz-stage narrow-stage">
            <h1>Which of these best describes your place?</h1>
            <div className="wiz-tile-grid">
              {meta?.property_types.map((t) => (
                <button
                  type="button"
                  key={t}
                  className={`wiz-tile ${v.property_type === t ? "on" : ""}`}
                  onClick={() => set("property_type", t)}
                >
                  <PropertyIcon type={t} />
                  <span>{t}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {cur.key === "place-category" && (
          <section className="wiz-stage narrow-stage">
            <h1>What kind of stay will guests experience?</h1>
            <div className="wiz-wide-cards">
              {meta?.categories.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  className={`wiz-wide-card ${v.category === c.id ? "on" : ""}`}
                  onClick={() => set("category", c.id)}
                >
                  <div>
                    <b>{c.label}</b>
                    <span>{CATEGORY_DESC[c.id] ?? "Unique stay curated for travellers."}</span>
                  </div>
                  <CategoryIcon id={c.id} size={28} />
                </button>
              ))}
            </div>
          </section>
        )}

        {cur.key === "address" && (
          <section className="wiz-stage narrow-stage">
            <h1>Confirm your address</h1>
            <p className="muted wiz-sub">Your address is only shared with guests after they’ve made a reservation.</p>

            <div className="input-group">
              <input
                id="city"
                className="input"
                value={v.city}
                onChange={(e) => set("city", e.target.value)}
                placeholder="City / Town (e.g. Anjuna, Jaipur)"
                aria-label="City"
              />
              <input
                id="state"
                className="input"
                value={v.state}
                onChange={(e) => set("state", e.target.value)}
                placeholder="State / Region (e.g. Goa, Rajasthan)"
                aria-label="State or region"
              />
              <input
                id="country"
                className="input"
                value={v.country}
                onChange={(e) => set("country", e.target.value)}
                placeholder="Country (e.g. India)"
                aria-label="Country"
              />
            </div>

            <div className="grid2" style={{ marginTop: 20 }}>
              <div>
                <label className="lbl-f" htmlFor="lat">Latitude (optional)</label>
                <input
                  id="lat"
                  className="input"
                  type="number"
                  step="any"
                  placeholder="e.g. 15.5736"
                  value={v.lat ?? ""}
                  onChange={(e) => set("lat", e.target.value === "" ? null : Number(e.target.value))}
                />
              </div>
              <div>
                <label className="lbl-f" htmlFor="lng">Longitude (optional)</label>
                <input
                  id="lng"
                  className="input"
                  type="number"
                  step="any"
                  placeholder="e.g. 73.7413"
                  value={v.lng ?? ""}
                  onChange={(e) => set("lng", e.target.value === "" ? null : Number(e.target.value))}
                />
              </div>
            </div>
          </section>
        )}

        {cur.key === "map-pin" && (
          <section className="wiz-stage narrow-stage">
            <h1>Choose how guests see your home on a map</h1>
            <p className="muted wiz-sub">We only share your exact address after guests book.</p>
            <MapPinPicker
              lat={mapLat}
              lng={mapLng}
              onPick={(la, ln) => setV((p) => ({ ...p, lat: la, lng: ln }))}
            />
            <div className="muted" style={{ fontSize: 13, marginTop: 10 }}>
              Pin coordinates: {mapLat}, {mapLng} ({v.city || "India"})
            </div>
          </section>
        )}

        {cur.key === "basics" && (
          <section className="wiz-stage narrow-stage">
            <h1>Let’s start with the basics</h1>
            <p className="muted wiz-sub">How many people can stay here?</p>

            <div className="wiz-steppers">
              {[
                { label: "Overnight guests", key: "max_guests" as const, min: 1, max: 32 },
                { label: "Bedrooms", key: "bedrooms" as const, min: 0, max: 50 },
                { label: "Beds", key: "beds" as const, min: 1, max: 50 },
                { label: "Bathrooms", key: "bathrooms" as const, min: 0, max: 50 },
              ].map((row) => (
                <div className="wiz-stepper-row" key={row.key}>
                  <span>{row.label}</span>
                  <div className="stepper">
                    <div className="ctl">
                      <button
                        type="button"
                        aria-label={`Decrease ${row.label}`}
                        disabled={v[row.key] <= row.min}
                        onClick={() => set(row.key, Math.max(row.min, v[row.key] - 1))}
                      >
                        −
                      </button>
                      <span className="num">{v[row.key]}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${row.label}`}
                        disabled={v[row.key] >= row.max}
                        onClick={() => set(row.key, Math.min(row.max, v[row.key] + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {cur.key === "amenities" && (
          <section className="wiz-stage narrow-stage">
            <h1>Tell guests what your place has to offer</h1>
            <p className="muted wiz-sub">You can add more amenities after you publish your listing.</p>

            <div className="wiz-tile-grid">
              {meta?.amenities.map((a) => {
                const on = v.amenities.includes(a.name);
                return (
                  <button
                    type="button"
                    key={a.id}
                    className={`wiz-tile ${on ? "on" : ""}`}
                    onClick={() => toggleAmenity(a.name)}
                  >
                    <AmenityIcon name={a.name} size={26} />
                    <span>{a.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {cur.key === "photos" && (
          <section className="wiz-stage narrow-stage">
            <h1>Add some photos of your {v.property_type.toLowerCase()}</h1>
            <p className="muted wiz-sub">You’ll need at least 1 photo to get started. You can add more or make changes later.</p>

            <label className="wiz-dropzone">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }}
                aria-label="Upload photos"
                style={{ display: "none" }}
              />
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="8.5" cy="10" r="1.5" />
                <path d="M21 15l-5-5L6 19" />
              </svg>
              <b>Choose photos from your device</b>
              <span className="muted">Upload JPG or PNG images (max 1.5 MB each)</span>
              <span className="btn btn-outline btn-sm" style={{ marginTop: 6 }}>Upload photos</span>
            </label>

            <div className="row gap8" style={{ marginTop: 16 }}>
              <input
                className="input"
                placeholder="Or paste an image URL (https://…/photo.jpg)"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addUrl())}
                aria-label="Photo URL"
              />
              <button className="btn btn-outline" type="button" onClick={addUrl}>Add URL</button>
            </div>

            {v.photos.length > 0 && (
              <div className="photos" style={{ marginTop: 20 }}>
                {v.photos.map((p, i) => (
                  <div className="photo" key={`${i}-${p.slice(0, 24)}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p} alt={`Photo ${i + 1}`} />
                    {i === 0 ? (
                      <span className="cover">Cover photo</span>
                    ) : (
                      <button type="button" className="make-cover" onClick={() => makeCover(i)}>
                        Make cover
                      </button>
                    )}
                    <button
                      type="button"
                      className="rm-photo"
                      aria-label="Remove photo"
                      onClick={() => set("photos", v.photos.filter((_, k) => k !== i))}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {cur.key === "title" && (
          <section className="wiz-stage narrow-stage">
            <h1>Now, let’s give your {v.property_type.toLowerCase()} a title</h1>
            <p className="muted wiz-sub">Short titles work best. Have fun with it – you can always change it later.</p>

            <input
              id="title"
              className="input wiz-title-input"
              maxLength={100}
              value={v.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Cosy cabin in the pines"
              aria-label="Listing title"
            />
            <div className="muted" style={{ fontSize: 12, marginTop: 6, fontWeight: 600 }}>
              {v.title.length}/100
            </div>

            <h2 style={{ marginTop: 32, marginBottom: 6, fontSize: 22 }}>Create your description</h2>
            <p className="muted" style={{ margin: "0 0 12px" }}>Share what makes your place special.</p>
            <textarea
              id="desc"
              className="input"
              value={v.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="You'll have a great time at this comfortable place to stay."
              aria-label="Listing description"
            />
          </section>
        )}

        {cur.key === "price" && (
          <section className="wiz-stage narrow-stage">
            <h1>Now, set your price</h1>
            <p className="muted wiz-sub">You can change it anytime.</p>

            <div className="wiz-price-hero">
              <span className="wiz-rupee">₹</span>
              <input
                id="price"
                type="number"
                min={1}
                value={v.price_per_night}
                onChange={(e) => set("price_per_night", e.target.value === "" ? 0 : Number(e.target.value))}
                aria-label="Price per night"
              />
            </div>

            <div className="wiz-price-breakdown">
              <div className="row between">
                <span>Base price (1 night)</span>
                <span>{inr(v.price_per_night)}</span>
              </div>
              <div className="row between">
                <span>Guest service fee (14%)</span>
                <span>{inr(estGuestService)}</span>
              </div>
              <div className="row between wiz-price-tot">
                <span>Guest price before cleaning &amp; taxes</span>
                <span>{inr(v.price_per_night + estGuestService)}</span>
              </div>
            </div>

            <div style={{ marginTop: 24 }}>
              <label className="lbl-f" htmlFor="clean">Cleaning fee (₹)</label>
              <input
                id="clean"
                className="input"
                type="number"
                min={0}
                value={v.cleaning_fee}
                onChange={(e) => set("cleaning_fee", e.target.value === "" ? 0 : Number(e.target.value))}
              />
            </div>
          </section>
        )}
      </div>

      {/* Airbnb Fixed 3-Phase Wizard Footer */}
      <div className="wiz-foot">
        <div className="wiz-progress" aria-hidden="true">
          <div className="wiz-prog-seg"><span style={{ width: `${p1}%` }} /></div>
          <div className="wiz-prog-seg"><span style={{ width: `${p2}%` }} /></div>
          <div className="wiz-prog-seg"><span style={{ width: `${p3}%` }} /></div>
        </div>
        <div className="container wiz-foot-inner">
          {idx === 0 ? (
            <span />
          ) : (
            <button type="button" className="link" style={{ fontSize: 16 }} onClick={() => { setErrors([]); setIdx((i) => i - 1); }}>
              Back
            </button>
          )}

          {idx < FLOW.length - 1 ? (
            <button type="button" className="btn btn-dark" onClick={goNext}>Next</button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={submit} disabled={busy}>
              {busy ? "Saving…" : submitLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
