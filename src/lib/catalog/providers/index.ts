import "server-only";
import type { FragranceProvider, ProviderId } from "../types";
import { noteboxdProvider } from "./noteboxd";
import { scentoProvider } from "./scento";
import { tenmlProvider } from "./tenml";

/** Ordre de priorité : la première source configurée répond en premier. Ajouter une source = ajouter une ligne. */
const ALL: FragranceProvider[] = [tenmlProvider, noteboxdProvider, scentoProvider];

export function activeProviders(): FragranceProvider[] {
  return ALL.filter((p) => p.isConfigured());
}

export function getProvider(id: string): FragranceProvider | null {
  return ALL.find((p) => p.id === (id as ProviderId) && p.isConfigured()) ?? null;
}

export function allProviders() {
  return ALL.map((p) => ({ id: p.id, label: p.label, configured: p.isConfigured() }));
}
