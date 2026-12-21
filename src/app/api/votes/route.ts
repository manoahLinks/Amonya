import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { MAX_VOTES_PER_ORDER, VOTE_PRICE_NAIRA, siteUrl } from "@/lib/config";
import { initializeTransaction } from "@/lib/paystack";
import { getSettings, getVotingState } from "@/lib/settings";
import { newReference } from "@/lib/votes";

const Body = z.object({
  contestantId: z.string().min(1),
  votes: z.number().int().min(1).max(MAX_VOTES_PER_ORDER),
  email: z.email().max(200),
  name: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the number of votes and your email." }, { status: 400 });
  }
  const { contestantId, votes, email, name, phone } = parsed.data;

  const voting = await getVotingState();
  if (!voting.open) return NextResponse.json({ error: voting.reason }, { status: 403 });

  const contestant = await db.contestant.findFirst({
    where: { id: contestantId, active: true },
    select: { id: true, name: true, category: true, number: true },
  });
  if (!contestant) return NextResponse.json({ error: "Contestant not found." }, { status: 404 });

  const amountKobo = votes * VOTE_PRICE_NAIRA * 100;
  const reference = newReference();
  const { subaccountCode } = await getSettings();

  await db.voteOrder.create({
    data: {
      reference,
      contestantId,
      votes,
      amountKobo,
      email: email.toLowerCase(),
      name: name || null,
      phone: phone || null,
    },
  });

  try {
    const tx = await initializeTransaction({
      email,
      amountKobo,
      reference,
      subaccountCode,
      callbackUrl: `${siteUrl()}/vote/complete`,
      metadata: {
        contestant_id: contestant.id,
        contestant: `${contestant.category} #${contestant.number} ${contestant.name}`,
        votes,
      },
    });
    return NextResponse.json({ authorizationUrl: tx.authorization_url, reference });
  } catch (err) {
    console.error("[votes] initialize failed", err);
    await db.voteOrder.update({ where: { reference }, data: { status: "FAILED" } });
    return NextResponse.json(
      { error: "We couldn't start the payment. Please try again." },
      { status: 502 },
    );
  }
}
