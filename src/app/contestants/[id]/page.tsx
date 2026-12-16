import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContestantPhoto } from "@/components/ContestantPhoto";
import { ShareButton } from "@/components/ShareButtons";
import { StickyVoteBar } from "@/components/StickyVoteBar";
import { VoteForm } from "@/components/VoteForm";
import { CATEGORY_LABEL, EVENT_NAME, VOTE_PRICE_NAIRA, formatNaira, siteUrl } from "@/lib/config";
import { db } from "@/lib/db";
import { publicContestantSelect } from "@/lib/queries";
import { getVotingState } from "@/lib/settings";

export const dynamic = "force-dynamic";

function getContestant(id: string) {
  return db.contestant.findFirst({ where: { id, active: true }, select: publicContestantSelect });
}

export async function generateMetadata({ params }: PageProps<"/contestants/[id]">): Promise<Metadata> {
  const ct = await getContestant((await params).id);
  if (!ct) return {};
  const title = `Vote ${ct.name}, ${CATEGORY_LABEL[ct.category]} No. ${ct.number}`;
  const description = `Support ${ct.name} in ${EVENT_NAME}. Each vote is ${formatNaira(VOTE_PRICE_NAIRA)}.`;
  const images = ct.hasPhoto
    ? [{ url: `/api/photos/${ct.id}?v=${ct.updatedAt.getTime()}&format=jpg`, width: 1000, height: 1250, alt: ct.name }]
    : undefined;
  return {
    title,
    description,
    openGraph: { title, description, images },
    twitter: { card: ct.hasPhoto ? "summary_large_image" : "summary", title, description },
  };
}

export default async function ContestantPage({ params }: PageProps<"/contestants/[id]">) {
  const { id } = await params;
  const [ct, voting] = await Promise.all([getContestant(id), getVotingState()]);
  if (!ct) notFound();

  const firstName = ct.name.split(" ")[0];

  return (
    <div className="mx-auto max-w-5xl px-5 pb-28 pt-2 sm:pt-8 md:pb-16">
      <Link
        href={`/?c=${ct.category.toLowerCase()}#contestants`}
        className="-ml-1 inline-flex min-h-11 items-center gap-1 pl-1 pr-3 text-sm text-muted hover:text-ink"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4"><path fill="currentColor" d="M12.7 4.3 7 10l5.7 5.7-1.06 1.06L4.88 10l6.76-6.76z" /></svg>
        Back
      </Link>

      <div className="mt-1 grid gap-6 md:mt-2 md:grid-cols-2 md:gap-12">
        <div className="md:sticky md:top-24 md:self-start">
          <div className="relative mx-auto w-full max-w-[min(100%,calc(50svh*0.8))] overflow-hidden rounded-2xl md:max-w-none">
            <ContestantPhoto id={ct.id} name={ct.name} hasPhoto={ct.hasPhoto} version={ct.updatedAt} priority className="aspect-[4/5] w-full" />
            <span className="sash sash-lg" aria-hidden>No. {ct.number}</span>
          </div>
        </div>

        <div className="min-w-0">
          <h1 className="font-display text-[clamp(1.875rem,9vw,2.25rem)] font-semibold leading-tight sm:text-[2.75rem]">{ct.name}</h1>
          {ct.bio && <p className="mt-2 max-w-[60ch] whitespace-pre-line text-ink/80 sm:mt-3">{ct.bio}</p>}

          <div id="vote" className="mt-5 scroll-mt-20 sm:mt-6">
            {voting.open ? (
              <VoteForm contestantId={ct.id} />
            ) : (
              <p className="rounded-xl bg-mist p-5 text-muted">{voting.reason}</p>
            )}
          </div>

          <div className="mt-4 sm:mt-6">
            <ShareButton url={`${siteUrl()}/contestants/${ct.id}`} text={`Vote for ${ct.name} (No. ${ct.number}) in ${EVENT_NAME}`} />
          </div>
        </div>
      </div>

      {voting.open && <StickyVoteBar targetId="vote" label={`Vote for ${firstName}`} />}
    </div>
  );
}
