"use client";

import { useState, useTransition } from "react";
import { checkPayoutAccount, removePayoutAccount, savePayoutAccount } from "@/app/admin/actions";

type Props = {
  banks: { name: string; code: string }[];
  mainPercent: number;
  current: { bank: string | null; name: string | null; last4: string | null } | null;
};

export function PayoutForm({ banks, mainPercent, current }: Props) {
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"enter" | "confirm" | "remove">("enter");
  const [accountName, setAccountName] = useState("");
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [pending, startTransition] = useTransition();

  function reset(ok?: string) {
    setStep("enter");
    setBankCode("");
    setAccountNumber("");
    setPassword("");
    setMessage({ ok });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage({});
    startTransition(async () => {
      try {
        if (step === "enter") {
          const r = await checkPayoutAccount(bankCode, accountNumber);
          if (r.error !== undefined) return setMessage({ error: r.error });
          setAccountName(r.accountName ?? "");
          setStep("confirm");
          return;
        }
        const r =
          step === "confirm"
            ? await savePayoutAccount(bankCode, accountNumber, password)
            : await removePayoutAccount(password);
        if (r.error !== undefined) return setMessage({ error: r.error });
        reset(
          step === "confirm"
            ? "Payout account saved. Now verify it on the Subaccounts page in Paystack, or the first payout will be held."
            : "Payout account removed. New payments go to the main account.",
        );
      } catch {
        setMessage({ error: "Something went wrong. Refresh the page to see the current payout account." });
      }
    });
  }

  return (
    <form onSubmit={submit} className="card space-y-5 rounded-2xl p-5 sm:p-6">
      <div>
        {current ? (
          <>
            <p className="font-semibold">{current.name}</p>
            <p className="text-sm text-muted">
              {current.bank ?? "Bank account"} ending in {current.last4}
            </p>
          </>
        ) : (
          <p>No payout account yet. All payments go to the main Paystack account.</p>
        )}
        <p className="mt-2 text-sm text-muted">
          The payout account gets {100 - mainPercent}% of each new payment, minus Paystack&apos;s fee. The main account
          keeps {mainPercent}%. Earlier payments aren&apos;t moved.
        </p>
      </div>

      {step === "enter" &&
        (banks.length === 0 ? (
          <p className="text-sm text-accent">We couldn&apos;t load the list of banks from Paystack. Refresh to try again.</p>
        ) : (
          <>
            <div>
              <label htmlFor="payout-bank" className="mb-1.5 block">{current ? "New bank" : "Bank"}</label>
              <select id="payout-bank" required value={bankCode} onChange={(e) => setBankCode(e.target.value)} className="input">
                <option value="">Choose a bank</option>
                {banks.map((b) => (
                  <option key={b.code} value={b.code}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="payout-number" className="mb-1.5 block">Account number</label>
              <input
                id="payout-number"
                required
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                className="input"
              />
            </div>
          </>
        ))}

      {step === "confirm" && (
        <p>
          Send new payments to <strong>{accountName}</strong>, {banks.find((b) => b.code === bankCode)?.name},{" "}
          {accountNumber}?
        </p>
      )}
      {step === "remove" && <p>Remove this account and send all new payments to the main account?</p>}

      {step !== "enter" && (
        <div>
          <label htmlFor="payout-password" className="mb-1.5 block">Admin password</label>
          <input
            id="payout-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </div>
      )}

      <div aria-live="polite">
        {message.error && <p className="text-sm text-accent">{message.error}</p>}
        {message.ok && <p className="text-sm text-brand">{message.ok}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {(step !== "enter" || banks.length > 0) && (
          <button disabled={pending} className="btn btn-primary w-full sm:w-auto">
            {pending ? "Please wait…" : { enter: "Check account", confirm: "Save payout account", remove: "Remove account" }[step]}
          </button>
        )}
        {step !== "enter" && (
          <button type="button" disabled={pending} onClick={() => reset()} className="min-h-11 px-2 text-sm text-muted">
            Cancel
          </button>
        )}
        {step === "enter" && current && (
          <button
            type="button"
            disabled={pending}
            onClick={() => { setMessage({}); setStep("remove"); }}
            className="min-h-11 px-2 text-sm text-muted hover:text-accent"
          >
            Remove payout account
          </button>
        )}
      </div>
    </form>
  );
}
