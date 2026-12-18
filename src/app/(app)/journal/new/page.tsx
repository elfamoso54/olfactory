import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { QuickAddForm } from "@/features/journal/quick-add-form";
import { getPrefill } from "@/features/shared/prefill";

export const metadata = { title: "Nouvelle découverte" };

export default function NewEntryPage({ searchParams }: { searchParams: Promise<{ fragrance?: string }> }) {
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader eyebrow="Scent Journal" title="Nouvelle découverte" />
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: Promise<{ fragrance?: string }> }) {
  const { fragrance } = await searchParams;
  return <QuickAddForm initial={await getPrefill({ fragrance })} />;
}
