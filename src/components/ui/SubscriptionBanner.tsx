import { formatDate } from "@/lib/format";
import { Link, usePathname } from "@/lib/navigation";
import { READ_ONLY_REASONS, type SubscriptionAccess } from "@/lib/subscription";
import { Icon } from "./Icon";

export type { SubscriptionAccess };

/**
 * Avertit de l'état de l'abonnement : fin d'essai proche, délai de grâce,
 * lecture seule (avec sa cause). Rien n'est affiché pour une organisation non
 * soumise ou à jour, ni sur la page Abonnement elle-même.
 */
export function SubscriptionBanner({ access, canManage = false }: { access?: SubscriptionAccess | null; canManage?: boolean }) {
  const pathname = usePathname();
  if (!access || access.state === "UNMANAGED" || pathname === "/abonnement") return null;
  const until = access.accessUntil ? formatDate(access.accessUntil, { dateStyle: "long" }) : null;
  const action = (
    <Link href="/abonnement" className="ml-1 font-semibold underline underline-offset-2 hover:no-underline">
      {canManage ? "Gérer l'abonnement" : "Voir l'abonnement"}
    </Link>
  );

  if (access.state === "READ_ONLY") {
    const reason = access.reason ? READ_ONLY_REASONS[access.reason] : "Votre abonnement n'est plus actif.";
    return (
      <div role="alert" className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-800">
        <Icon name="alertCircle" className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
        <p>
          {reason} L&apos;application est en lecture seule : vos données restent consultables et exportables.
          {canManage ? " Renouvelez pour reprendre les ventes." : " Le propriétaire peut renouveler l'abonnement."} {action}
        </p>
      </div>
    );
  }
  if (access.state === "GRACE" || access.endsSoon) {
    return (
      <div role="status" className="mb-6 flex items-start gap-2.5 rounded-lg border border-amber-200/80 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <p>
          {access.state === "GRACE"
            ? `Votre abonnement a expiré : l'accès reste normal jusqu'au ${until ?? "terme du délai de grâce"}, puis l'application passera en lecture seule.`
            : `${access.state === "TRIAL" ? "Votre période d'essai" : "Votre abonnement"} se termine${until ? ` le ${until}` : " bientôt"}.`}{" "}
          {action}
        </p>
      </div>
    );
  }
  return null;
}
