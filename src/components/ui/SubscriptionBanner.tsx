import { formatDate } from "@/lib/format";
import { Icon } from "./Icon";

export type SubscriptionAccess = {
  state: "UNMANAGED" | "TRIAL" | "ACTIVE" | "GRACE" | "READ_ONLY";
  canWrite: boolean;
  accessUntil: string | null;
  plan: string | null;
  /** Calculé par le serveur : fin de l'accès complet dans 5 jours ou moins. */
  endsSoon: boolean;
};

/**
 * Avertit de l'état de l'abonnement : fin d'essai proche, délai de grâce,
 * lecture seule. Rien n'est affiché pour une organisation non soumise ou à jour.
 */
export function SubscriptionBanner({ access }: { access?: SubscriptionAccess | null }) {
  if (!access || access.state === "UNMANAGED") return null;
  const until = access.accessUntil ? new Date(access.accessUntil) : null;

  if (access.state === "READ_ONLY") {
    return (
      <div role="alert" className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-800">
        <Icon name="alertCircle" className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
        <p>Votre abonnement n&apos;est plus actif : l&apos;application est en lecture seule. Vos données restent consultables et exportables. Contactez Rayon pour le renouveler.</p>
      </div>
    );
  }
  if (access.state === "GRACE" || access.endsSoon) {
    return (
      <div role="status" className="mb-6 flex items-start gap-2.5 rounded-lg border border-amber-200/80 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <p>
          {access.state === "TRIAL" ? "Votre période d'essai" : "Votre abonnement"} se termine
          {until ? ` le ${formatDate(until.toISOString())}` : " bientôt"}
          {access.state === "GRACE" ? " (délai de grâce)" : ""}. Pensez à le renouveler pour continuer à enregistrer vos ventes.
        </p>
      </div>
    );
  }
  return null;
}
