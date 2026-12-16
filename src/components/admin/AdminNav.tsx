"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const NAV = [
  ["/admin", "Dashboard"],
  ["/admin/leaderboard", "Leaderboard"],
  ["/admin/contestants", "Contestants"],
  ["/admin/payments", "Payments"],
  ["/admin/settings", "Settings"],
] as const;

/**
 * On phones the tabs sit in their own full-width row that scrolls sideways; the current
 * tab is scrolled into view so it is never hidden off the edge. On larger screens it is a plain row.
 */
export function AdminNav() {
  const path = usePathname();
  const activeRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [path]);

  return (
    <nav
      aria-label="Admin"
      className="scrollbar-none -mx-5 flex gap-1 overflow-x-auto px-5 text-sm sm:mx-0 sm:px-0"
    >
      {NAV.map(([href, label]) => {
        const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            ref={active ? activeRef : undefined}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 font-medium ${
              active ? "bg-brand-soft text-brand" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
