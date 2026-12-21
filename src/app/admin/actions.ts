"use server";

import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { PaystackError, createSubaccount, listBanks, resolveAccount } from "@/lib/paystack";
import { settleOrder } from "@/lib/votes";

export type FormState = { error?: string; ok?: string } | undefined;

// ---------- auth ----------

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) return { error: "Wrong password." };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

// ---------- contestants ----------

const ContestantInput = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  category: z.enum(["MR", "MISS"]),
  number: z.coerce.number().int().min(1, "Number must be 1 or more").max(999),
  bio: z.string().trim().max(1500).default(""),
  active: z.boolean(),
});

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

async function processPhoto(file: File) {
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Photo must be under 10 MB.");
  if (!file.type.startsWith("image/")) throw new Error("Please upload an image file.");
  // Resize so voters on mobile data aren't downloading multi-megabyte photos.
  const data = await sharp(Buffer.from(await file.arrayBuffer()))
    .rotate()
    .resize({ width: 1000, height: 1250, fit: "cover", position: "attention" })
    .webp({ quality: 82 })
    .toBuffer();
  return { data, mimeType: "image/webp" };
}

export async function saveContestant(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "") || null;

  const parsed = ContestantInput.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    number: formData.get("number"),
    bio: formData.get("bio") ?? "",
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const input = parsed.data;

  const clash = await db.contestant.findFirst({
    where: { category: input.category, number: input.number, ...(id ? { NOT: { id } } : {}) },
    select: { name: true },
  });
  if (clash) return { error: `Number ${input.number} is already taken by ${clash.name} in this category.` };

  let photo: Awaited<ReturnType<typeof processPhoto>> | null = null;
  const file = formData.get("photo");
  if (file instanceof File && file.size > 0) {
    try {
      photo = await processPhoto(file);
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Could not read that photo." };
    }
  }

  const contestant = await db.$transaction(async (trx) => {
    const c = id
      ? await trx.contestant.update({ where: { id }, data: { ...input, ...(photo ? { hasPhoto: true } : {}) } })
      : await trx.contestant.create({ data: { ...input, hasPhoto: !!photo } });
    if (photo) {
      await trx.contestantPhoto.upsert({
        where: { contestantId: c.id },
        create: { contestantId: c.id, data: photo.data, mimeType: photo.mimeType },
        update: { data: photo.data, mimeType: photo.mimeType },
      });
    }
    return c;
  });

  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/contestants/${contestant.id}?created=1`);
  return { ok: "Saved." };
}

export async function deleteContestant(id: string) {
  await requireAdmin();
  const paid = await db.voteOrder.count({ where: { contestantId: id } });
  if (paid > 0) {
    // Keep the record so payment history stays intact; just hide it.
    await db.contestant.update({ where: { id }, data: { active: false } });
  } else {
    await db.contestant.delete({ where: { id } });
  }
  revalidatePath("/", "layout");
  redirect("/admin/contestants");
}

// ---------- payments ----------

export async function recheckOrder(reference: string) {
  await requireAdmin();
  try {
    await settleOrder(reference);
  } catch (err) {
    console.error("[admin] recheck failed", err);
  }
  revalidatePath("/admin/payments");
}

// ---------- settings ----------

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const closesRaw = String(formData.get("closesAt") ?? "").trim();
  // The admin enters Lagos time (WAT, UTC+1, no daylight saving).
  const closesAt = closesRaw ? new Date(`${closesRaw}:00+01:00`) : null;
  if (closesAt && Number.isNaN(closesAt.getTime())) return { error: "Invalid closing date." };

  await db.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      votingOpen: formData.get("votingOpen") === "on",
      closesAt,
    },
    update: {
      votingOpen: formData.get("votingOpen") === "on",
      closesAt,
    },
  });
  revalidatePath("/", "layout");
  return { ok: "Settings saved." };
}

// ---------- payout account ----------

const PayoutInput = z.object({
  bankCode: z.string().min(1, "Choose a bank.").max(20),
  accountNumber: z.string().regex(/^\d{10}$/, "Account number must be 10 digits."),
});

export type PayoutResult = { error: string } | { error?: undefined; accountName?: string };

/** Step 1: look up the account holder so the admin can check the name before saving. */
export async function checkPayoutAccount(bankCode: string, accountNumber: string): Promise<PayoutResult> {
  await requireAdmin();
  const parsed = PayoutInput.safeParse({ bankCode, accountNumber });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  try {
    const account = await resolveAccount(parsed.data.accountNumber, parsed.data.bankCode);
    return { accountName: account.account_name };
  } catch {
    return { error: "We couldn't find that account. Check the bank and account number, then try again." };
  }
}

/** Step 2: create the Paystack subaccount and send new payments to it. Asks for the password because it redirects money. */
export async function savePayoutAccount(bankCode: string, accountNumber: string, password: string): Promise<PayoutResult> {
  await requireAdmin();
  const parsed = PayoutInput.safeParse({ bankCode, accountNumber });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  if (!checkPassword(String(password))) return { error: "Wrong password." };

  try {
    const [banks, account] = await Promise.all([
      listBanks(),
      resolveAccount(parsed.data.accountNumber, parsed.data.bankCode),
    ]);
    const sub = await createSubaccount({ name: account.account_name, ...parsed.data });
    const data = {
      subaccountCode: sub.subaccount_code,
      payoutBank: banks.find((b) => b.code === parsed.data.bankCode)?.name ?? null,
      payoutName: account.account_name,
      payoutLast4: parsed.data.accountNumber.slice(-4),
    };
    await db.settings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  } catch (err) {
    console.error("[admin] payout account failed", err);
    const reason = err instanceof PaystackError ? ` Paystack said: "${err.message}"` : "";
    return { error: `We couldn't add this account, so nothing changed.${reason}` };
  }
  revalidatePath("/admin/settings");
  return {};
}

export async function removePayoutAccount(password: string): Promise<PayoutResult> {
  await requireAdmin();
  if (!checkPassword(String(password))) return { error: "Wrong password." };
  await db.settings.update({
    where: { id: 1 },
    data: { subaccountCode: null, payoutBank: null, payoutName: null, payoutLast4: null },
  });
  revalidatePath("/admin/settings");
  return {};
}
