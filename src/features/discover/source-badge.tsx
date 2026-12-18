import type { Confidence } from "@/lib/catalog/types";

const LABEL: Record<Confidence, string> = {
  verified: "Source officielle",
  community: "Données communautaires",
  predicted: "Données estimées, non vérifiées",
};

const PROVIDERS: Record<string, { label: string; href?: string }> = {
  tenml: { label: "Data: 10ML Fragrance Index", href: "https://10ml.com/perfume-api" },
  scento: { label: "Scento", href: "https://www.scento.com/developers/perfume-api" },
  noteboxd: { label: "Noteboxd" },
};

export function SourceBadge({ confidence, sources }: { confidence: Confidence; sources: { provider: string; synced_at: string }[] }) {
  const latest = sources.map((s) => new Date(s.synced_at)).sort((a, b) => b.getTime() - a.getTime())[0];
  const ids = [...new Set(sources.map((s) => s.provider))];
  return (
    <p className="text-xs text-muted">
      {LABEL[confidence]}
      {ids.map((id) => {
        const p = PROVIDERS[id] ?? { label: id };
        return (
          <span key={id}>
            {" · "}
            {p.href ? (
              <a href={p.href} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {p.label}
              </a>
            ) : (
              p.label
            )}
          </span>
        );
      })}
      {latest ? ` · mis à jour le ${latest.toLocaleDateString("fr-FR")}` : ""}
    </p>
  );
}
