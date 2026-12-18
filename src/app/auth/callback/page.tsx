import { SessionFromLink } from "./session-from-link";

export const metadata = { title: "Connexion" };

export default function AuthCallbackPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <p className="text-xs font-semibold tracking-[0.32em]">OLFACTORY</p>
      <SessionFromLink />
    </main>
  );
}
