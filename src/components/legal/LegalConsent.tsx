import type { InputHTMLAttributes, Ref } from "react";
import { Link } from "@/lib/navigation";
import { Icon } from "@/components/ui/Icon";
import { PRIVACY_PATH, TERMS_PATH } from "@/lib/legal";

const LINK_CLASS = "font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700";

/**
 * Case d'accord, jamais cochée d'avance. Les documents s'ouvrent dans un
 * autre onglet pour ne pas perdre la saisie.
 */
export function LegalConsent({
  id,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { id: string; error?: string; ref?: Ref<HTMLInputElement> }) {
  const errorId = `${id}-error`;
  return (
    <div>
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 h-4.5 w-4.5 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
          {...props}
        />
        <label htmlFor={id} className="cursor-pointer text-[13px] leading-relaxed text-slate-700">
          J&apos;ai lu et j&apos;accepte les{" "}
          <Link href={TERMS_PATH} target="_blank" rel="noopener" className={LINK_CLASS}>
            Conditions Générales d&apos;Utilisation
          </Link>{" "}
          ainsi que la{" "}
          <Link href={PRIVACY_PATH} target="_blank" rel="noopener" className={LINK_CLASS}>
            Politique de confidentialité
          </Link>{" "}
          de Rayon.
        </label>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 flex items-start gap-1 text-xs font-medium text-red-600">
          <Icon name="alertCircle" className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          {error}
        </p>
      )}
    </div>
  );
}

/** Liens discrets vers les deux documents (pieds de page). */
export function LegalFooterLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Informations juridiques" className={`flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-500 ${className}`}>
      <Link href={TERMS_PATH} target="_blank" rel="noopener" className="hover:text-slate-700 hover:underline">
        Conditions d&apos;utilisation
      </Link>
      <Link href={PRIVACY_PATH} target="_blank" rel="noopener" className="hover:text-slate-700 hover:underline">
        Politique de confidentialité
      </Link>
    </nav>
  );
}
