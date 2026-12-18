import { SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Fiche introuvable"
      description="Ce parfum n'est pas (ou plus) dans ton catalogue."
      action={<Button asChild variant="secondary"><Link href="/search">Rechercher</Link></Button>}
    />
  );
}
