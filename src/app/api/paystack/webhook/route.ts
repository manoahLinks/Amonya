import { NextResponse } from "next/server";
import { isValidWebhookSignature } from "@/lib/paystack";
import { settleOrder } from "@/lib/votes";

export async function POST(request: Request) {
  const raw = await request.text();
  if (!isValidWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return new NextResponse("invalid signature", { status: 401 });
  }

  const event = JSON.parse(raw) as { event: string; data?: { reference?: string } };
  if (event.event === "charge.success" && event.data?.reference) {
    try {
      // settleOrder re-verifies with Paystack's API before counting anything.
      const result = await settleOrder(event.data.reference);
      if (result.state === "not_found") {
        console.warn(`[webhook] unknown reference ${event.data.reference}`);
      }
    } catch (err) {
      console.error("[webhook] settle failed", err);
      // Non-2xx makes Paystack retry later.
      return new NextResponse("retry", { status: 500 });
    }
  }
  return new NextResponse("ok", { status: 200 });
}
