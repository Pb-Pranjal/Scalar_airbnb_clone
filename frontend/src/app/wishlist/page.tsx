"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import type { Card } from "@/lib/types";
import ListingCard, { CardSkeletons } from "@/components/ListingCard";

export default function WishlistPage() {
  const { ready, user, toast, isWished } = useApp();
  const [cards, setCards] = useState<Card[] | null>(null);

  useEffect(() => {
    if (!ready) return;
    api.wishlist().then(setCards).catch((e: Error) => { setCards([]); toast(e.message, "error"); });
  }, [ready, user?.id, toast]);

  const visible = useMemo(
    () => (cards ?? []).filter((c) => isWished({ ...c, wishlisted: true })),
    [cards, isWished],
  );

  return (
    <div className="container page">
      <h1>Wishlists</h1>
      <p className="muted">Tap the heart on any stay to save it here or remove it from your wishlists.</p>
      {cards === null ? <div className="grid"><CardSkeletons n={4} /></div> : visible.length === 0 ? (
        <div className="empty">
          <h2>Create your first wishlist</h2>
          <p className="muted">As you search, click the heart icon to save your favourite places.</p>
          <Link href="/" className="btn btn-dark">Start exploring</Link>
        </div>
      ) : (
        <div className="grid">{visible.map((c) => <ListingCard key={c.id} card={{ ...c, wishlisted: true }} />)}</div>
      )}
    </div>
  );
}
