/** Traductions des repères publiés en anglais par les sources. Inconnu : affiché tel quel. */
const SEASONS: Record<string, string> = { spring: "Printemps", summer: "Été", autumn: "Automne", fall: "Automne", winter: "Hiver" };
const OCCASIONS: Record<string, string> = {
  daytime: "Journée",
  day: "Journée",
  night: "Soirée",
  evening: "Soirée",
  casual: "Décontracté",
  office: "Bureau",
  work: "Bureau",
  date: "Rendez-vous",
  "date night": "Rendez-vous",
  formal: "Habillé",
  party: "Fête",
  sport: "Sport",
  special: "Grandes occasions",
};

export const tSeason = (s: string) => SEASONS[s.toLowerCase()] ?? s;
export const tOccasion = (s: string) => OCCASIONS[s.toLowerCase()] ?? s;
const GENDER: Record<string, string> = { unisex: "Mixte", women: "Féminin", feminine: "Féminin", female: "Féminin", men: "Masculin", masculine: "Masculin", male: "Masculin" };
export const tGender = (s: string | null) => (s ? GENDER[s.toLowerCase()] ?? s : null);
