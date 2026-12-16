"use client";

import { useActionState, useState } from "react";
import { saveContestant, type FormState } from "@/app/admin/actions";
import { shrinkImage } from "@/lib/shrink-image";

// Vercel rejects uploads over 4.5 MB; leave room for the other form fields.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

type Initial = {
  id?: string;
  name?: string;
  category?: "MR" | "MISS";
  number?: number;
  bio?: string;
  active?: boolean;
  photoUrl?: string | null;
};

export function ContestantForm({ initial = {}, notice }: { initial?: Initial; notice?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveContestant, notice ? { ok: notice } : undefined);
  const [preview, setPreview] = useState<string | null>(initial.photoUrl ?? null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  async function onPhotoChange(input: HTMLInputElement) {
    const original = input.files?.[0];
    setPhotoError(null);
    if (!original) return;
    setPreparing(true);
    try {
      let file = original;
      try {
        file = await shrinkImage(original);
      } catch {
        // Some formats (e.g. HEIC in Chrome) can't be read here; send as-is if small enough.
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        input.value = "";
        setPreview(initial.photoUrl ?? null);
        setPhotoError("This photo can't be used. Choose a JPG or PNG under 4 MB.");
        return;
      }
      if (file !== original) {
        const dt = new DataTransfer();
        dt.items.add(file);
        input.files = dt.files;
      }
      setPreview(URL.createObjectURL(file));
    } finally {
      setPreparing(false);
    }
  }

  return (
    <form action={action} className="grid gap-6 md:grid-cols-[260px_1fr]">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}

      <label className="mx-auto block w-full max-w-[15rem] cursor-pointer md:max-w-none">
        <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-2xl border border-dashed border-line bg-surface-2 text-sm text-muted hover:border-brand">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            "Tap to add a photo"
          )}
        </div>
        <input
          type="file"
          name="photo"
          accept="image/*"
          className="sr-only"
          onChange={(e) => onPhotoChange(e.currentTarget)}
        />
        {photoError ? (
          <span role="alert" className="mt-2 block text-xs text-accent">{photoError}</span>
        ) : (
          <span className="mt-2 block text-xs text-muted">
            {preparing ? "Preparing photo…" : "Portrait photos look best. They are cropped to 4:5."}
          </span>
        )}
      </label>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm text-muted">Full name</label>
          <input name="name" required defaultValue={initial.name} className="input" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm text-muted">Category</label>
            <select name="category" defaultValue={initial.category ?? "MR"} className="input">
              <option value="MR">Mr Amo</option>
              <option value="MISS">Miss Amo</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-muted">Contestant number</label>
            <input name="number" type="number" min={1} required defaultValue={initial.number} className="input" />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm text-muted">Bio</label>
          <textarea name="bio" rows={5} defaultValue={initial.bio} className="input" />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" name="active" defaultChecked={initial.active ?? true} className="checkbox" />
          Visible on the site
        </label>

        {state?.error && <p className="text-sm text-accent">{state.error}</p>}
        {state?.ok && <p className="text-sm text-brand">{state.ok}</p>}

        <button disabled={pending || preparing} className="btn btn-primary w-full sm:w-auto">
          {pending ? "Saving…" : initial.id ? "Save changes" : "Add contestant"}
        </button>
      </div>
    </form>
  );
}
