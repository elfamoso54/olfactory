import { ProviderError, type ProviderId } from "../types";

const TIMEOUT_MS = 8000;

/** GET JSON avec délai maximal et erreurs explicites. */
export async function fetchJson(
  provider: ProviderId,
  url: string,
  init: RequestInit = {},
  signal?: AbortSignal,
): Promise<unknown> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const res = await fetch(url, {
    ...init,
    headers: { Accept: "application/json", "User-Agent": "Olfactory/0.1 (personal app)", ...init.headers },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    cache: "no-store",
  }).catch((e: unknown) => {
    const reason = e instanceof Error && e.name === "TimeoutError" ? "délai dépassé" : "réseau indisponible";
    throw new ProviderError(provider, `${provider} : ${reason}`);
  });
  if (res.status === 404) return null;
  if (res.status === 429) throw new ProviderError(provider, `${provider} : quota atteint, réessaie plus tard`, 429);
  if (res.status === 401 || res.status === 403)
    throw new ProviderError(provider, `${provider} : clé API refusée`, res.status);
  if (!res.ok) throw new ProviderError(provider, `${provider} : erreur ${res.status}`, res.status);
  return res.json();
}

/* Lecture tolérante de JSON externe : on ne fait confiance à aucune forme. */

export type Json = Record<string, unknown>;

export function obj(v: unknown): Json | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : null;
}

export function str(v: unknown): string | null {
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number") return String(v);
  const o = obj(v);
  if (o) return str(o.name ?? o.title ?? o.label);
  return null;
}

export function first(o: Json | null, ...keys: string[]): unknown {
  if (!o) return undefined;
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
}

/** Liste de libellés à partir d'un tableau de chaînes ou d'objets {name}. */
export function names(v: unknown): string[] {
  if (typeof v === "string") return v.split(/,\s*/).map((s) => s.trim()).filter(Boolean);
  if (!Array.isArray(v)) return [];
  return v.map(str).filter((s): s is string => Boolean(s));
}

export function num(v: unknown): number | null {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
}

/** Premier tableau trouvé sous l'une des clés (gère les enveloppes data/results/items). */
export function list(v: unknown, ...keys: string[]): unknown[] {
  if (Array.isArray(v)) return v;
  const o = obj(v);
  if (!o) return [];
  for (const k of keys) {
    const inner = o[k];
    if (Array.isArray(inner)) return inner;
    const nested = obj(inner);
    if (nested) {
      const found = list(nested, ...keys);
      if (found.length) return found;
    }
  }
  return [];
}
