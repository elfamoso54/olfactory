"use client";

import { useActionState, useRef, useTransition } from "react";
import { Camera } from "lucide-react";
import type { FormState } from "./actions";

/** Réduit la photo à 1600 px en JPEG avant l'envoi (rapide sur mobile, léger en stockage). */
async function compress(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error())), "image/jpeg", 0.82));
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

export function PhotoUpload({ action }: { action: (s: FormState, f: FormData) => Promise<FormState> }) {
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
      fd.set("photo", file); // format non lisible par le navigateur : envoi tel quel
    }
    start(() => formAction(fd));
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={pending}
        className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-[22px] border border-dashed border-border-strong bg-surface text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
      >
        <Camera className="size-5" strokeWidth={1.5} aria-hidden />
        {pending ? "Envoi…" : "Ajouter"}
      </button>
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" onChange={onChange} aria-label="Ajouter une photo" />
      {state.error ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
