import { NextResponse } from "next/server";
import { THEMES, seasonTheme, themePicks, warmPicks } from "@/lib/catalog/editorial.server";

export const maxDuration = 60;

/**
 * Tâche de nuit (Vercel Cron, 1 fois par jour) : prépare les photos des sélections de Découvrir,
 * quelques-unes par nuit pour rester dans le quota gratuit de la recherche d'images.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const fromCron = secret ? auth === `Bearer ${secret}` : (req.headers.get("user-agent") ?? "").includes("vercel-cron");
  if (!fromCron) return NextResponse.json({ ok: false }, { status: 401 });

  const themes = [seasonTheme(), ...THEMES];
  // Un univers différent chaque nuit, en plus de la saison
  const day = Math.floor(Date.now() / 86_400_000);
  const tonight = [themes[0], themes[1 + (day % THEMES.length)]];
  for (const t of tonight) {
    const picks = await themePicks(t, 20).catch(() => []);
    await warmPicks(picks, 2).catch(() => null);
  }
  return NextResponse.json({ ok: true, themes: tonight.map((t) => t.id) });
}
