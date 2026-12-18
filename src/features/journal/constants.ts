export const CRITERIA = {
  opening: "Ouverture",
  evolution: "Évolution",
  sillage: "Sillage",
  longevity: "Tenue",
  complexity: "Complexité",
  originality: "Originalité",
  elegance: "Élégance",
  versatility: "Polyvalence",
  value: "Rapport qualité/prix",
} as const;
export type Criterion = keyof typeof CRITERIA;
export const CRITERIA_KEYS = Object.keys(CRITERIA) as Criterion[];

export const SEASONS = { spring: "Printemps", summer: "Été", autumn: "Automne", winter: "Hiver" } as const;
export type Season = keyof typeof SEASONS;

export const MEDIUMS = { skin: "Sur peau", strip: "Sur mouillette" } as const;
export type Medium = keyof typeof MEDIUMS;

export const MOMENTS = { first: "Première impression", after_30_60: "Après 30 à 60 min", after_hours: "Après plusieurs heures" } as const;
export type Moment = keyof typeof MOMENTS;

export const OCCASIONS = ["Quotidien", "Bureau", "Soirée", "Rendez-vous", "Week-end", "Sport", "Cérémonie"] as const;
