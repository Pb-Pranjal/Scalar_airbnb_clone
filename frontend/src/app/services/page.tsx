import Link from "next/link";

export default function ServicesPage() {
  return (
    <div className="soon">
      <div className="big">🛎️</div>
      <h1>Airbnb Services — Coming soon</h1>
      <p className="muted">Private chefs, wellness treatments, and concierge add-ons will be available soon.</p>
      <Link href="/" className="btn btn-dark" style={{ marginTop: 16 }}>Explore stays</Link>
    </div>
  );
}
