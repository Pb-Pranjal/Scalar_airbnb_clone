"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Card } from "@/lib/types";
import { useApp } from "@/lib/AppContext";
import { inr, rating } from "@/lib/format";
import { CloseIcon, Heart, Star } from "./ui";

const TILE = 256;

function lngToX(lng: number, z: number) {
  return ((lng + 180) / 360) * TILE * Math.pow(2, z);
}

function latToY(lat: number, z: number) {
  const rad = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180;
  const s = Math.sin(rad);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * Math.pow(2, z);
}

function fitBounds(cards: Card[], w: number, h: number): { lat: number; lng: number; z: number } {
  const pts = cards.filter((c): c is Card & { lat: number; lng: number } => c.lat != null && c.lng != null);
  if (pts.length === 0) return { lat: 21.5, lng: 78.9, z: 4 };
  if (pts.length === 1) return { lat: pts[0].lat, lng: pts[0].lng, z: 11 };

  const lats = pts.map((p) => p.lat);
  const lngs = pts.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const cLat = (minLat + maxLat) / 2;
  const cLng = (minLng + maxLng) / 2;

  for (let z = 13; z >= 2; z--) {
    const dx = Math.abs(lngToX(maxLng, z) - lngToX(minLng, z));
    const dy = Math.abs(latToY(minLat, z) - latToY(maxLat, z));
    if (dx <= w * 0.72 && dy <= h * 0.72) {
      return { lat: cLat, lng: cLng, z };
    }
  }
  return { lat: cLat, lng: cLng, z: 2 };
}

