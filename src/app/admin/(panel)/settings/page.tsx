import { SettingsForm } from "@/components/admin/SettingsForm";
import { PayoutForm } from "@/components/admin/PayoutForm";
import { MAIN_ACCOUNT_PERCENT } from "@/lib/config";
import { listBanks } from "@/lib/paystack";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Settings" };

/** Date -> "YYYY-MM-DDTHH:mm" in Lagos time (UTC+1) for a datetime-local input. */
function toLagosInput(d: Date | null) {
  return d ? new Date(d.getTime() + 3600_000).toISOString().slice(0, 16) : "";
}

export default async function SettingsPage() {
  const [s, banks] = await Promise.all([
    getSettings(),
    listBanks().catch((err) => {
      console.error("[admin] could not load banks", err);
      return [];
    }),
  ]);
  return (
    <div className="max-w-lg">
      <h1 className="mb-6 font-display text-2xl font-semibold">Settings</h1>
      <SettingsForm votingOpen={s.votingOpen} closesAt={toLagosInput(s.closesAt)} />
      <h2 className="mb-4 mt-10 font-display text-xl font-semibold">Payout account</h2>
      <PayoutForm
        banks={banks}
        mainPercent={MAIN_ACCOUNT_PERCENT}
        current={s.subaccountCode ? { bank: s.payoutBank, name: s.payoutName, last4: s.payoutLast4 } : null}
      />
    </div>
  );
}
