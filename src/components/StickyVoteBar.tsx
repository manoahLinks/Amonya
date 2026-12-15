"use client";

import { useEffect, useState } from "react";

/** Phone-only bar that jumps to the vote form; hides while the form is on screen. */
export function StickyVoteBar({ targetId, label }: { targetId: string; label: string }) {
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting || entry.boundingClientRect.top < 0), {
      threshold: 0.05,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform md:hidden ${
        hidden ? "translate-y-full" : "translate-y-0"
      }`}
      aria-hidden={hidden}
    >
      <a href={`#${targetId}`} tabIndex={hidden ? -1 : 0} className="btn btn-primary w-full">
        {label}
      </a>
    </div>
  );
}
