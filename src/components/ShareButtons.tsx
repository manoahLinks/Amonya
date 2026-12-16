"use client";

import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};

const ShareIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4">
    <path fill="currentColor" d="M10 2.5 14 6.5l-1.06 1.06-2.19-2.19V12h-1.5V5.37L7.06 7.56 6 6.5zM4 10h1.5v5.5h9V10H16v7H4z" />
  </svg>
);

/** One share button: the phone's share sheet where available, otherwise WhatsApp. */
export function ShareButton({ url, text }: { url: string; text: string }) {
  const canShare = useSyncExternalStore(noop, () => "share" in navigator, () => false);
  const [busy, setBusy] = useState(false);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

  if (!canShare) {
    return (
      <a className="btn btn-secondary w-full sm:w-auto" href={whatsapp} target="_blank" rel="noopener noreferrer">
        <ShareIcon />
        Share on WhatsApp
      </a>
    );
  }
  return (
    <button
      type="button"
      className="btn btn-secondary w-full sm:w-auto"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await navigator.share({ title: text, text, url }).catch(() => {});
        setBusy(false);
      }}
    >
      <ShareIcon />
      Share
    </button>
  );
}
