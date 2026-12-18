import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "@/components/ui/page-header";
import { StartWalkForm } from "@/features/walks/start-form";

export const metadata = { title: "Nouvelle balade" };

export default function NewWalkPage() {
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader eyebrow="Olfactive Walk" title="Nouvelle balade" />
      <Suspense>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  await connection(); // la date du jour est celle de la visite, pas celle du build
  return <StartWalkForm today={new Date().toISOString().slice(0, 10)} />;
}
