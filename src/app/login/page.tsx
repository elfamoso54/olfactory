import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata = { title: "Connexion" };

async function Form({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginForm next={next ?? "/"} />;
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <p className="font-serif text-3xl font-semibold tracking-[0.14em]">OLFACTORY</p>
      <p className="mb-12 mt-1 text-sm text-muted">Discover. Collect. Experience.</p>
      <h1 className="mb-6 font-serif text-2xl font-semibold">Connexion</h1>
      <Suspense fallback={<div className="h-40" />}>
        <Form searchParams={searchParams} />
      </Suspense>
      <p className="mt-8 text-xs leading-relaxed text-muted">
        Aucun mot de passe : un code à usage unique est envoyé à ton adresse.
      </p>
    </main>
  );
}
