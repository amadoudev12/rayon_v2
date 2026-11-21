import { useState } from "react";
import { sendJson } from "@/lib/mutation";
import { Link, useRouter } from "@/lib/navigation";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { ReasonDialog } from "@/components/ui/ReasonDialog";
import { FormField, inputClass, selectClass } from "@/components/ui/FormField";
import { useToast } from "@/components/ui/ToastProvider";
import { SEGMENTED_ACTIVE, SEGMENTED_GROUP, SEGMENTED_IDLE, SEGMENTED_OPTION } from "@/components/ui/segmented";
import { DocumentActions } from "@/components/documents/DocumentActions";
import { receiptDocument } from "@/app/(app)/abonnement/receipt";
import { durationLabel, HISTORY_ACTIONS, PAYMENT_STATUS, planLabel, READ_ONLY_REASONS, STATE_LABELS, type Payment, type Receipt } from "@/lib/subscription";
import { AUDIT_ACTIONS, countryLabel, PLAN_FILTERS, usageTone, type OrganizationBilling } from "@/lib/admin-billing";
import { ConfirmPaymentModal, confirmable } from "./PaymentAdminActions";

const MIN_REASON = 5;
const HISTORY_EXTRA: Record<string, string> = {
  ADMIN_PLAN_GRANTED: "Forfait attribué par Rayon",
  ADMIN_PLAN_CHANGED: "Forfait modifié par Rayon",
  ADMIN_EXTENDED: "Échéance prolongée par Rayon",
  ADMIN_SUSPENDED: "Suspension par Rayon",
  ADMIN_REACTIVATED: "Réactivation par Rayon",
};

type Tab = "payments" | "receipts" | "history" | "interventions";

