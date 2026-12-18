import { NotebookPen } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Carnet de découvertes" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Scent Journal" title="Carnet de découvertes" />
      <EmptyState
        icon={NotebookPen}
        title="Aucune découverte pour l'instant"
        description="La saisie des découvertes, les notes sur 10 et les balades olfactives arrivent à l'étape 3."
      />
    </>
  );
}
