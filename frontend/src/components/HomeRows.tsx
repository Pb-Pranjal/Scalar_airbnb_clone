"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import { DEFAULT_FILTERS, type Card } from "@/lib/types";
import { inr, rating } from "@/lib/format";
import { ChevronIcon, Heart, Star } from "./ui";

const ROWS = [
  { title: "Check out homes in Goa", location: "Goa" },
  { title: "Stay in Rajasthan", location: "Rajasthan" },
  { title: "Popular homes in Kerala", location: "Kerala" },
  { title: "Getaways in Uttarakhand", location: "Uttarakhand" },
];

interface RowData { title: string; location: string; cards: Card[] }

function RowCard({ card }: { card: Card }) {
  const { isWished, toggleWish } = useApp();
  const wished = isWished(card);
  return (
    <Link href={`/listings/${card.id}`} className="rcard">
      <div className="rcard-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.photos[0]} alt={card.title} loading="lazy" />
        {card.superhost && card.rating_avg >= 4.5 && <span className="badge">Guest favourite</span>}
        <button
          type="button"
          className={`heart ${wished ? "on" : ""}`}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWish(card); }}
        >
          <Heart on={wished} />
        </button>
      </div>
      <div className="rcard-title">{card.property_type} in {card.city}</div>
      <div className="rcard-sub">
        <span>{inr(card.price_per_night * 2)} for 2 nights</span>
        <span>·</span>
        <span className="rcard-rt"><Star size={11} />{rating(card.rating_avg)}</span>
      </div>
    </Link>
  );
}

function Row({ title, cards, tiles, onPick, onPickCity }: {
  title: string;
  cards?: Card[];
  tiles?: { city: string; photo: string }[];
  onPick?: () => void;
  onPickCity?: (city: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const syncScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScroll();
    window.addEventListener("resize", syncScroll);
    return () => window.removeEventListener("resize", syncScroll);
  }, [syncScroll, cards?.length, tiles?.length]);

  const scroll = (d: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: d * el.clientWidth * 0.82, behavior: "smooth" });
  };

  return (
    <section className="hrow">
      <div className="hrow-head">
        <h2>
          <span>{title}</span>
          {onPick && (
            <button type="button" className="round-btn sm title-arrow" onClick={onPick} aria-label={`See all: ${title}`}>
              <ChevronIcon dir="right" size={12} />
            </button>
          )}
        </h2>
        <div className="row gap8 hide-sm">
          <button
            type="button"
            className="round-btn sm nav-circle"
            disabled={!canLeft}
            onClick={() => scroll(-1)}
            aria-label="Scroll left"
          >
            <ChevronIcon dir="left" size={12} />
          </button>
          <button
            type="button"
            className="round-btn sm nav-circle"
            disabled={!canRight}
            onClick={() => scroll(1)}
            aria-label="Scroll right"
          >
            <ChevronIcon dir="right" size={12} />
          </button>
        </div>
      </div>
      <div className="hrow-scroll" ref={ref} onScroll={syncScroll}>
        {cards?.map((c) => <RowCard key={c.id} card={c} />)}
        {tiles?.map((t) => (
          <button type="button" key={t.city} className="dtile" onClick={() => onPickCity?.(t.city)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.photo} alt={t.city} loading="lazy" />
            <span className="dtile-city">{t.city}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function HomeRows({ onPick, onExploreAll }: { onPick: (location: string) => void; onExploreAll: () => void }) {
  const { ready, user, toast } = useApp();
  const [rows, setRows] = useState<RowData[] | null>(null);
  const [allListings, setAllListings] = useState<Card[]>([]);

  useEffect(() => {
    if (!ready) return;
    Promise.all([
      ...ROWS.map((r) => api.search({ ...DEFAULT_FILTERS, location: r.location }, 1, 12)),
      api.search(DEFAULT_FILTERS, 1, 36),
    ])
      .then((rs) => {
        setRows(ROWS.map((r, i) => ({ ...r, cards: rs[i].results })));
        setAllListings(rs[ROWS.length].results);
      })
      .catch((e: Error) => { setRows([]); toast(e.message, "error"); });
  }, [ready, user?.id, toast]);

  const tiles = useMemo(() => {
    const seen = new Set<string>();
    const out: { city: string; photo: string }[] = [];
    allListings.forEach((c) => {
      if (!seen.has(c.city) && c.photos[0]) {
        seen.add(c.city);
        out.push({ city: c.city, photo: c.photos[0] });
      }
    });
    return out.slice(0, 16);
  }, [allListings]);

  if (rows === null) {
    return (
      <div className="container home-rows">
        <div className="hrow">
          <div className="skel" style={{ height: 22, width: 260, borderRadius: 6, marginBottom: 16 }} />
          <div className="hrow-scroll">
            {Array.from({ length: 7 }, (_, i) => (
              <div className="rcard" key={i}>
                <div className="skel img" style={{ borderRadius: 16 }} />
                <div className="skel line" />
                <div className="skel line s" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container home-rows">
      {rows.filter((r) => r.cards.length).map((r) => (
        <Row key={r.location} title={r.title} cards={r.cards} onPick={() => onPick(r.location)} />
      ))}

      {tiles.length > 0 && (
        <Row title="Destinations for you" tiles={tiles} onPickCity={onPick} />
      )}

      <div className="explore-more-band">
        <p className="explore-more-title">Continue exploring stays around the world</p>
        <button type="button" className="btn btn-dark" onClick={onExploreAll}>
          Explore all homes
        </button>
      </div>
    </div>
  );
}
