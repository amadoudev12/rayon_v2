/**
 * Logo de Rayon : trois étagères de longueur décroissante sur un carré bleu.
 * Même dessin que le favicon (public/icon.svg).
 */
export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg className={`shrink-0 ${className}`} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#2556e4" />
      <path d="M9.5 11h13M9.5 16h9.5M9.5 21h6" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}
