"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { ContestantPhoto } from "./ContestantPhoto";

export type BrowserContestant = { id: string; name: string; number: number; hasPhoto: boolean; version: number };
type Category = "MR" | "MISS";

const LABEL: Record<Category, string> = { MR: "Mr Amo", MISS: "Miss Amo" };

/** Search only appears once a category is long enough to need it. */
const SEARCH_FROM = 9;

function matches(c: BrowserContestant, q: string) {
  const query = q.trim().toLowerCase().replace(/^(no\.?|number|#)\s*/, "");
  if (!query) return true;
  if (/^\d+$/.test(query)) return String(c.number) === query;
  return c.name.toLowerCase().includes(query);
}

export function ContestantBrowser({
  contestants,
  initialCategory,
}: {
  contestants: Record<Category, BrowserContestant[]>;
  initialCategory: Category;
}) {
  const [category, setCategory] = useState<Category>(initialCategory);
  const [query, setQuery] = useState("");
  const searchId = useId();

  const list = useMemo(() => contestants[category].filter((c) => matches(c, query)), [contestants, category, query]);

  function choose(cat: Category) {
    setCategory(cat);
    const url = new URL(window.location.href);
    url.searchParams.set("c", cat.toLowerCase());
    window.history.replaceState(null, "", url);
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Category" className="grid grid-cols-2 rounded-full bg-mist p-1 sm:inline-grid sm:self-start">
          {(["MR", "MISS"] as const).map((cat) => (
            <button
              key={cat}
              role="tab"
              type="button"
              aria-selected={category === cat}
              aria-controls="contestant-grid"
              onClick={() => choose(cat)}
              className={`min-h-11 whitespace-nowrap rounded-full px-3 font-semibold transition-colors sm:px-6 ${
                category === cat ? "bg-brand text-white" : "text-muted hover:text-ink"
              }`}
            >
              {LABEL[cat]} <span className={category === cat ? "text-white/75" : "text-muted/80"}>{contestants[cat].length}</span>
            </button>
          ))}
        </div>

        {contestants[category].length >= SEARCH_FROM && (
        <div className="relative sm:w-72">
          <label htmlFor={searchId} className="sr-only">Find a contestant by name or number</label>
          <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted">
            <path fill="currentColor" d="M8.5 3a5.5 5.5 0 0 1 4.38 8.83l3.65 3.64-1.06 1.06-3.64-3.65A5.5 5.5 0 1 1 8.5 3Zm0 1.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
          </svg>
          <input
            id={searchId}
            type="search"
            inputMode="search"
            autoComplete="off"
            placeholder="Name or number"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input min-h-11 rounded-full pl-10 pr-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink"
            >
              <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4"><path fill="currentColor" d="M5.3 4.2 10 8.94l4.7-4.73 1.06 1.06L11.06 10l4.7 4.7-1.06 1.06L10 11.06l-4.7 4.7-1.06-1.06L8.94 10l-4.7-4.7z" /></svg>
            </button>
          )}
        </div>
        )}
      </div>

      <div id="contestant-grid" role="tabpanel" aria-label={LABEL[category]} className="mt-6">
        {contestants[category].length === 0 ? (
          <p className="py-16 text-center text-muted">{LABEL[category]} contestants will appear here once they are announced.</p>
        ) : list.length === 0 ? (
          <p className="py-16 text-center text-muted">
            No {LABEL[category]} contestant matches “{query.trim()}”. Try a first name or a contestant number.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 sm:gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {list.map((c, i) => (
              <li key={c.id}>
                <Link href={`/contestants/${c.id}`} className="group block rounded-xl">
                  <div className="relative overflow-hidden rounded-xl">
                    <ContestantPhoto
                      id={c.id}
                      name={c.name}
                      hasPhoto={c.hasPhoto}
                      version={c.version}
                      priority={i < 4}
                      className="aspect-[4/5] w-full"
                    />
                    <span className="sash" aria-hidden>No. {c.number}</span>
                  </div>
                  <h3 className="mt-2.5 line-clamp-2 font-display text-[1.0625rem] font-semibold leading-snug text-ink sm:mt-3 sm:text-lg">
                    {c.name}
                    <span className="sr-only">, {LABEL[category]} number {c.number}</span>
                  </h3>
                  <span className="btn btn-primary mt-2 w-full group-hover:bg-brand-strong">Vote</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
