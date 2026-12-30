/**
 * Contact WhatsApp de Rayon, affiché sur les pages publiques. Le numéro vient
 * de `VITE_WHATSAPP_NUMBER` (format international) ; sans numéro valide,
 * `whatsappContact` renvoie null et aucun bouton n'est affiché.
 */
const digits = (import.meta.env.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "").replace(/^00/, "");

export function whatsappContact(message: string): string | null {
  return digits.length >= 10 ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}
