"use client";

import { useEffect, useRef, useState } from "react";

export function Modal({
  title, onClose, children, footer, size = "md", closeRight = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "filter" | "full";
  closeRight?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size !== "md" ? size : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <button type="button" className={`x ${closeRight ? "right" : ""}`} onClick={onClose} aria-label="Close">
            <CloseIcon size={16} />
          </button>
          <span>{title}</span>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Calls `onOutside` when a mousedown happens outside the referenced element. */
export function useOutside<T extends HTMLElement>(onOutside: () => void, active = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!active) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onOutside, active]);
  return ref;
}

const AVATAR_COLORS = ["#e00b41", "#0f766e", "#1d4ed8", "#7c2d12", "#6d28d9", "#047857", "#b45309", "#374151"];

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function Avatar({ name, src, size = "" }: { name: string; src?: string | null; size?: "" | "md" | "lg" | "xl" }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
  }, [src]);

  // eslint-disable-next-line @next/next/no-img-element
  if (src && !broken) {
    return <img className={`avatar ${size}`} src={src} alt={name} onError={() => setBroken(true)} />;
  }
  return (
    <span className={`avatar ${size}`} style={{ backgroundColor: avatarColor(name) }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export const Star = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path fill="currentColor" d="M15.1 1.6l3.5 7.3 8 1.1c.5.1.7.7.3 1.1l-5.8 5.6 1.4 7.9c.1.5-.4.9-.9.6L14.5 21l-7.1 3.8c-.5.2-1-.1-.9-.6l1.4-7.9-5.8-5.6c-.4-.4-.2-1 .3-1.1l8-1.1 3.5-7.3c.2-.4.9-.4 1.1 0z" />
  </svg>
);

export const Heart = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={on ? "on" : ""}>
    <path d="M16 28c7-4.7 14-10 14-17 0-4.4-3-7-6.5-7-3 0-5.5 1.8-7.5 4.5C14 5.8 11.5 4 8.5 4 5 4 2 6.6 2 11c0 7 7 12.3 14 17z" />
  </svg>
);

export const SearchIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true">
    <circle cx="13" cy="13" r="10" /><path d="M28 28L21 21" strokeLinecap="round" />
  </svg>
);

export const Logo = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 3.5c-1.4 0-2.6.9-3.6 2.8L4.8 20.6c-1.6 3.1.4 6.9 3.9 6.9 2.3 0 4.5-1.3 6.5-3.8l.8-1 .8 1c2 2.5 4.2 3.8 6.5 3.8 3.5 0 5.5-3.8 3.9-6.9L19.6 6.3C18.6 4.4 17.4 3.5 16 3.5z" />
    <path d="M16 22.6c-2.2-2.5-3.2-4.4-3.2-6.1a3.2 3.2 0 1 1 6.4 0c0 1.7-1 3.6-3.2 6.1z" />
  </svg>
);

export const CloseIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M3 3l10 10M13 3L3 13" />
  </svg>
);

export const ChevronIcon = ({ dir = "right", size = 14 }: { dir?: "left" | "right" | "down" | "up"; size?: number }) => {
  const rot = dir === "left" ? 180 : dir === "down" ? 90 : dir === "up" ? -90 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: `rotate(${rot}deg)` }} aria-hidden="true">
      <path d="M6 3l5 5-5 5" />
    </svg>
  );
};

export const MenuIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M2 4h12M2 8h12M2 12h12" />
  </svg>
);

export const GlobeIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" />
    <ellipse cx="8" cy="8" rx="3" ry="6.5" />
    <path d="M1.5 8h13M2.5 4.8h11M2.5 11.2h11" />
  </svg>
);

export const SlidersIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M2 4h12M2 12h12" />
    <circle cx="5.5" cy="4" r="1.8" fill="#fff" />
    <circle cx="10.5" cy="12" r="1.8" fill="#fff" />
  </svg>
);

export const ShareIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 10V2.5M4.5 5.5L8 2l3.5 3.5" />
    <path d="M2.5 9.5v3.2c0 .7.6 1.3 1.3 1.3h8.4c.7 0 1.3-.6 1.3-1.3V9.5" />
  </svg>
);

