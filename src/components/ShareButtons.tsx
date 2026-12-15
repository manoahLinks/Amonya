"use client";

import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/** One share button: the phone's share sheet where available, otherwise WhatsApp. */
export function ShareButton({ url, text }: { url: string; text: string }) {
  const canShare = useSyncExternalStore(noop, () => "share" in navigator, () => false);
  const [busy, setBusy] = useState(false);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

  if (!canShare) {
    return (
      <a className="btn btn-secondary" href={whatsapp} target="_blank" rel="noopener noreferrer">
        Share on WhatsApp
      </a>
    );
  }
  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await navigator.share({ title: text, text, url }).catch(() => {});
        setBusy(false);
      }}
    >
      Share
    </button>
  );
}
