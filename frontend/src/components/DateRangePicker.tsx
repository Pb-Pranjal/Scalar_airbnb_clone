"use client";

import { useMemo, useState } from "react";
import type { Range } from "@/lib/types";
import { addDays, fmtLong, nightsBetween, parseIso, toIso, todayIso } from "@/lib/format";
import { ChevronIcon } from "./ui";

interface Props {
  checkIn: string;
  checkOut: string;
  booked?: Range[];
  maxNights?: number;
  months?: number;
  onChange: (checkIn: string, checkOut: string) => void;
}

const DOW = ["S", "M", "T", "W", "T", "F", "S"];

export default function DateRangePicker({ checkIn, checkOut, booked = [], maxNights = 30, months = 2, onChange }: Props) {
  const today = todayIso();
  const [cursor, setCursor] = useState(() => {
    const d = checkIn ? parseIso(checkIn) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [hover, setHover] = useState("");

  // A night is occupied when it falls in [check_in, check_out) of a booking; check-out day itself stays free.
  const busy = (d: string) => booked.some((r) => d >= r.check_in && d < r.check_out);
  const rangeFree = (s: string, e: string) => !booked.some((r) => r.check_in < e && r.check_out > s);
  const canStart = (d: string) => d >= today && !busy(d);
  const selectingEnd = !!checkIn && !checkOut;
  const canEnd = (d: string) =>
    selectingEnd && d > checkIn && nightsBetween(checkIn, d) <= maxNights && rangeFree(checkIn, d);

  const click = (d: string) => {
    if (canEnd(d)) onChange(checkIn, d);
    else if (canStart(d)) onChange(d, "");
  };

  const monthsToShow = useMemo(
    () => Array.from({ length: months }, (_, i) => new Date(cursor.getFullYear(), cursor.getMonth() + i, 1)),
    [cursor, months],
  );
  const prevDisabled = cursor <= new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const preview = selectingEnd && hover && canEnd(hover) ? hover : checkOut;

  return (
    <div className="dp">
      <div className="dp-months">
        <button type="button" className="dp-nav prev" disabled={prevDisabled} aria-label="Previous month"
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronIcon dir="left" size={13} /></button>
        <button type="button" className="dp-nav next" aria-label="Next month"
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronIcon dir="right" size={13} /></button>
        {monthsToShow.map((m) => {
          const y = m.getFullYear();
          const mo = m.getMonth();
          const first = new Date(y, mo, 1).getDay();
          const days = new Date(y, mo + 1, 0).getDate();
          const cells: (string | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => toIso(new Date(y, mo, i + 1)))];
          return (
            <div className="dp-month" key={`${y}-${mo}`}>
              <div className="dp-title">{m.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</div>
              <div className="dp-grid">
                {DOW.map((d, i) => <div className="dp-dow" key={i}>{d}</div>)}
                {cells.map((d, i) => {
                  if (!d) return <div className="dp-cell empty" key={`e${i}`} />;
                  const disabled = selectingEnd ? !(canStart(d) || canEnd(d)) : !canStart(d);
                  const isStart = d === checkIn;
                  const isEnd = d === preview && !!preview;
                  const inRange = !!checkIn && !!preview && d > checkIn && d < preview;
                  const cls = [
                    "dp-cell",
                    disabled ? "off" : "",
                    d === today ? "today" : "",
                    isStart || isEnd ? "sel" : "",
                    isStart ? "start" : "", isEnd ? "end" : "",
                    (isStart || isEnd) && checkIn && preview ? "has-range" : "",
                    inRange ? "mid" : "",
                  ].join(" ");
                  return (
                    <div className={cls} key={d}>
                      <button type="button" className="d" disabled={disabled} onClick={() => click(d)}
                        onMouseEnter={() => setHover(d)} onMouseLeave={() => setHover("")}
                        aria-label={fmtLong(d)}>
                        {Number(d.slice(8))}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="dp-foot">
        <span className="muted">
          {checkIn && checkOut
            ? `${nightsBetween(checkIn, checkOut)} night${nightsBetween(checkIn, checkOut) > 1 ? "s" : ""}`
            : checkIn ? "Select your check-out date" : "Select your check-in date"}
        </span>
        <button type="button" className="link" onClick={() => onChange("", "")} disabled={!checkIn}>Clear dates</button>
      </div>
    </div>
  );
}

export { addDays };
