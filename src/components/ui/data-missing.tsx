/** Affiché quand une source ne fournit pas une donnée : on n'invente jamais. */
export function DataMissing({ label = "Non renseigné" }: { label?: string }) {
  return <span className="text-sm italic text-muted">{label}</span>;
}
