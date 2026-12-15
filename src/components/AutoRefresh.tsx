"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-renders the current server page every `seconds` so vote counts stay live. */
export function AutoRefresh({ seconds = 15, maxTimes = Infinity }: { seconds?: number; maxTimes?: number }) {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (++n > maxTimes) return clearInterval(t);
      router.refresh();
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds, maxTimes]);
  return null;
}
