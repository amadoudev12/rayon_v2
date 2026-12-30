/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Adresse du backend quand il n'est pas servi sur la même origine que le site. */
  readonly VITE_API_URL?: string;
  /** Numéro WhatsApp de Rayon, au format international. Absent : aucun bouton WhatsApp. */
  readonly VITE_WHATSAPP_NUMBER?: string;
}
