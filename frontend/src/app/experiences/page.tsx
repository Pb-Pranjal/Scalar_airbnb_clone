import Link from "next/link";

export default function ExperiencesPage() {
  return (
    <div className="soon">
      <div className="big">🎈</div>
      <h1>Airbnb Experiences — Coming soon</h1>
      <p className="muted">Host-led tours, workshops, and local activities are on the way.</p>
      <Link href="/" className="btn btn-dark" style={{ marginTop: 16 }}>Explore stays</Link>
    </div>
  );
}