export default function ExploreMap({
  cards,
  hoveredId,
  onHover,
  expanded,
  onToggleExpand,
  query = "",
}: {
  cards: Card[];
  hoveredId: number | null;
  onHover: (id: number | null) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  query?: string;
}) {
  const { isWished, toggleWish } = useApp();
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 620, h: 680 });
  const [view, setView] = useState(() => fitBounds(cards, 620, 680));
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0 && r.height > 0) {
        setSize({ w: Math.round(r.width), h: Math.round(r.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cardsKey = useMemo(() => cards.map((c) => c.id).join(","), [cards]);

  useEffect(() => {
    setView(fitBounds(cards, size.w, size.h));
    setPan({ x: 0, y: 0 });
    setSelectedId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardsKey]);

  const z = view.z;
  const cx = lngToX(view.lng, z) - pan.x;
  const cy = latToY(view.lat, z) - pan.y;
  const maxTiles = Math.pow(2, z);

  const tiles = useMemo(() => {
    const left = cx - size.w / 2;
    const top = cy - size.h / 2;
    const x0 = Math.floor(left / TILE);
    const x1 = Math.floor((left + size.w) / TILE);
    const y0 = Math.floor(top / TILE);
    const y1 = Math.floor((top + size.h) / TILE);
    const out: { key: string; tx: number; ty: number; left: number; top: number }[] = [];
    for (let ty = y0; ty <= y1; ty++) {
      if (ty < 0 || ty >= maxTiles) continue;
      for (let tx = x0; tx <= x1; tx++) {
        const wrappedX = ((tx % maxTiles) + maxTiles) % maxTiles;
        out.push({
          key: `${z}-${tx}-${ty}`,
          tx: wrappedX,
          ty,
          left: tx * TILE - left,
          top: ty * TILE - top,
        });
      }
    }
    return out;
  }, [cx, cy, size.w, size.h, z, maxTiles]);

  const pins = useMemo(() => {
    return cards
      .filter((c): c is Card & { lat: number; lng: number } => c.lat != null && c.lng != null)
      .map((c) => ({
        card: c,
        x: size.w / 2 + (lngToX(c.lng, z) - cx),
        y: size.h / 2 + (latToY(c.lat, z) - cy),
      }))
      .filter((p) => p.x >= -60 && p.x <= size.w + 60 && p.y >= -40 && p.y <= size.h + 40);
  }, [cards, size.w, size.h, z, cx, cy]);

  const selected = useMemo(
    () => pins.find((p) => p.card.id === selectedId) ?? null,
    [pins, selectedId],
  );

  const zoomBy = (d: number) => {
    const nz = Math.max(2, Math.min(16, z + d));
    if (nz === z) return;
    const scale = Math.pow(2, nz - z);
    setView((v) => ({ ...v, z: nz }));
    setPan((p) => ({ x: p.x * scale, y: p.y * scale }));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;
    setPan({ x: d.ox + dx, y: d.oy + dy });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (d && !d.moved && !(e.target as HTMLElement).closest(".map-pin, .map-popup")) {
      setSelectedId(null);
    }
  };

  return (
    <div
      className={`explore-map ${expanded ? "expanded" : ""}`}
      ref={boxRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      role="region"
      aria-label="Interactive listings map"
    >
      <div className="map-tiles" aria-hidden="true">
        {tiles.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={t.key}
            src={`https://tile.openstreetmap.org/${z}/${t.tx}/${t.ty}.png`}
            alt=""
            draggable={false}
            style={{ left: t.left, top: t.top, width: TILE, height: TILE }}
          />
        ))}
      </div>

      {/* Price Pins */}
      {pins.map(({ card, x, y }) => {
        const active = card.id === selectedId || card.id === hoveredId;
        return (
          <button
            type="button"
            key={card.id}
            className={`map-pin ${active ? "on" : ""}`}
            style={{ left: x, top: y }}
            onMouseEnter={() => onHover(card.id)}
            onMouseLeave={() => onHover(null)}
            onClick={(e) => { e.stopPropagation(); setSelectedId((cur) => (cur === card.id ? null : card.id)); }}
            aria-label={`${card.title}, ${inr(card.price_per_night)} per night`}
          >
            {inr(card.price_per_night)}
          </button>
        );
      })}

      {/* Floating Preview Card for Selected Pin */}
      {selected && (
        <div
          className="map-popup"
          style={{
            left: Math.max(16, Math.min(size.w - 300, selected.x - 142)),
            top: selected.y > size.h * 0.56 ? Math.max(16, selected.y - 295) : Math.min(size.h - 285, selected.y + 22),
          }}
        >
          <div className="map-pop-img">
            <Link href={`/listings/${selected.card.id}${query}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selected.card.photos[0]} alt={selected.card.title} />
            </Link>
            {selected.card.superhost && selected.card.rating_avg >= 4.5 && (
              <span className="badge">Guest favourite</span>
            )}
            <button
              type="button"
              className="icon-btn map-pop-close"
              onClick={() => setSelectedId(null)}
              aria-label="Close preview"
            >
              <CloseIcon size={11} />
            </button>
            <button
              type="button"
              className={`heart map-pop-heart ${isWished(selected.card) ? "on" : ""}`}
              onClick={() => toggleWish(selected.card)}
              aria-label="Toggle wishlist"
            >
              <Heart on={isWished(selected.card)} />
            </button>
          </div>
          <Link href={`/listings/${selected.card.id}${query}`} className="map-pop-body">
            <div className="row between gap8">
              <b>{selected.card.property_type} in {selected.card.city}</b>
              <span className="row" style={{ gap: 3, fontSize: 13 }}>
                <Star size={11} />
                {rating(selected.card.rating_avg)}
              </span>
            </div>
            <div className="muted map-pop-title">{selected.card.title}</div>
            <div style={{ marginTop: 4 }}>
              <b className="u">{inr(selected.card.price_per_night)}</b> <span>night</span>
            </div>
          </Link>
        </div>
      )}

      {/* Map Controls (Expand + Zoom) */}
      <div className="map-controls">
        <button
          type="button"
          className="map-ctl-btn round"
          onClick={onToggleExpand}
          aria-label={expanded ? "Shrink map" : "Expand map"}
          title={expanded ? "Show list" : "Expand map"}
        >
          {expanded ? (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2v4H2M10 14v-4h4M14 2l-4 4M2 14l4-4" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 2h4v4M6 14H2v-4M14 2l-4 4M2 14l4-4" />
            </svg>
          )}
        </button>

        <div className="map-zoom-group">
          <button type="button" onClick={() => zoomBy(1)} aria-label="Zoom in">+</button>
          <span className="map-zoom-sep" />
          <button type="button" onClick={() => zoomBy(-1)} aria-label="Zoom out">−</button>
        </div>
      </div>

      <div className="map-attrib">© OpenStreetMap</div>
    </div>
  );
}
