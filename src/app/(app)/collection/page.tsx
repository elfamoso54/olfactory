import { Gem } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Mon dressing olfactif" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="My Collection" title="Mon dressing olfactif" />
      <EmptyState
        icon={Gem}
        title="Ta collection est vide"
        description="L'ajout de flacons (format, prix, boutique, niveau restant) arrive à l'étape 3. Les fiches que tu consultes sont déjà gardées dans Discover."
      />
    </>
  );
}
