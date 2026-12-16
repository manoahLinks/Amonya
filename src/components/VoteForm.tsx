"use client";

import { useId, useState } from "react";
import { MAX_VOTES_PER_ORDER, VOTE_PRICE_NAIRA, formatNaira } from "@/lib/config";

const QUICK_PICKS = [5, 10, 20, 50];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FALLBACK_ERROR = "Payment couldn't start. Check your connection and try again.";

export function VoteForm({ contestantId }: { contestantId: string }) {
  const [votesText, setVotesText] = useState("5");
  const [email, setEmail] = useState("");
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const votesId = useId();
  const emailId = useId();

  const votes = Number(votesText);
  const votesValid = Number.isInteger(votes) && votes >= 1 && votes <= MAX_VOTES_PER_ORDER;
  const emailValid = EMAIL_RE.test(email.trim());
  const total = votesValid ? votes * VOTE_PRICE_NAIRA : 0;

  const step = (delta: number) =>
    setVotesText(String(Math.min(MAX_VOTES_PER_ORDER, Math.max(1, (votesValid ? votes : 0) + delta))));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTriedSubmit(true);
    if (!votesValid || !emailValid) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contestantId, votes, email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.authorizationUrl) throw new Error(data.error ?? FALLBACK_ERROR);
      window.location.assign(data.authorizationUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : FALLBACK_ERROR);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card space-y-5 rounded-2xl p-4 sm:space-y-6 sm:p-6">
      <div>
        <label htmlFor={votesId} className="block font-semibold">
          Number of votes
        </label>
        <div className="mt-2 flex items-stretch gap-2">
          <button type="button" onClick={() => step(-1)} disabled={submitting || votes <= 1}
            className="btn btn-secondary w-14 shrink-0 rounded-xl px-0 text-2xl disabled:opacity-40" aria-label="One vote fewer">
            −
          </button>
          <input
            id={votesId}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            aria-invalid={!votesValid}
            value={votesText}
            onChange={(e) => setVotesText(e.target.value.replace(/\D/g, "").slice(0, 5))}
            className="input text-center text-2xl font-bold tabular-nums"
          />
          <button type="button" onClick={() => step(1)} disabled={submitting || votes >= MAX_VOTES_PER_ORDER}
            className="btn btn-secondary w-14 shrink-0 rounded-xl px-0 text-2xl disabled:opacity-40" aria-label="One vote more">
            +
          </button>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {QUICK_PICKS.map((q) => (
            <button
              key={q}
              type="button"
              aria-pressed={votes === q}
              onClick={() => setVotesText(String(q))}
              className={`min-h-11 rounded-full border text-sm font-medium tabular-nums transition-colors ${
                votes === q ? "border-brand bg-brand text-white" : "border-line-strong hover:border-brand hover:text-brand"
              }`}
            >
              {q}
            </button>
          ))}
        </div>
        {!votesValid && (
          <p className="mt-2 text-sm text-accent">Enter a number from 1 to {MAX_VOTES_PER_ORDER.toLocaleString()}.</p>
        )}
      </div>

      <div>
        <label htmlFor={emailId} className="block font-semibold">
          Your email <span className="font-normal text-muted">(for your receipt)</span>
        </label>
        <input
          id={emailId}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={triedSubmit && !emailValid}
          className="input mt-2"
        />
        {triedSubmit && !emailValid && (
          <p className="mt-1.5 text-sm text-accent">
            {email.trim() ? "Check your email address, for example ada@gmail.com." : "Enter your email address."}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
          {error}
        </p>
      )}

      <button type="submit" disabled={!votesValid || submitting} className="btn btn-primary min-h-14 w-full text-lg">
        {submitting ? (
          <>
            <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Opening Paystack…
          </>
        ) : (
          `Pay ${formatNaira(total)}`
        )}
      </button>
    </form>
  );
}
