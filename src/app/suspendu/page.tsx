import { loadPage } from "@/lib/api";
import { AuthShell } from "@/components/layout/AuthShell";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { whatsappContact } from "@/lib/contact";
import { SignOutButton } from "./SignOutButton";

/** État réel du compte lu en base par le backend : dès la réactivation, on repart vers l'application. */
export function loader() {
  return loadPage<object>("/suspendu");
}

const CONTACT_HREF = whatsappContact("Bonjour, ma boutique Rayon est suspendue. Pouvez-vous m'aider ?");

/** Affichée aux membres d'une organisation suspendue par l'administration de la plateforme. */
export default function SuspendedPage() {
  return (
    <AuthShell title="Boutique suspendue" subtitle="L'accès à votre espace est temporairement coupé.">
      <Card className="p-6 text-center sm:p-7">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-200/70">
          <Icon name="lock" className="h-5 w-5" />
        </div>
        <p className="mt-4 text-sm text-slate-600">
          Votre boutique a été suspendue par l&apos;administrateur de la plateforme. Vos données sont conservées et
          redeviendront accessibles dès la réactivation.
        </p>
        <p className="mt-2 text-sm text-slate-500">
          {CONTACT_HREF ? (
            <a href={CONTACT_HREF} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-600 hover:underline">
              Contacter Rayon sur WhatsApp
            </a>
          ) : (
            "Contactez l'administrateur pour en savoir plus."
          )}
        </p>
        <div className="mt-6">
          <SignOutButton />
        </div>
      </Card>
    </AuthShell>
  );
}
