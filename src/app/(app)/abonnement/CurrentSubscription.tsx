import { useState } from "react";
import { useRouter } from "@/lib/navigation";
import { sendJson } from "@/lib/mutation";
import { formatDate, formatMoney } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Alert";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { PAYMENT_STATUS, READ_ONLY_REASONS, STATE_LABELS, durationLabel, planLabel, type Payment, type SubscriptionPageData, type UsageItem } from "@/lib/subscription";

const long = (value: string) => formatDate(value, { dateStyle: "long" });

function UsageMeter({ label, item }: { label: string; item: UsageItem }) {
  const ratio = item.limit ? Math.min(item.used / item.limit, 1) : 0;
  const tone = item.overLimit ? "bg-red-500" : item.atLimit ? "bg-amber-500" : "bg-brand-500";
  return (
    <div>
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="text-slate-600">{label}</span>
        <span className="font-medium tabular-nums text-slate-900">
          {item.used}
          <span className="text-slate-400"> / {item.limit ?? "∞"}</span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${item.limit ? Math.max(ratio * 100, 4) : 0}%` }} />
      </div>
    </div>
  );
}

/** Ligne « libellé : valeur » de la carte d'abonnement. */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-900">{children}</dd>
    </div>
  );
}

export function CurrentSubscription({ data }: { data: SubscriptionPageData }) {
  const router = useRouter();
  const { push } = useToast();
  const [confirmCancelSchedule, setConfirmCancelSchedule] = useState(false);
  const { access, subscription, usage } = data;
  const state = STATE_LABELS[access.state];
  const isTrial = access.state === "TRIAL" || access.reason === "TRIAL_ENDED";

  async function cancelSchedule() {
    const result = await sendJson("/api/subscription/scheduled-change", {}, { method: "DELETE" });
    if (!result.ok) return push(result.message, "error");
    push("Le changement de forfait programmé est annulé.");
    router.refresh();
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Forfait actuel</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {access.state === "UNMANAGED" ? "Accès illimité" : planLabel(access.plan)}
          </p>
        </div>
        <Badge tone={state.tone} dot>
          {state.label}
        </Badge>
      </div>

      {access.state === "UNMANAGED" ? (
        <p className="mt-3 text-sm text-slate-500">
          Votre organisation n&apos;est pas encore soumise à un forfait : toutes les fonctionnalités restent disponibles.
          Vous pouvez souscrire dès maintenant.
        </p>
      ) : (
        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {isTrial ? (
            <>
              <Fact label="Essai gratuit">{subscription?.essaiDebutLe ? `depuis le ${long(subscription.essaiDebutLe)}` : "—"}</Fact>
              <Fact label={access.state === "TRIAL" ? "Se termine le" : "Terminé le"}>{access.periodEnd ? long(access.periodEnd) : "—"}</Fact>
              <Fact label="Droits">Toutes les fonctionnalités Premium</Fact>
            </>
          ) : (
            <>
              <Fact label="Période en cours">{subscription ? `depuis le ${long(subscription.periodeDebut)}` : "—"}</Fact>
              <Fact label="Date d'expiration">{access.periodEnd ? long(access.periodEnd) : "—"}</Fact>
              <Fact label="Fin du délai de grâce">{access.graceEndsAt ? long(access.graceEndsAt) : "—"}</Fact>
            </>
          )}
        </dl>
      )}

      {access.state === "READ_ONLY" && access.reason && (
        <Alert className="mt-5">
          {READ_ONLY_REASONS[access.reason]} L&apos;application est en lecture seule : vos données restent consultables et exportables.
          {access.reason !== "SUSPENDED" && " Choisissez un forfait ci-dessous pour reprendre les ventes."}
        </Alert>
      )}
      {access.state === "GRACE" && access.graceEndsAt && (
        <Alert tone="warning" className="mt-5">
          Votre abonnement a expiré. L&apos;accès reste normal jusqu&apos;au {long(access.graceEndsAt)} ; ensuite l&apos;application passera en lecture
          seule. Renouvelez-le dès maintenant : la nouvelle période partira de l&apos;ancienne échéance.
        </Alert>
      )}
      {access.scheduledPlan && access.scheduledAt && (
        <Alert tone="info" className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Passage au forfait <strong>{planLabel(access.scheduledPlan)}</strong> programmé le {long(access.scheduledAt)}. Aucune donnée ne sera
              supprimée.
            </span>
            {data.canManage && (
              <Button size="sm" variant="secondary" onClick={() => setConfirmCancelSchedule(true)}>
                Annuler ce changement
              </Button>
            )}
          </div>
        </Alert>
      )}

      {access.state !== "UNMANAGED" && (
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <UsageMeter label="Boutiques" item={usage.stores} />
          <UsageMeter label="Utilisateurs (propriétaire inclus)" item={usage.users} />
        </div>
      )}
      {(usage.stores.overLimit || usage.users.overLimit) && (
        <Alert tone="warning" className="mt-4">
          Votre organisation dépasse les limites de votre forfait. Rien n&apos;est supprimé : vos boutiques et utilisateurs existants restent
          utilisables, mais vous ne pouvez plus en ajouter sans passer à un forfait supérieur.
        </Alert>
      )}

      <ConfirmDialog
        open={confirmCancelSchedule}
        onClose={() => setConfirmCancelSchedule(false)}
        onConfirm={cancelSchedule}
        title="Annuler le changement de forfait ?"
        description={`Vous garderez le forfait ${planLabel(access.plan)} après l'échéance.`}
        confirmLabel="Annuler le changement"
      />
    </Card>
  );
}

