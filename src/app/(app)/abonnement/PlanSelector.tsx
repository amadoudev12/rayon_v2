import { useState } from "react";
import { useRouter } from "@/lib/navigation";
import { sendJson } from "@/lib/mutation";
import { formatDate, formatMoney } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { SEGMENTED_ACTIVE, SEGMENTED_GROUP, SEGMENTED_IDLE, SEGMENTED_OPTION } from "@/components/ui/segmented";
import { durationLabel, planLabel, type CatalogPlan, type SubscriptionPageData } from "@/lib/subscription";
import { CheckoutModal, type PurchaseRequest } from "./CheckoutModal";

type PlanAction =
  | { kind: "purchase"; label: string; request: PurchaseRequest; primary: boolean }
  | { kind: "downgrade"; label: string }
  | { kind: "none"; note?: string };

/**
 * Action proposée pour un forfait. Simple guidage de l'interface : le serveur
 * recalcule et valide tout (montant, période, droit de l'opération).
 */
function actionFor(plan: CatalogPlan, rank: number, data: SubscriptionPageData, months: number): PlanAction {
  const { access } = data;
  if (!data.canManage) return { kind: "none" };
  if (access.reason === "SUSPENDED") return { kind: "none", note: "Abonnement suspendu : contactez Rayon." };
  const currentRank = data.catalog.plans.findIndex((candidate) => candidate.code === access.plan);
  const period: PurchaseRequest = { type: "PERIOD", plan: plan.code, months };

  if (access.state === "ACTIVE") {
    if (access.scheduledPlan) {
      return plan.code === access.scheduledPlan
        ? { kind: "purchase", label: "Renouveler", request: period, primary: true }
        : { kind: "none", note: plan.code === access.plan ? "Annulez d'abord le changement programmé." : undefined };
    }
    if (plan.code === access.plan) return { kind: "purchase", label: "Renouveler", request: period, primary: true };
    if (currentRank >= 0 && rank > currentRank) return { kind: "purchase", label: `Passer à ${plan.name}`, request: { type: "UPGRADE", plan: plan.code }, primary: false };
    return { kind: "downgrade", label: "Passer à ce forfait à l'échéance" };
  }
  const label = access.state === "GRACE" || access.state === "READ_ONLY" ? "Renouveler avec ce forfait" : "Choisir ce forfait";
  return { kind: "purchase", label, request: period, primary: plan.code === access.plan };
}

