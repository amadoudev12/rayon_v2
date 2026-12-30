import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { whatsappContact } from "@/lib/contact";

const HOME_MESSAGE = "Bonjour, je souhaite en savoir plus sur Rayon pour gérer ma boutique.";

/** Lien WhatsApp vers Rayon pour les visiteurs ; null tant qu'aucun numéro n'est configuré. */
export const HOME_WHATSAPP_HREF = whatsappContact(HOME_MESSAGE);

/** Bouton flottant, toujours visible en bas de la page d'accueil. */
export function WhatsAppButton() {
  if (!HOME_WHATSAPP_HREF) return null;
  return (
    <a
      href={HOME_WHATSAPP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Nous écrire sur WhatsApp"
      className="fixed bottom-4 right-4 z-30 inline-flex h-13 items-center gap-2 rounded-full bg-emerald-700 px-4 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 sm:bottom-6 sm:right-6"
    >
      <WhatsAppIcon className="h-6 w-6" />
      <span className="hidden sm:inline">Une question ?</span>
    </a>
  );
}