/** Transaction en attente : référence, montant, instructions, annulation. */
export function PendingPayment({ payment, instructions, canManage }: { payment: Payment; instructions: string | null; canManage: boolean }) {
  const router = useRouter();
  const { push } = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const status = PAYMENT_STATUS[payment.statut];
  const received = payment.paiementRecuLe !== null;

  async function cancel() {
    const result = await sendJson(`/api/subscription/payments/${payment.id}/cancel`, {});
    if (!result.ok) return push(result.message, "error");
    push("La demande de paiement est annulée.");
    router.refresh();
  }

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(payment.referenceInterne ?? "");
      push("Référence copiée.");
    } catch {
      push("Copie impossible : notez la référence affichée.", "error");
    }
  }

  return (
    <Card className="border-amber-200/80 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon name="clock" className="h-4.5 w-4.5 text-amber-500" />
          <h2 className="text-[15px] font-semibold text-slate-900">État du paiement</h2>
        </div>
        <Badge tone={status.tone} dot>
          {received && payment.statut === "PENDING" ? "Reçu, activation en cours" : status.label}
        </Badge>
      </div>
      <p className="mt-3 text-sm text-slate-600">
        {payment.forfaitNom ?? payment.forfait} — {durationLabel(payment.dureeMois)}
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{formatMoney(payment.montant, payment.devise)}</p>
      {payment.referenceInterne && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-inset ring-slate-200/70">
          <div>
            <p className="text-xs text-slate-500">Référence à indiquer</p>
            <p className="font-mono text-sm font-semibold tracking-wide text-slate-900">{payment.referenceInterne}</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void copyReference()} aria-label="Copier la référence">
            <Icon name="copy" className="h-4 w-4" />
          </Button>
        </div>
      )}
      {instructions && <p className="mt-3 text-[13px] leading-relaxed text-slate-600">{instructions}</p>}
      <p className="mt-3 text-xs text-slate-500">
        Votre abonnement est activé dès que Rayon a confirmé la réception du paiement : un reçu et une notification vous sont alors envoyés.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          loading={refreshing}
          onClick={() => {
            setRefreshing(true);
            router.refresh();
            setTimeout(() => setRefreshing(false), 800);
          }}
        >
          <Icon name="history" className="h-4 w-4" />
          Actualiser
        </Button>
        {canManage && !received && (
          <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(true)}>
            Annuler la demande
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={cancel}
        title="Annuler cette demande de paiement ?"
        description="N'annulez pas si vous avez déjà envoyé l'argent : contactez plutôt Rayon avec la référence."
        confirmLabel="Annuler la demande"
        danger
      />
    </Card>
  );
}
