import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Nouvelle découverte" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Scent Journal" title="Nouvelle découverte" />
      <EmptyState
        icon={Plus}
        title="Bientôt disponible"
        description="La saisie rapide (recherche, note sur 10, enregistrer) arrive à l'étape 3. En attendant, tu peux rechercher le parfum dans Discover."
      />
    </>
  );
}
