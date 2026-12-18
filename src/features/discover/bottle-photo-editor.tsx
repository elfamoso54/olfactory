"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Camera, Check, ImagePlus, Link2, Loader2 } from "lucide-react";
import type { FormState } from "@/features/journal/actions";
import { cn } from "@/lib/utils";

/** Photo de téléphone trop lourde : réduite à 1800 px avant l'envoi (limite serveur 4 Mo). */
async function shrink(file: File): Promise<File> {
  if (file.size < 3.5 * 1024 * 1024) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error())), "image/jpeg", 0.88));
  return new File([blob], "flacon.jpg", { type: "image/jpeg" });
}

type Action = (s: FormState, f: FormData) => Promise<FormState>;

/** Ajout de la photo d'un flacon : lien de la photo officielle (recommandé) ou photo prise soi-même. */
export function BottlePhotoEditor({ fromUrl, fromFile, hasImage }: { fromUrl: Action; fromFile: Action; hasImage: boolean }) {
  // Ouvert depuis… (-1 = fermé) ; se referme tout seul après un enregistrement postérieur
  const [openedAt, setOpenedAt] = useState(hasImage ? -1 : 0);
  const [urlState, urlAction, urlPending] = useActionState(fromUrl, {});
  const [fileState, fileAction] = useActionState(fromFile, {});
  const [filePending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const lastSaved = Math.max(urlState.savedAt ?? 0, fileState.savedAt ?? 0);
  const done = lastSaved > 0 && !urlPending && !filePending;
  const open = openedAt >= 0 && !(done && lastSaved > openedAt);
  const setOpen = (v: boolean) => setOpenedAt(v ? Date.now() : -1);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const fd = new FormData();
    fd.set("photo", await shrink(file).catch(() => file));
    start(() => fileAction(fd));
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-accent">
        {done ? <Check className="size-3.5" /> : <ImagePlus className="size-3.5" />}
        {done ? "Photo enregistrée" : "Changer la photo"}
      </button>
    );
  }

  const error = urlState.error ?? fileState.error;
  return (
    <div className="mt-4 rounded-[2px] border border-border bg-surface p-4">
      <p className="text-[13px] leading-relaxed text-muted">
        Sur le site de la marque, fais un clic droit sur la photo du flacon puis <em>Copier l&apos;adresse de l&apos;image</em>. Le fond blanc est recadré et fondu dans l&apos;app.
      </p>
      <form action={urlAction} className="mt-3 flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Lien de l&apos;image</span>
          <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-decorative" aria-hidden />
          <input
            name="url"
            type="url"
            inputMode="url"
            placeholder="https://…/flacon.jpg"
            required
            className="h-11 w-full rounded-[2px] border border-border bg-background pl-9 pr-3 text-base placeholder:text-decorative focus-visible:border-accent focus-visible:outline-none sm:text-sm"
          />
        </label>
        <button type="submit" disabled={urlPending} className="inline-flex h-11 items-center rounded-[2px] bg-accent px-4 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-foreground disabled:opacity-60">
          {urlPending ? <Loader2 className="size-4 animate-spin" /> : "Ajouter"}
        </button>
      </form>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={() => input.current?.click()} disabled={filePending} className={cn("inline-flex items-center gap-1.5 text-[13px] text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-accent", filePending && "opacity-60")}>
          {filePending ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}
          {filePending ? "Envoi…" : "Ou prendre / choisir une photo"}
        </button>
        {hasImage ? (
          <button type="button" onClick={() => setOpen(false)} className="text-[13px] text-muted hover:text-foreground">
            Fermer
          </button>
        ) : null}
      </div>
      <input ref={input} type="file" accept="image/*" className="sr-only" onChange={onFile} aria-label="Photo du flacon" />
      {error ? (
        <p role="alert" className="mt-3 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
