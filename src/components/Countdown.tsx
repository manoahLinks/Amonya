"use client";

import { useEffect, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), mins: Math.floor((s % 3600) / 60), secs: s % 60 };
}

/**
 * Live countdown to the voting deadline, ticking every second. Designed to sit on the green hero.
 * Shows a "Last day to vote" tag in the final 24 hours.
 * Renders "--" until mounted so server and client markup match.
 */
export function Countdown({ closesAt }: { closesAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);

  const left = now === null ? null : new Date(closesAt).getTime() - now;
  if (left !== null && left <= 0) return <p className="text-lg font-semibold">Voting has closed.</p>;

  const t = left === null ? null : split(left);
  const lastDay = left !== null && left < 24 * 3600 * 1000;
  const units: [string, string][] = [
    [t ? String(t.days) : "--", t?.days === 1 ? "day" : "days"],
    [t ? pad(t.hours) : "--", "hours"],
    [t ? pad(t.mins) : "--", "mins"],
    [t ? pad(t.secs) : "--", "secs"],
  ];

  return (
    <div>
      <p className="flex items-center gap-2 text-sm text-white/80">
        Voting closes in
        {lastDay && <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">Last day to vote</span>}
      </p>
      {/* Screen readers get a once-a-minute summary rather than a per-second ticker. */}
      <p className="sr-only" aria-live="polite">
        {t && t.secs === 0 ? `${t.days} days, ${t.hours} hours and ${t.mins} minutes left to vote` : ""}
      </p>
      <div aria-hidden className="mt-2 grid max-w-[22rem] grid-cols-4 gap-2 sm:flex sm:max-w-none sm:gap-3">
        {units.map(([value, label]) => (
          <div key={label} className="rounded-xl bg-white/10 py-2.5 text-center ring-1 ring-white/15 sm:w-20">
            <div className="font-display text-[clamp(1.5rem,8vw,2rem)] font-semibold leading-none tabular-nums sm:text-[2.5rem]">{value}</div>
            <div className="mt-1 text-xs text-white/70">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
