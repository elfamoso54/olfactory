import { SessionFromLink } from "./session-from-link";

export const metadata = { title: "Connexion" };

export default function AuthCallbackPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <p className="font-serif text-3xl font-semibold tracking-[0.14em]">OLFACTORY</p>
      <SessionFromLink />
    </main>
  );
}
