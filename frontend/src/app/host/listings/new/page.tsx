"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import ListingForm, { EMPTY_LISTING } from "@/components/ListingForm";

export default function NewListing() {
  const router = useRouter();
  const { ready, user, toast } = useApp();

  if (ready && user && !user.is_host) {
    return (
      <div className="soon">
        <div className="big">🏡</div>
        <h1>Switch to a host account</h1>
        <p className="muted">Guests can’t create listings. Use the account menu to switch to a demo host.</p>
        <Link href="/host" className="btn btn-dark">Go to hosting</Link>
      </div>
    );
  }

  return (
    <div className="container wiz-page">
      <ListingForm
        initial={EMPTY_LISTING}
        submitLabel="Publish listing"
        onSubmit={async (v) => {
          const created = await api.createListing(v);
          toast("Listing published!");
          router.push(`/listings/${created.id}`);
        }}
      />
    </div>
  );
}
