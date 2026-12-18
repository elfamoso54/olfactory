import { isSupabaseConfigured } from "@/lib/env";
import { redirect } from "next/navigation";

export const metadata = { title: "Configuration" };

export default function SetupPage() {
  if (isSupabaseConfigured()) redirect("/");
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6">
      <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-muted">Configuration</p>
      <h1 className="font-serif text-4xl font-semibold">Base de données non reliée</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        Olfactory a besoin de Supabase pour fonctionner. Renseigne <code>NEXT_PUBLIC_SUPABASE_URL</code> et{" "}
        <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> dans <code>.env.local</code> (ou dans Vercel), puis
        redémarre. Le détail est dans <code>docs/setup.md</code>.
      </p>
    </main>
  );
}
