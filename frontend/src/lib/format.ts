const pad = (n: number) => String(n).padStart(2, "0");

export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseIso = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const todayIso = () => toIso(new Date());

export const addDays = (s: string, n: number) => {
  const d = parseIso(s);
  d.setDate(d.getDate() + n);
  return toIso(d);
};

export const nightsBetween = (a: string, b: string) =>
  Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 86_400_000);

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export const fmtShort = (s: string) =>
  parseIso(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export const fmtLong = (s: string) =>
  parseIso(s).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export const fmtMonthYear = (s: string) =>
  parseIso(s.slice(0, 10)).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export const fmtRange = (a: string, b: string) => {
  const A = parseIso(a);
  const B = parseIso(b);
  const same = A.getMonth() === B.getMonth() && A.getFullYear() === B.getFullYear();
  return same
    ? `${A.getDate()} – ${B.getDate()} ${B.toLocaleDateString("en-IN", { month: "short" })}`
    : `${fmtShort(a)} – ${fmtShort(b)}`;
};

export const rating = (n: number) => (n > 0 ? n.toFixed(2).replace(/0$/, "") : "New");

export const locationLabel = (c: { city: string; state: string; country: string }) =>
  `${c.city}, ${c.country === "India" ? c.state || c.country : c.country}`;
