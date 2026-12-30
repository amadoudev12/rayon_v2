import { useState } from "react";
import { useRouter } from "@/lib/navigation";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { StarterCatalogModal } from "./StarterCatalogModal";

export function StarterCatalogButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Icon name="clipboard" className="h-4 w-4" />
        Choisir dans une liste
      </Button>
      <StarterCatalogModal open={open} onClose={() => setOpen(false)} onImported={() => router.refresh()} />
    </>
  );
}