/** Attribution d'un forfait : avec une durée (période accordée) ou sans (changement de forfait). */
function AssignPlanModal({ open, onClose, organizationId, hasRunningPeriod }: { open: boolean; onClose: () => void; organizationId: number; hasRunningPeriod: boolean }) {
  const router = useRouter();
  const { push } = useToast();
  const [plan, setPlan] = useState("BUSINESS");
  const [months, setMonths] = useState(hasRunningPeriod ? "" : "1");
  const [motif, setMotif] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Sans période en cours, une durée est obligatoire (1 mois par défaut).
  const duration = hasRunningPeriod ? months : months || "1";

  async function submit() {
    if (motif.trim().length < MIN_REASON) return setError(`Motif obligatoire (${MIN_REASON} caractères au moins).`);
    setSaving(true);
    const result = await sendJson(`/api/admin/organizations/${organizationId}/subscription/assign`, { plan, months: duration ? Number(duration) : null, motif });
    setSaving(false);
    if (!result.ok) return setError(result.message);
    push("Forfait attribué.");
    setMotif("");
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={onClose} title="Attribuer un forfait" description="L'intervention est enregistrée dans le journal d'audit avec son motif.">
      {error && <Alert className="mb-4">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Forfait" htmlFor="assign-plan" required>
          <select id="assign-plan" className={selectClass} value={plan} onChange={(event) => setPlan(event.target.value)}>
            {PLAN_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Durée accordée" htmlFor="assign-months" hint={duration ? "Prolonge la période payée en cours, sinon commence aujourd'hui." : "Change seulement le forfait de la période en cours."}>
          <select id="assign-months" className={selectClass} value={duration} onChange={(event) => setMonths(event.target.value)}>
            {hasRunningPeriod && <option value="">Aucune (changer le forfait)</option>}
            {[1, 3, 6, 12].map((value) => (
              <option key={value} value={value}>
                {durationLabel(value)}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      <div className="mt-4">
        <FormField label="Motif" htmlFor="assign-reason" required>
          <textarea id="assign-reason" rows={3} maxLength={500} className={inputClass} value={motif} onChange={(event) => setMotif(event.target.value)} placeholder="Ex : paiement par virement reçu le 12/11, geste commercial validé…" />
        </FormField>
      </div>
      <ModalFooter className="mt-5">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Annuler
        </Button>
        <Button onClick={() => void submit()} loading={saving}>
          Attribuer
        </Button>
      </ModalFooter>
    </Modal>
  );
}

function ExtendModal({ open, onClose, organizationId, currentEnd }: { open: boolean; onClose: () => void; organizationId: number; currentEnd: string | null }) {
  const router = useRouter();
  const { push } = useToast();
  const [until, setUntil] = useState("");
  const [motif, setMotif] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!until) return setError("Choisissez la nouvelle échéance.");
    if (motif.trim().length < MIN_REASON) return setError(`Motif obligatoire (${MIN_REASON} caractères au moins).`);
    setSaving(true);
    // Fin de journée UTC du jour choisi.
    const result = await sendJson(`/api/admin/organizations/${organizationId}/subscription/extend`, { jusquAu: new Date(`${until}T23:59:59Z`).toISOString(), motif });
    setSaving(false);
    if (!result.ok) return setError(result.message);
    push("Échéance prolongée.");
    setMotif("");
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={onClose} title="Prolonger exceptionnellement" description={currentEnd ? `Échéance actuelle : ${formatDate(currentEnd, { dateStyle: "long" })}.` : undefined}>
      {error && <Alert className="mb-4">{error}</Alert>}
      <div className="space-y-4">
        <FormField label="Nouvelle échéance" htmlFor="extend-until" required>
          <input id="extend-until" type="date" className={inputClass} value={until} onChange={(event) => setUntil(event.target.value)} />
        </FormField>
        <FormField label="Motif" htmlFor="extend-reason" required>
          <textarea id="extend-reason" rows={3} maxLength={500} className={inputClass} value={motif} onChange={(event) => setMotif(event.target.value)} placeholder="Ex : compensation d'une panne du service" />
        </FormField>
      </div>
      <ModalFooter className="mt-5">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Annuler
        </Button>
        <Button onClick={() => void submit()} loading={saving}>
          Prolonger
        </Button>
      </ModalFooter>
    </Modal>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-slate-900">{children}</dd>
    </div>
  );
}

/**
 * Volet abonnement de la fiche d'une organisation (administration centrale) :
 * état, quotas, interventions avec motif, paiements, reçus, historique et
 * journal d'audit. Aucune intervention n'efface l'historique financier.
 */
export function SubscriptionAdminPanel({ organizationId, billing }: { organizationId: number; billing: OrganizationBilling }) {
  const router = useRouter();
  const { push } = useToast();
  const [tab, setTab] = useState<Tab>("payments");
  const [modal, setModal] = useState<"assign" | "extend" | "suspend" | "reactivate" | "trial" | null>(null);
  const [toConfirm, setToConfirm] = useState<Payment | null>(null);
  const [openReceipt, setOpenReceipt] = useState<Receipt | null>(null);
  const { access, subscription, usage } = billing;
  const state = STATE_LABELS[access.state];
  const suspended = access.reason === "SUSPENDED";
  const runningPeriod = subscription !== null && access.state === "ACTIVE";
  const currentEnd = subscription ? (subscription.statut === "TRIAL" ? (subscription.essaiFinLe ?? subscription.periodeFin) : subscription.periodeFin) : null;

  async function reasonAction(path: string, motif: string, success: string) {
    const result = await sendJson(`/api/admin/organizations/${organizationId}/subscription/${path}`, { motif });
    if (!result.ok) return result.message;
    push(success);
    router.refresh();
  }

  const tabs: { value: Tab; label: string }[] = [
    { value: "payments", label: `Paiements (${billing.payments.length})` },
    { value: "receipts", label: `Reçus (${billing.receipts.length})` },
    { value: "history", label: "Historique" },
    { value: "interventions", label: "Interventions" },
  ];

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader
          title="Abonnement"
          action={
            <Badge dot tone={state.tone}>
              {suspended ? "Suspendu" : state.label}
            </Badge>
          }
        />
        <div className="px-5 py-3">
          <dl className="divide-y divide-slate-100">
            <Fact label="Pays">{countryLabel(billing.pays)}</Fact>
            <Fact label="Forfait">{access.state === "UNMANAGED" ? "Sans abonnement (illimité)" : planLabel(access.plan)}</Fact>
            {subscription?.essaiDebutLe && <Fact label="Essai démarré le">{formatDate(subscription.essaiDebutLe)}</Fact>}
            {access.periodEnd && <Fact label={subscription?.statut === "TRIAL" ? "Fin de l'essai" : "Échéance"}>{formatDate(access.periodEnd, { dateStyle: "long" })}</Fact>}
            {access.graceEndsAt && <Fact label="Fin de la grâce">{formatDate(access.graceEndsAt)}</Fact>}
            {access.scheduledPlan && access.scheduledAt && (
              <Fact label="Programmé">
                {planLabel(access.scheduledPlan)} le {formatDate(access.scheduledAt)}
              </Fact>
            )}
            <Fact label="Boutiques">
              <Badge tone={usageTone(usage.stores.used, usage.stores.limit)}>
                {usage.stores.used} / {usage.stores.limit ?? "∞"}
              </Badge>
            </Fact>
            <Fact label="Utilisateurs">
              <Badge tone={usageTone(usage.users.used, usage.users.limit)}>
                {usage.users.used} / {usage.users.limit ?? "∞"}
              </Badge>
            </Fact>
          </dl>
          {access.reason && access.reason !== "SUSPENDED" && <p className="mt-2 text-xs text-red-600">{READ_ONLY_REASONS[access.reason]}</p>}
          {suspended && subscription?.motifSuspension && (
            <Alert tone="warning" className="mt-3">
              Suspendu le {subscription.suspenduLe ? formatDate(subscription.suspenduLe) : "—"} : {subscription.motifSuspension}
            </Alert>
          )}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-4">
          {!subscription && (
            <Button size="sm" variant="secondary" onClick={() => setModal("trial")}>
              Accorder l&apos;essai
            </Button>
          )}
          {!suspended && (
            <Button size="sm" onClick={() => setModal("assign")}>
              Attribuer un forfait
            </Button>
          )}
          {subscription && (
            <Button size="sm" variant="secondary" onClick={() => setModal("extend")}>
              Prolonger
            </Button>
          )}
          {subscription && !suspended && (
            <Button size="sm" variant="danger-outline" onClick={() => setModal("suspend")}>
              Suspendre
            </Button>
          )}
          {suspended && (
            <Button size="sm" onClick={() => setModal("reactivate")}>
              Réactiver
            </Button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden lg:col-span-2">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-[15px] font-semibold text-slate-900">Facturation</h3>
          <div className={SEGMENTED_GROUP} role="tablist" aria-label="Facturation">
            {tabs.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={tab === item.value}
                onClick={() => setTab(item.value)}
                className={`${SEGMENTED_OPTION} ${tab === item.value ? SEGMENTED_ACTIVE : SEGMENTED_IDLE}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {tab === "payments" &&
          (billing.payments.length === 0 ? (
            <EmptyState compact icon="creditCard" title="Aucun paiement" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {billing.payments.map((payment) => (
                <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">
                      <span className="font-mono text-[13px]">{payment.referenceInterne ?? `#${payment.id}`}</span> · {payment.forfaitNom ?? payment.forfait} ·{" "}
                      {durationLabel(payment.dureeMois)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(payment.creeLe)}
                      {payment.motif ? ` · ${payment.motif}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular font-medium text-slate-900">{formatMoney(payment.montantRecu ?? payment.montant, payment.devise)}</span>
                    <Badge dot tone={PAYMENT_STATUS[payment.statut].tone}>
                      {PAYMENT_STATUS[payment.statut].label}
                    </Badge>
                    {confirmable(payment) && (
                      <Button size="sm" onClick={() => setToConfirm(payment)}>
                        Confirmer
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {tab === "receipts" &&
          (billing.receipts.length === 0 ? (
            <EmptyState compact icon="receipt" title="Aucun reçu" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {billing.receipts.map((receipt) => (
                <li key={receipt.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div>
                    <p className="font-mono text-[13px] font-medium text-slate-900">{receipt.numero}</p>
                    <p className="text-xs text-slate-500">
                      {receipt.forfaitNom ?? receipt.forfait} · {formatDate(receipt.periodeDebut)} → {formatDate(receipt.periodeFin)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular font-medium text-slate-900">{formatMoney(receipt.montant, receipt.devise)}</span>
                    <Button size="sm" variant="secondary" onClick={() => setOpenReceipt(receipt)}>
                      Voir
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {tab === "history" &&
          (billing.history.length === 0 ? (
            <EmptyState compact icon="history" title="Aucun événement" />
          ) : (
            <ol className="divide-y divide-slate-100">
              {billing.history.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{HISTORY_EXTRA[entry.action] ?? HISTORY_ACTIONS[entry.action] ?? entry.action}</p>
                    <p className="text-xs text-slate-500">
                      {entry.ancienForfait && entry.ancienForfait !== entry.nouveauForfait ? `${planLabel(entry.ancienForfait)} → ${planLabel(entry.nouveauForfait)}` : planLabel(entry.nouveauForfait)}
                      {entry.nouvellePeriodeFin && ` · échéance ${formatDate(entry.nouvellePeriodeFin)}`}
                      {entry.effectuePar && ` · ${entry.effectuePar.prenom} ${entry.effectuePar.nom}${entry.effectuePar.superAdmin ? " (Rayon)" : ""}`}
                    </p>
                    {entry.motif && <p className="mt-0.5 text-xs text-slate-600">Motif : {entry.motif}</p>}
                  </div>
                  <time className="shrink-0 text-xs text-slate-400">{formatDateTime(entry.creeLe)}</time>
                </li>
              ))}
            </ol>
          ))}

        {tab === "interventions" &&
          (billing.interventions.length === 0 ? (
            <EmptyState compact icon="shield" title="Aucune intervention" />
          ) : (
            <>
              <ol className="divide-y divide-slate-100">
                {billing.interventions.map((entry) => (
                  <li key={entry.id} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">{AUDIT_ACTIONS[entry.action] ?? entry.action}</p>
                      <p className="text-xs text-slate-500">
                        par {entry.admin.prenom} {entry.admin.nom}
                        {entry.motif ? ` · ${entry.motif}` : ""}
                      </p>
                    </div>
                    <time className="shrink-0 text-xs text-slate-400">{formatDateTime(entry.creeLe)}</time>
                  </li>
                ))}
              </ol>
              <div className="border-t border-slate-100 px-5 py-2.5 text-right">
                <Link href={`/admin/journal?organizationId=${organizationId}`} className="text-[13px] font-medium text-brand-600 hover:text-brand-700">
                  Voir dans le journal d&apos;audit
                </Link>
              </div>
            </>
          ))}
      </Card>

      <AssignPlanModal open={modal === "assign"} onClose={() => setModal(null)} organizationId={organizationId} hasRunningPeriod={runningPeriod} />
      <ExtendModal open={modal === "extend"} onClose={() => setModal(null)} organizationId={organizationId} currentEnd={currentEnd} />
      <ReasonDialog
        open={modal === "suspend"}
        onClose={() => setModal(null)}
        title="Suspendre l'abonnement ?"
        description="L'organisation passe en lecture seule (distinct d'une expiration) ; ses données sont conservées et son propriétaire est notifié."
        confirmLabel="Suspendre"
        placeholder="Motif de la suspension (5 caractères au moins)"
        danger
        onConfirm={(motif) => reasonAction("suspend", motif, "Abonnement suspendu.")}
      />
      <ReasonDialog
        open={modal === "reactivate"}
        onClose={() => setModal(null)}
        title="Réactiver l'abonnement ?"
        description="Le statut d'avant la suspension est rétabli."
        confirmLabel="Réactiver"
        placeholder="Motif de la réactivation"
        onConfirm={(motif) => reasonAction("reactivate", motif, "Abonnement réactivé.")}
      />
      <ReasonDialog
        open={modal === "trial"}
        onClose={() => setModal(null)}
        title="Accorder l'essai gratuit ?"
        description="14 jours avec les droits Premium. L'essai est unique : il ne pourra pas être accordé de nouveau."
        confirmLabel="Accorder l'essai"
        placeholder="Ex : organisation inscrite avant le lancement des abonnements"
        onConfirm={(motif) => reasonAction("trial", motif, "Essai gratuit accordé.")}
      />
      <ConfirmPaymentModal payment={toConfirm} onClose={() => setToConfirm(null)} />
      <Modal open={openReceipt !== null} onClose={() => setOpenReceipt(null)} title={openReceipt ? `Reçu ${openReceipt.numero}` : "Reçu"}>
        {openReceipt && (
          <>
            <p className="text-sm text-slate-600">
              {openReceipt.forfaitNom ?? openReceipt.forfait} · {formatMoney(openReceipt.montant, openReceipt.devise)} · confirmé le {formatDateTime(openReceipt.confirmeLe)}
            </p>
            <ModalFooter className="mt-5 flex-wrap">
              <DocumentActions document={receiptDocument(openReceipt)} />
            </ModalFooter>
          </>
        )}
      </Modal>
    </div>
  );
}
