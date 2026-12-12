"use client";

import Link from "next/link";
import { useState } from "react";
import type { Card } from "@/lib/types";
import { useApp } from "@/lib/AppContext";
import { inr, rating } from "@/lib/format";
import { ChevronIcon, Heart, Star } from "./ui";

export default function ListingCard({
  card, query = "", datesLabel = "", onHover,
}: {
  card: Card;
  query?: string;
  datesLabel?: string;
  onHover?: (id: number | null) => void;
}) {
  const { isWished, toggleWish } = useApp();
  const [i, setI] = useState(0);
  const photos = card.photos.length ? card.photos : [""];
  const wished = isWished(card);
  const isGuestFav = card.superhost && card.rating_avg >= 4.5;

  const go = (e: React.MouseEvent, d: number) => {
    e.preventDefault();
    e.stopPropagation();
    setI((x) => (x + d + photos.length) % photos.length);
  };

  return (
    <Link
      href={`/listings/${card.id}${query}`}
      className="card"
      onMouseEnter={() => onHover?.(card.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <div className="card-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos[i]} alt={card.title} loading="lazy" />
        {isGuestFav ? (
          <span className="badge">Guest favourite</span>
        ) : card.superhost ? (
          <span className="badge badge-dark">Superhost</span>
        ) : null}
        <button
          type="button"
          className={`heart ${wished ? "on" : ""}`}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWish(card); }}
        >
          <Heart on={wished} />
        </button>
        {photos.length > 1 && (
          <>
            <button type="button" className="icon-btn arrow l" aria-label="Previous photo" onClick={(e) => go(e, -1)}>
              <ChevronIcon dir="left" size={11} />
            </button>
            <button type="button" className="icon-btn arrow r" aria-label="Next photo" onClick={(e) => go(e, 1)}>
              <ChevronIcon dir="right" size={11} />
            </button>
            <div className="dots">
              {photos.slice(0, 5).map((_, k) => <i key={k} className={k === i % 5 ? "on" : ""} />)}
            </div>
          </>
        )}
      </div>
      <div className="card-body">
        <div className="card-title">
          <span className="card-loc">{card.property_type} in {card.city}</span>
          <span className="rt">
            <Star size={12} />
            <span>{rating(card.rating_avg)}</span>
            {card.review_count > 0 && <span className="muted">({card.review_count})</span>}
          </span>
        </div>
        <div className="card-sub">{card.title}</div>
        <div className="card-sub">
          {card.bedrooms} bedroom{card.bedrooms === 1 ? "" : "s"} · {card.beds} bed{card.beds === 1 ? "" : "s"} · {card.bathrooms} bath{card.bathrooms === 1 ? "" : "s"}
        </div>
        {datesLabel && <div className="card-sub">{datesLabel}</div>}
        <div className="card-price">
          <b className="u">{inr(card.price_per_night)}</b> <span>night</span>
        </div>
      </div>
    </Link>
  );
}

export function CardSkeletons({ n = 8 }: { n?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, k) => (
        <div key={k}>
          <div className="skel img" />
          <div className="skel line" />
          <div className="skel line s" />
        </div>
      ))}
    </>
  );
}