export const GridDotsIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3" cy="3" r="1.3" /><circle cx="8" cy="3" r="1.3" /><circle cx="13" cy="3" r="1.3" />
    <circle cx="3" cy="8" r="1.3" /><circle cx="8" cy="8" r="1.3" /><circle cx="13" cy="8" r="1.3" />
    <circle cx="3" cy="13" r="1.3" /><circle cx="8" cy="13" r="1.3" /><circle cx="13" cy="13" r="1.3" />
  </svg>
);

export const UserCircleIcon = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
    <path d="M16 .7C7.56.7.7 7.56.7 16S7.56 31.3 16 31.3 31.3 24.44 31.3 16 24.44.7 16 .7zm0 28c-4.02 0-7.6-1.88-9.93-4.81a12.43 12.43 0 0 1 6.45-4.4A6.5 6.5 0 0 1 9.5 14a6.5 6.5 0 0 1 13 0 6.5 6.5 0 0 1-3.02 5.49 12.42 12.42 0 0 1 6.45 4.4A12.67 12.67 0 0 1 16 28.7z" />
  </svg>
);

export const SuperhostBadge = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="11" fill="#FF385C" />
    <path d="M12 5.5l1.9 4.2 4.6.5-3.4 3.1.9 4.5-4-2.3-4 2.3.9-4.5-3.4-3.1 4.6-.5z" fill="#fff" />
  </svg>
);

export const Laurel = ({ side = "left", size = 28 }: { side?: "left" | "right"; size?: number }) => (
  <svg
    width={size}
    height={size * 1.25}
    viewBox="0 0 24 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    style={{ transform: side === "right" ? "scaleX(-1)" : undefined }}
    aria-hidden="true"
  >
    <path d="M18 28c-6.5-2.5-11-8.5-11-16 0-3.5 1-6.5 2.8-9" />
    <path d="M8.5 6.5c-2.5.4-4 2-4.2 4.2 2.2-.2 3.9-1.8 4.2-4.2z" fill="currentColor" stroke="none" />
    <path d="M6.8 12c-2.6.8-3.8 2.6-3.6 4.8 2.1-.6 3.5-2.5 3.6-4.8z" fill="currentColor" stroke="none" />
    <path d="M7.6 17.8c-2.4 1.2-3.2 3.2-2.6 5.2 2-1 2.9-3 2.6-5.2z" fill="currentColor" stroke="none" />
    <path d="M10.5 23c-1.8 1.8-2 3.8-.9 5.3 1.5-1.4 1.8-3.5.9-5.3z" fill="currentColor" stroke="none" />
  </svg>
);

