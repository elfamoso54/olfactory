import { Compass } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <EmptyState
      icon={Compass}
      title="Page introuvable"
      description="Cette page n'existe pas ou plus."
      action={<Button asChild><Link href="/">Retour à Découvrir</Link></Button>}
    />
  );
}
