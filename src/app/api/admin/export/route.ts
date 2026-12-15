import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

function csv(value: unknown) {
  const s = value == null ? "" : String(value);
  // Quote everything and neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });

  const orders = await db.voteOrder.findMany({
    where: { status: "PAID" },
    orderBy: { paidAt: "asc" },
    include: { contestant: { select: { name: true, category: true, number: true } } },
  });

  const header = ["Paid at", "Reference", "Category", "No.", "Contestant", "Votes", "Amount (NGN)", "Email", "Name", "Phone", "Channel"];
  const rows = orders.map((o) => [
    o.paidAt?.toISOString(),
    o.reference,
    o.contestant.category,
    o.contestant.number,
    o.contestant.name,
    o.votes,
    o.amountKobo / 100,
    o.email,
    o.name,
    o.phone,
    o.channel,
  ]);
  const body = [header, ...rows].map((r) => r.map(csv).join(",")).join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="amo-2026-payments-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
