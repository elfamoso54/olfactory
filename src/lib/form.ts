/** Lecture de FormData : champ vide → null, virgule décimale acceptée. */
export function text(form: FormData, name: string, max = 2000): string | null {
  const v = String(form.get(name) ?? "").trim();
  return v ? v.slice(0, max) : null;
}

export function number(form: FormData, name: string, { min = -Infinity, max = Infinity } = {}): number | null {
  const raw = String(form.get(name) ?? "").trim().replace(",", ".").replace(/\s/g, "");
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) throw new FieldError(name);
  return n;
}

export function date(form: FormData, name: string): string | null {
  const v = String(form.get(name) ?? "").trim();
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new FieldError(name);
  return v;
}

export function oneOf<T extends string>(form: FormData, name: string, values: readonly T[]): T | null {
  const v = String(form.get(name) ?? "").trim();
  if (!v) return null;
  if (!(values as readonly string[]).includes(v)) throw new FieldError(name);
  return v as T;
}

export class FieldError extends Error {
  constructor(public readonly field: string) {
    super(`Valeur invalide : ${field}`);
  }
}

export const eur = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);

export const frDate = (d: string | null | undefined) =>
  d ? new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";