/** Illustrated-style icons for the 4 header navigation tabs matching Airbnb India. */
export function NavTabIcon({ id }: { id: "all" | "homes" | "experiences" | "services" }) {
  if (id === "all") {
    return (
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="globeOcean" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFFDF5" />
            <stop offset="65%" stopColor="#EDE2C8" />
            <stop offset="100%" stopColor="#CBB891" />
          </radialGradient>
        </defs>
        <circle cx="17.5" cy="16" r="9.8" fill="url(#globeOcean)" />
        <path d="M12.5 8.2c1.6 1.2 2.4 2.8 1.5 4.4-.9 1.6-2.9 1.7-3.4 3.4-.5 1.5.9 2.9 2.2 3.4 1.5.5 2.7-.2 3.7.7 1.1.9.3 2.9 1.6 4.1 1.1 1 2.9.6 4-.4 1.3-1.1 2.4-2.8 2.4-4.6 0-1.9-1.7-2.8-2.2-4.4-.5-1.5.6-3.1.2-4.6-1.4-1.2-3.2-2-5.1-2-1.8 0-3.5.1-4.9 0z" fill="#5D7B3A" opacity="0.88" />
        <path d="M21 5.2a11.8 11.8 0 0 1 0 21.6" stroke="#8C6A3D" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M17.5 26.8v3.4M12.5 31.2h10" stroke="#7A5A32" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="17.5" cy="31.5" rx="5.5" ry="1.4" fill="#8C6A3D" />
        <circle cx="17.5" cy="5.2" r="1" fill="#8C6A3D" />
      </svg>
    );
  }
  if (id === "homes") {
    return (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        {/* Green tree on right */}
        <path d="M28.5 26v-6" stroke="#7A5835" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="29" cy="15.5" rx="4.2" ry="5.5" fill="#7CB342" />
        <ellipse cx="27.8" cy="14.2" rx="2.6" ry="3.6" fill="#9CCC65" />
        {/* Chimney */}
        <rect x="8.2" y="9.5" width="2.2" height="5.5" rx="0.4" fill="#54585E" />
        {/* House body */}
        <path d="M7.5 16.5L26 10.5V27.5H7.5V16.5Z" fill="#F4F4F4" stroke="#D0D0D0" strokeWidth="0.8" />
        <path d="M18.5 13V27.5H26V10.5L18.5 13Z" fill="#E3E3E3" />
        {/* Angled roof */}
        <path d="M5.5 17.2L26.8 9.2L27.6 11.2L6.3 19.2Z" fill="#3A3D40" />
        {/* Red front door */}
        <rect x="12.2" y="19.5" width="4.4" height="8" rx="0.5" fill="#FF385C" />
        <circle cx="15.7" cy="23.6" r="0.45" fill="#fff" />
        {/* Round window */}
        <circle cx="22.2" cy="16.2" r="1.7" fill="#fff" stroke="#70757A" strokeWidth="0.9" />
        {/* Planter bushes */}
        <rect x="7.5" y="25.8" width="4" height="1.8" rx="0.9" fill="#558B2F" />
        <rect x="17.3" y="25.8" width="4.4" height="1.8" rx="0.9" fill="#558B2F" />
        <path d="M6 27.6h23.5" stroke="#CFCFCF" strokeWidth="1" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "experiences") {
    return (
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="balGrad" x1="8" y1="6" x2="28" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5E4D" />
            <stop offset="55%" stopColor="#E63946" />
            <stop offset="100%" stopColor="#B82532" />
          </linearGradient>
        </defs>
        <path d="M18 4.5c-5.6 0-9.6 4.1-9.6 9.5 0 4.8 4 8.7 6.5 11.3h6.2c2.5-2.6 6.5-6.5 6.5-11.3 0-5.4-4-9.5-9.6-9.5z" fill="url(#balGrad)" />
        <path d="M18 4.5c-2.6 2.5-3.9 5.9-3.9 9.5 0 4.2 1.5 8.1 2.9 11.3h2c1.4-3.2 2.9-7.1 2.9-11.3 0-3.6-1.3-7-3.9-9.5z" fill="#FF9F43" />
        <path d="M18 4.5c-1.1 2.5-1.6 5.9-1.6 9.5 0 4.2.6 8.1 1.2 11.3h.8c.6-3.2 1.2-7.1 1.2-11.3 0-3.6-.5-7-1.6-9.5z" fill="#FFD166" opacity="0.7" />
        <path d="M15.4 25.3l.7 2.5M20.6 25.3l-.7 2.5" stroke="#8C6239" strokeWidth="1.2" />
        <rect x="14.5" y="27.6" width="7" height="4.4" rx="1" fill="#C69C6D" stroke="#7A5633" strokeWidth="1" />
        <path d="M14.5 29.5h7" stroke="#8C6239" strokeWidth="0.9" />
      </svg>
    );
  }
  return (
    <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="bellDome" x1="8" y1="12" x2="28" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DDE3EA" />
          <stop offset="45%" stopColor="#8E9AA8" />
          <stop offset="100%" stopColor="#4F5864" />
        </linearGradient>
      </defs>
      <path d="M18 9.2v2.4M15.6 9.2h4.8" stroke="#6E7781" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M7.5 24.5a10.5 10.5 0 0 1 21 0H7.5z" fill="url(#bellDome)" />
      <path d="M11.5 19c1.2-2.6 3.5-4.2 6.5-4.4" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" opacity="0.75" />
      <rect x="6" y="24.5" width="24" height="3.8" rx="1.6" fill="#232629" />
      <rect x="7" y="25" width="22" height="1" rx="0.5" fill="#4A5056" />
    </svg>
  );
}

/** Crisp 24x24 outline icons for Airbnb-style horizontal category bar. */
export function CategoryIcon({ id, size = 24 }: { id: string; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  switch (id) {
    case "trending":
      return <svg {...p}><path d="M12 2.5c1.5 3 4 4.5 4 8.2a4 4 0 1 1-8 0c0-1.6.6-3.1 1.5-4.4 0 1.4.8 2.2 1.8 2.2 1.2 0 1.8-1 1.6-2.5-.2-1.4-.4-2.4-.9-3.5z" /><path d="M5 19.5h14" /></svg>;
    case "amazing-views":
      return <svg {...p}><path d="M3 19l5.5-9 4 6 3-4.5L21 19H3z" /><circle cx="16.5" cy="6.5" r="2" /></svg>;
    case "beachfront":
      return <svg {...p}><path d="M4 19c2-1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 4 0" /><path d="M12 15V8" /><path d="M6 8c2-2.5 10-2.5 12 0H6z" /><path d="M4 15.5h16" /></svg>;
    case "cabins":
      return <svg {...p}><path d="M3 11.5L12 4l9 7.5" /><path d="M5 10v10h14V10" /><path d="M10 20v-5h4v5" /><path d="M5 14h14" /></svg>;
    case "countryside":
      return <svg {...p}><path d="M3 18c4-3 8-3 12 0" /><path d="M11 16c3-2.5 6.5-2.5 10 0" /><path d="M7 13V6M7 9l-2-2M7 10l2-2" /><circle cx="17.5" cy="6.5" r="2" /></svg>;
    case "design":
      return <svg {...p}><path d="M4 20h16M6 20V10l6-5 6 5v10" /><path d="M10 20v-6h4v6" /><rect x="9.5" y="9" width="5" height="2.5" rx="0.5" /></svg>;
    case "amazing-pools":
      return <svg {...p}><path d="M3 17c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0 3 1 4.5 0" /><path d="M7 14V6.5a2 2 0 0 1 4 0" /><path d="M15 14V6.5a2 2 0 0 1 4 0" /><path d="M7 10h8M7 13h8" /></svg>;
    case "lakefront":
      return <svg {...p}><path d="M3 16c2-1 4-1 6 0s4 1 6 0 4-1 6 0" /><path d="M3 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0" /><path d="M6 13l2-5h8l2 5" /><path d="M12 8V4" /></svg>;
    case "treehouses":
      return <svg {...p}><path d="M12 3l-5 6h2.5L6 14h12l-3.5-5H17L12 3z" /><path d="M12 14v7M9 21h6" /></svg>;
    case "tiny-homes":
      return <svg {...p}><path d="M4 12l8-7 8 7" /><path d="M6 10.5V20h12v-9.5" /><rect x="10" y="14" width="4" height="6" /><circle cx="12" cy="9" r="1" /></svg>;
    case "farms":
      return <svg {...p}><path d="M4 20V10l8-5 8 5v10H4z" /><path d="M9 20v-6h6v6" /><path d="M9 14l6 6M15 14l-6 6" /></svg>;
    case "mansions":
      return <svg {...p}><path d="M3 20h18M5 20V9h14v11" /><path d="M3 9l9-5 9 5" /><path d="M9 20v-5h6v5" /><path d="M7.5 12h2M14.5 12h2" /></svg>;
    default:
      return <svg {...p}><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>;
  }
}

/** Crisp 24x24 outline icons for listing amenities & filters. */
export function AmenityIcon({ name, size = 22 }: { name: string; size?: number }) {
  const n = name.toLowerCase();
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  if (n.includes("wifi")) {
    return <svg {...p}><path d="M2.5 9a13 13 0 0 1 19 0" /><path d="M5.5 12.5a9 9 0 0 1 13 0" /><path d="M9 16a4.5 4.5 0 0 1 6 0" /><circle cx="12" cy="19.5" r="1" fill="currentColor" /></svg>;
  }
  if (n.includes("kitchen")) {
    return <svg {...p}><path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18" /><path d="M17 3v18M17 3c2 2 2 6 0 8" /></svg>;
  }
  if (n.includes("parking")) {
    return <svg {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9.5 16V8h3.5a2.5 2.5 0 0 1 0 5H9.5" /></svg>;
  }
  if (n.includes("air") || n.includes("ac")) {
    return <svg {...p}><path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9" /><path d="M10 5l2 2 2-2M10 19l2-2 2 2" /></svg>;
  }
  if (n.includes("pool")) {
    return <svg {...p}><path d="M3 17c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0 3 1 4.5 0" /><path d="M7 14V6.5a2 2 0 0 1 4 0M15 14V6.5a2 2 0 0 1 4 0M7 10h8" /></svg>;
  }
  if (n.includes("hot tub")) {
    return <svg {...p}><path d="M4 13h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3z" /><path d="M8 9c0-1.5 1-2 1-3.5M12 9c0-1.5 1-2 1-3.5M16 9c0-1.5 1-2 1-3.5" /></svg>;
  }
  if (n.includes("washer")) {
    return <svg {...p}><rect x="4" y="3" width="16" height="18" rx="2" /><circle cx="12" cy="13" r="4" /><path d="M7 6.5h2M11 6.5h1" /></svg>;
  }
  if (n.includes("tv")) {
    return <svg {...p}><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M8 20h8M12 17v3" /></svg>;
  }
  if (n.includes("heat") || n.includes("fireplace")) {
    return <svg {...p}><path d="M12 3c2 3 4.5 4.8 4.5 8.5a4.5 4.5 0 1 1-9 0c0-1.8.8-3.3 1.7-4.5 0 1.4 1 2.2 2 2.2 1.2 0 1.8-1 1.6-2.5-.2-1.4-.3-2.5-.8-3.7z" /><path d="M5 20h14" /></svg>;
  }
  if (n.includes("workspace")) {
    return <svg {...p}><rect x="4" y="5" width="16" height="10" rx="1.5" /><path d="M2 18h20" /></svg>;
  }
  if (n.includes("bbq") || n.includes("grill")) {
    return <svg {...p}><path d="M5 10h14a7 7 0 0 1-14 0z" /><path d="M8 16l-2 5M16 16l2 5M12 17v4M9 6V4M12 6V4M15 6V4" /></svg>;
  }
  if (n.includes("beach")) {
    return <svg {...p}><path d="M4 19c2-1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 4 0" /><path d="M12 15V8M6 8c2-2.5 10-2.5 12 0H6z" /></svg>;
  }
  if (n.includes("gym")) {
    return <svg {...p}><path d="M6 9v6M18 9v6M3 10.5v3M21 10.5v3M6 12h12" /></svg>;
  }
  if (n.includes("pet")) {
    return <svg {...p}><circle cx="7.5" cy="8" r="1.5" /><circle cx="12" cy="6.5" r="1.5" /><circle cx="16.5" cy="8" r="1.5" /><path d="M8.5 14.5c0-2 1.6-3.5 3.5-3.5s3.5 1.5 3.5 3.5c0 1.8-1.4 3-3.5 3s-3.5-1.2-3.5-3z" /></svg>;
  }
  if (n.includes("breakfast")) {
    return <svg {...p}><path d="M5 10h11v5a5.5 5.5 0 0 1-11 0v-5z" /><path d="M16 11h1.5a2 2 0 0 1 0 4H16M4 19h13" /></svg>;
  }
  if (n.includes("ev") || n.includes("charger")) {
    return <svg {...p}><path d="M13 3L6 13h5l-1 8 7-10h-5l1-8z" /></svg>;
  }
  if (n.includes("garden")) {
    return <svg {...p}><path d="M12 20V10" /><path d="M12 14c-4 0-6-2.5-6-6 3.5 0 6 2 6 6z" /><path d="M12 11c4 0 6-2.5 6-6-3.5 0-6 2-6 6z" /></svg>;
  }
  if (n.includes("balcony")) {
    return <svg {...p}><rect x="4" y="4" width="16" height="16" rx="1" /><path d="M4 13h16M8 13v7M12 13v7M16 13v7" /></svg>;
  }
  return <svg {...p}><circle cx="12" cy="12" r="8" /><path d="M9.5 12l1.8 1.8L15 10" /></svg>;
}
