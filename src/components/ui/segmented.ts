/**
 * Contrôle segmenté (choix de période, filtre de statut…) : options posées
 * sur un rail gris, l'option active ressort comme une petite carte.
 */
export const SEGMENTED_GROUP = "inline-flex flex-wrap gap-0.5 rounded-lg bg-slate-100 p-0.5 ring-1 ring-inset ring-slate-200/60";
export const SEGMENTED_OPTION =
  "rounded-md px-2.5 py-1 text-[13px] font-medium transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40";
export const SEGMENTED_ACTIVE = "bg-surface text-slate-900 shadow-xs ring-1 ring-slate-200/70";
export const SEGMENTED_IDLE = "text-slate-500 hover:text-slate-900";