export function PlanSelector({ data }: { data: SubscriptionPageData }) {
  const router = useRouter();
  const { push } = useToast();
  const { catalog, access } = data;
  const [months, setMonths] = useState(catalog.durations[0] ?? 1);
  const [checkout, setCheckout] = useState<PurchaseRequest | null>(null);
  const [downgradeTo, setDowngradeTo] = useState<CatalogPlan | null>(null);
  const hasPending = data.payments.some((payment) => payment.statut === "PENDING" && payment.paiementRecuLe === null);

  async function scheduleDowngrade() {
    if (!downgradeTo) return;
    const result = await sendJson("/api/subscription/scheduled-change", { plan: downgradeTo.code });
    if (!result.ok) return push(result.message, "error");
    push(`Passage au forfait ${downgradeTo.name} programmé.`);
    router.refresh();
  }

  return (
    <section aria-labelledby="plans-title">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="plans-title" className="text-base font-semibold text-slate-900">
            Forfaits
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">Prix en {catalog.currency === "XOF" ? "FCFA" : catalog.currency}, sans engagement ni remise selon la durée.</p>
        </div>
        <div className={SEGMENTED_GROUP} role="radiogroup" aria-label="Durée de l'abonnement">
          {catalog.durations.map((duration) => (
            <button
              key={duration}
              type="button"
              role="radio"
              aria-checked={months === duration}
              onClick={() => setMonths(duration)}
              className={`${SEGMENTED_OPTION} ${months === duration ? SEGMENTED_ACTIVE : SEGMENTED_IDLE}`}
            >
              {duration === 1 ? "1 mois" : duration === 12 ? "12 mois" : `${duration} mois`}
            </button>
          ))}
        </div>
      </div>

      {hasPending && data.canManage && (
        <p className="mb-3 text-[13px] text-amber-700">Une demande de paiement est en attente : une nouvelle demande la remplacera.</p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {catalog.plans.map((plan, rank) => {
          // Prix fournis par le serveur (catalogue) : jamais recalculés ici.
          const price = plan.prices.find((item) => item.months === months)?.amount ?? null;
          const isCurrent = access.state !== "UNMANAGED" && access.state !== "TRIAL" && plan.code === access.plan;
          const action = actionFor(plan, rank, data, months);
          const highlights = plan.features.filter((feature) => feature.included && feature.available && (rank === 0 || !catalog.plans[rank - 1].features.find((f) => f.key === feature.key)?.included));
          const upcoming = plan.features.filter((feature) => feature.included && !feature.available && (rank === 0 || !catalog.plans[rank - 1].features.find((f) => f.key === feature.key)?.included));
          return (
            <Card key={plan.code} className={`flex flex-col p-5 ${isCurrent ? "ring-2 ring-brand-500/60" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900">{plan.name}</h3>
                {isCurrent && <Badge tone="brand">Forfait actuel</Badge>}
                {!isCurrent && plan.code === "PREMIUM" && access.state === "TRIAL" && <Badge tone="brand">Votre essai</Badge>}
              </div>
              <p className="mt-3">
                <span className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{price === null ? "—" : formatMoney(price, catalog.currency)}</span>
                <span className="text-sm text-slate-500"> / {durationLabel(months)}</span>
              </p>
              {months > 1 && <p className="text-xs text-slate-500">soit {formatMoney(plan.monthlyPrice, catalog.currency)} par mois</p>}
              <ul className="mt-4 space-y-1.5 text-[13px] text-slate-700">
                <li className="flex gap-2">
                  <Icon name="store" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  {plan.limits.stores} boutique{plan.limits.stores > 1 ? "s" : ""}
                </li>
                <li className="flex gap-2">
                  <Icon name="users" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  {plan.limits.users} utilisateurs, propriétaire inclus
                </li>
                {rank > 0 && <li className="pt-1 text-xs font-medium text-slate-500">Tout le forfait {catalog.plans[rank - 1].name}, plus :</li>}
                {highlights.slice(0, rank === 0 ? 5 : 10).map((feature) => (
                  <li key={feature.key} className="flex gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {feature.label}
                  </li>
                ))}
                {rank === 0 && highlights.length > 5 && <li className="pl-6 text-xs text-slate-500">et {highlights.length - 5} autres fonctionnalités</li>}
                {upcoming.map((feature) => (
                  <li key={feature.key} className="flex gap-2 text-slate-400">
                    <Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0" />
                    {feature.label} <span className="whitespace-nowrap text-xs">(à venir)</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-5">
                {action.kind === "purchase" && (
                  <Button className="w-full" variant={action.primary ? "primary" : "secondary"} onClick={() => setCheckout(action.request)}>
                    {action.label}
                  </Button>
                )}
                {action.kind === "downgrade" && (
                  <Button className="w-full" variant="secondary" onClick={() => setDowngradeTo(plan)}>
                    {action.label}
                  </Button>
                )}
                {action.kind === "none" && action.note && <p className="text-center text-xs text-slate-500">{action.note}</p>}
              </div>
            </Card>
          );
        })}
      </div>
      {!data.canManage && (
        <p className="mt-3 text-[13px] text-slate-500">Seul le propriétaire de l&apos;organisation peut souscrire ou modifier l&apos;abonnement.</p>
      )}

      <CheckoutModal request={checkout} onClose={() => setCheckout(null)} />
      <ConfirmDialog
        open={downgradeTo !== null}
        onClose={() => setDowngradeTo(null)}
        onConfirm={scheduleDowngrade}
        title={`Passer au forfait ${downgradeTo?.name ?? ""} ?`}
        description={
          downgradeTo
            ? `Le changement prendra effet à votre échéance${access.periodEnd ? ` du ${formatDate(access.periodEnd, { dateStyle: "long" })}` : ""}, sans remboursement. Aucune donnée ne sera supprimée ; au-delà de ${downgradeTo.limits.stores} boutique(s) et ${downgradeTo.limits.users} utilisateurs, vous ne pourrez plus en ajouter. Vous gardez le forfait ${planLabel(access.plan)} jusque-là.`
            : undefined
        }
        confirmLabel="Programmer le changement"
      />
    </section>
  );
}

/** Tableau comparatif des fonctionnalités par forfait. */
export function FeatureComparison({ plans }: { plans: CatalogPlan[] }) {
  const features = plans[plans.length - 1]?.features ?? [];
  return (
    <Card className="overflow-hidden">
      <CardHeader title="Comparer les forfaits" description="Les fonctionnalités « à venir » ne sont pas encore disponibles : elles ne sont pas facturées comme un avantage." />
      <div className="overflow-x-auto">
        <table className="w-full min-w-140 text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
              <th className="px-5 py-2.5">Fonctionnalité</th>
              {plans.map((plan) => (
                <th key={plan.code} className="px-3 py-2.5 text-center">
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="px-5 py-2 text-slate-700">Boutiques</td>
              {plans.map((plan) => (
                <td key={plan.code} className="px-3 py-2 text-center font-medium tabular-nums text-slate-900">
                  {plan.limits.stores}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-5 py-2 text-slate-700">Utilisateurs (propriétaire inclus)</td>
              {plans.map((plan) => (
                <td key={plan.code} className="px-3 py-2 text-center font-medium tabular-nums text-slate-900">
                  {plan.limits.users}
                </td>
              ))}
            </tr>
            {features.map((feature) => (
              <tr key={feature.key}>
                <td className="px-5 py-2 text-slate-700">
                  {feature.label}
                  {!feature.available && <span className="ml-1.5 text-xs text-slate-400">(à venir)</span>}
                </td>
                {plans.map((plan) => {
                  const included = plan.features.find((item) => item.key === feature.key)?.included ?? false;
                  return (
                    <td key={plan.code} className="px-3 py-2 text-center">
                      {included && feature.available ? (
                        <Icon name="check" className="mx-auto h-4 w-4 text-emerald-500" aria-label="Inclus" />
                      ) : included ? (
                        <Icon name="clock" className="mx-auto h-4 w-4 text-slate-300" aria-label="À venir" />
                      ) : (
                        <span className="text-slate-300" aria-label="Non inclus">
                          —
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
