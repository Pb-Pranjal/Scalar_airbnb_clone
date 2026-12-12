"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import type { ListingInput } from "@/lib/types";
import ListingForm from "@/components/ListingForm";

export default function EditListing() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ready, user, toast } = useApp();
  const [initial, setInitial] = useState<ListingInput | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    api.listing(id).then((l) => {
      if (user && l.host_id !== user.id) { setError("You can only edit your own listings."); return; }
      setInitial({
        title: l.title, description: l.description, property_type: l.property_type, category: l.category,
        city: l.city, state: l.state, country: l.country, lat: l.lat, lng: l.lng,
        price_per_night: l.price_per_night, cleaning_fee: l.cleaning_fee, max_guests: l.max_guests,
        bedrooms: l.bedrooms, beds: l.beds, bathrooms: l.bathrooms,
        photos: l.photos, amenities: l.amenities.map((a) => a.name),
      });
    }).catch((e: Error) => setError(e.message));
  }, [id, ready, user]);

  if (error) return <div className="soon"><div className="big">🔒</div><h1>{error}</h1><Link href="/host" className="btn btn-dark">Back to hosting</Link></div>;
  if (!initial) return <div className="narrow"><div className="skel" style={{ height: 400, marginTop: 48 }} /></div>;

  return (
    <div className="container wiz-page">
      <ListingForm
        initial={initial}
        submitLabel="Save changes"
        isEdit
        onSubmit={async (v) => {
          await api.updateListing(Number(id), v);
          toast("Listing updated");
          router.push("/host");
        }}
      />
    </div>
  );
}
