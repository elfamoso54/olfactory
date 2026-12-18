import type { Confidence } from "@/lib/catalog/types";

const LABEL: Record<Confidence, string> = {
  verified: "Source officielle",
  community: "Données communautaires",
  predicted: "Données estimées, non vérifiées",
};

export function SourceBadge({ confidence, sources }: { confidence: Confidence; sources: { provider: string; synced_at: string }[] }) {
  const latest = sources.map((s) => new Date(s.synced_at)).sort((a, b) => b.getTime() - a.getTime())[0];
  return (
    <p className="text-xs text-muted">
      {LABEL[confidence]}
      {sources.length ? ` · ${[...new Set(sources.map((s) => s.provider))].join(", ")}` : ""}
      {latest ? ` · mis à jour le ${latest.toLocaleDateString("fr-FR")}` : ""}
    </p>
  );
}
