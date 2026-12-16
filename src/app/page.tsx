import { existsSync } from "node:fs";
import path from "node:path";
import { ContestantBrowser, type BrowserContestant } from "@/components/ContestantBrowser";
import { Countdown } from "@/components/Countdown";
import { HeroFlag } from "@/components/HeroFlag";
import { VOTE_PRICE_NAIRA, formatNaira } from "@/lib/config";
import { listContestants } from "@/lib/queries";
import { getVotingState } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** Drop an event photo at public/hero.jpg and it appears behind the hero, tinted green. */
const HERO_IMAGE = existsSync(path.join(process.cwd(), "public", "hero.jpg")) ? "/hero.jpg" : null;

type Row = Awaited<ReturnType<typeof listContestants>>[number];
const toBrowser = (c: Row): BrowserContestant => ({
  id: c.id,
  name: c.name,
  number: c.number,
  hasPhoto: c.hasPhoto,
  version: c.updatedAt.getTime(),
});

export default async function Home({ searchParams }: PageProps<"/">) {
  const { c } = await searchParams;
  const [mr, miss, voting] = await Promise.all([listContestants("MR"), listContestants("MISS"), getVotingState()]);

  return (
    <>
      <section className="hero-band relative overflow-hidden text-white">
        {HERO_IMAGE && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={HERO_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-[#075c2e]/80" />
          </>
        )}
        <HeroFlag />
        <div className="relative mx-auto max-w-6xl px-5 pb-8 pt-9 sm:pb-14 sm:pt-16">
          <h1 className="max-w-[11ch] font-display text-[clamp(2.25rem,11vw,2.75rem)] font-semibold leading-[1.02] sm:text-[4.5rem]">
            Mr &amp; Miss Amo 2026
          </h1>
          <p className="mt-3 max-w-[34ch] text-base text-white/85 sm:mt-4 sm:text-lg">
            Vote for your favourite. {formatNaira(VOTE_PRICE_NAIRA)} per vote, as many times as you like.
          </p>
          <div className="mt-6 sm:mt-8">
            {voting.open && voting.closesAt ? (
              <Countdown closesAt={voting.closesAt.toISOString()} />
            ) : !voting.open ? (
              <p className="text-lg font-semibold">{voting.reason}</p>
            ) : null}
          </div>
        </div>
      </section>

      <section id="contestants" aria-label="Contestants" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-6 sm:px-5 sm:py-12">
        <ContestantBrowser
          contestants={{ MR: mr.map(toBrowser), MISS: miss.map(toBrowser) }}
          initialCategory={c === "miss" ? "MISS" : "MR"}
        />
      </section>
    </>
  );
}
