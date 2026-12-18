import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata = { title: "Connexion" };

type Params = Promise<{ next?: string; error?: string }>;

async function Form({ searchParams }: { searchParams: Params }) {
  const { next, error } = await searchParams;
  return (
    <>
      {error === "link" ? (
        <p role="alert" className="mb-4 text-sm text-danger">
          Lien invalide ou expiré. Ouvre-le dans le navigateur où tu l&apos;as demandé, ou demande-en un nouveau.
        </p>
      ) : null}
      <LoginForm next={next ?? "/"} />
    </>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <p className="font-serif text-3xl font-semibold tracking-[0.14em]">OLFACTORY</p>
      <p className="mb-12 mt-1 text-sm text-muted">Discover. Collect. Experience.</p>
      <h1 className="mb-6 font-serif text-2xl font-semibold">Connexion</h1>
      <Suspense fallback={<div className="h-40" />}>
        <Form searchParams={searchParams} />
      </Suspense>
      <p className="mt-8 text-xs leading-relaxed text-muted">
        Aucun mot de passe : un lien à usage unique est envoyé à ton adresse.
      </p>
    </main>
  );
}
