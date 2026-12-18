"use client";

import { useActionState, useRef, useTransition } from "react";
import type { FormState } from "@/features/journal/actions";

async function compress(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error())), "image/jpeg", 0.85));
  return new File([blob], "flacon.jpg", { type: "image/jpeg" });
}

export function BottlePhotoButton({ action, label }: { action: (s: FormState, f: FormData) => Promise<FormState>; label: string }) {
  const [state, formAction] = useActionState(action, {});
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const fd = new FormData();
    try {
      fd.set("photo", await compress(file));
    } catch {
      fd.set("photo", file);
    }
    start(() => formAction(fd));
  }

  return (
    <div className="mt-2">
      <button type="button" onClick={() => input.current?.click()} disabled={pending} className="text-[13px] underline underline-offset-4 hover:opacity-70 disabled:opacity-50">
        {pending ? "Envoi…" : label}
      </button>
      <input ref={input} type="file" accept="image/*" className="sr-only" onChange={onChange} aria-label={label} />
      {state.error ? (
        <p role="alert" className="mt-1 text-xs text-danger">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
