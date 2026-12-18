import { Heart } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Mes envies" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Wishlist" title="Mes envies" />
      <EmptyState
        icon={Heart}
        title="Ta wishlist est vide"
        description="L'ajout d'envies avec prix souhaité et priorité arrive à l'étape 3."
      />
    </>
  );
}
