import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { sendJson } from "@/lib/mutation";
import { useRouter } from "@/lib/navigation";
import { formatDateTime, formatMoney } from "@/lib/format";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { FormField, inputClass, selectClass } from "@/components/ui/FormField";
import { ReasonDialog } from "@/components/ui/ReasonDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { DocumentActions } from "@/components/documents/DocumentActions";
import { receiptDocument } from "@/app/(app)/abonnement/receipt";
import { durationLabel, PAYMENT_METHODS, PAYMENT_STATUS, PURCHASE_KINDS, type Payment, type Receipt } from "@/lib/subscription";
import { EVENT_LABELS } from "@/lib/admin-billing";

type PaymentDetail = Payment & {
  organisation: { id: number; nom: string } | null;
  recu: (Receipt & { forfaitNom: string | null }) | null;
  evenements: { id: number; type: string; statutTraitement: string; erreur: string | null; creeLe: string; effectuePar: { prenom: string; nom: string } | null }[];
};

type ActivationResult = { status: "SUCCEEDED" | "UNDER_REVIEW" | "IGNORED"; replay?: boolean; reason?: string };

const today = () => new Date().toISOString().slice(0, 10);

/** Statuts sur lesquels l'administration peut confirmer la réception de l'argent. */
export const confirmable = (payment: Pick<Payment, "statut">) => ["PENDING", "UNDER_REVIEW", "CANCELLED"].includes(payment.statut);
export const rejectable = (payment: Pick<Payment, "statut">) => ["PENDING", "UNDER_REVIEW", "CANCELLED"].includes(payment.statut);

/**
 * Confirmation d'un paiement Mobile Money reçu hors ligne : montant reçu,
 * moyen, référence de l'opération, date de réception. Le serveur active
 * l'abonnement une seule fois, émet le reçu, ou met en vérification.
 */
export function ConfirmPaymentModal({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState({ montantRecu: "", moyenPaiement: "WAVE", referenceExterne: "", recuLe: today(), note: "" });
  const [trackedId, setTrackedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (payment && payment.id !== trackedId) {
    setTrackedId(payment.id);
    setForm({ montantRecu: String(payment.montantRecu ?? payment.montant), moyenPaiement: payment.moyenPaiement ?? "WAVE", referenceExterne: payment.referenceExterne ?? "", recuLe: today(), note: "" });
    setError(null);
  }

  async function submit() {
    if (!payment) return;
    setSaving(true);
    setError(null);
    // Date de réception : midi UTC du jour choisi (jamais dans le futur pour aujourd'hui).
    const day = form.recuLe === today() ? new Date() : new Date(`${form.recuLe}T12:00:00Z`);
    const result = await sendJson<ActivationResult>(`/api/admin/subscription-payments/${payment.id}/confirm`, {
      montantRecu: Number(form.montantRecu),
      moyenPaiement: form.moyenPaiement,
      referenceExterne: form.referenceExterne,
      recuLe: day.toISOString(),
      note: form.note || undefined,
    });
    setSaving(false);
    if (!result.ok) return setError(result.message);
    if (result.data.status === "SUCCEEDED") push(result.data.replay ? "Ce paiement était déjà confirmé : aucun nouveau traitement." : "Paiement confirmé : abonnement activé et reçu émis.");
    else push(`Paiement mis en vérification : ${result.data.reason ?? "à examiner"}`, "error");
    onClose();
    router.refresh();
  }

  return (
    <Modal open={payment !== null} onClose={onClose} title="Confirmer la réception du paiement" description={payment ? `${payment.referenceInterne ?? `#${payment.id}`} · montant dû ${formatMoney(payment.montant, payment.devise)}` : undefined}>
      {error && <Alert className="mb-4">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Montant reçu (FCFA)" htmlFor="montantRecu" required>
          <input id="montantRecu" type="number" min={1} inputMode="numeric" className={inputClass} value={form.montantRecu} onChange={(event) => setForm({ ...form, montantRecu: event.target.value })} />
        </FormField>
        <FormField label="Moyen de paiement" htmlFor="moyenPaiement" required>
          <select id="moyenPaiement" className={selectClass} value={form.moyenPaiement} onChange={(event) => setForm({ ...form, moyenPaiement: event.target.value })}>
            {Object.entries(PAYMENT_METHODS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Référence de l'opération" htmlFor="referenceExterne" required hint="N° de transaction Mobile Money ou bancaire.">
          <input id="referenceExterne" className={inputClass} value={form.referenceExterne} onChange={(event) => setForm({ ...form, referenceExterne: event.target.value })} />
        </FormField>
        <FormField label="Reçu le" htmlFor="recuLe" required hint="Détermine le début de période après la grâce.">
          <input id="recuLe" type="date" max={today()} className={inputClass} value={form.recuLe} onChange={(event) => setForm({ ...form, recuLe: event.target.value })} />
        </FormField>
      </div>
      <div className="mt-4">
        <FormField label="Note (facultative)" htmlFor="note">
          <textarea id="note" rows={2} maxLength={500} className={inputClass} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
        </FormField>
      </div>
      <ModalFooter className="mt-5">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Annuler
        </Button>
        <Button onClick={() => void submit()} loading={saving} disabled={!form.montantRecu || form.referenceExterne.trim().length < 3}>
          Confirmer le paiement
        </Button>
      </ModalFooter>
    </Modal>
  );
}

/** Refus d'une transaction non payée (motif obligatoire, aucun effet sur l'abonnement). */
export function RejectPaymentDialog({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  const router = useRouter();
  const { push } = useToast();
  return (
    <ReasonDialog
      open={payment !== null}
      onClose={onClose}
      title="Refuser cette transaction ?"
      description="Elle passera en échec, sans effet sur l'abonnement. L'historique est conservé."
      confirmLabel="Refuser"
      placeholder="Ex : aucun versement reçu après relance"
      danger
      onConfirm={async (motif) => {
        if (!payment) return;
        const result = await sendJson(`/api/admin/subscription-payments/${payment.id}/reject`, { motif });
        if (!result.ok) return result.message;
        push("Transaction refusée.");
        router.refresh();
      }}
    />
  );
}

/** Détail d'une transaction : montants, références, événements, reçu. */
export function PaymentDetailModal({ paymentId, onClose }: { paymentId: number | null; onClose: () => void }) {
  const [loaded, setLoaded] = useState<{ id: number; detail: PaymentDetail | null; error: string | null } | null>(null);
  const current = loaded?.id === paymentId ? loaded : null;

  useEffect(() => {
    if (paymentId === null) return;
    let cancelled = false;
    void apiFetch(`/api/admin/subscription-payments/${paymentId}`)
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as { data?: PaymentDetail; message?: string } | null;
        if (!cancelled) setLoaded({ id: paymentId, detail: response.ok ? (body?.data ?? null) : null, error: response.ok ? null : (body?.message ?? "Chargement impossible.") });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ id: paymentId, detail: null, error: "Connexion au serveur impossible." });
      });
    return () => {
      cancelled = true;
    };
  }, [paymentId]);

  const detail = current?.detail ?? null;
  return (
    <Modal open={paymentId !== null} onClose={onClose} title={detail ? `Transaction ${detail.referenceInterne ?? `#${detail.id}`}` : "Transaction"} size="lg">
      {current?.error && <Alert>{current.error}</Alert>}
      {!current && (
        <div className="space-y-3">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      )}
      {detail && (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500">Organisation</dt>
              <dd className="font-medium text-slate-900">{detail.organisation?.nom ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Statut</dt>
              <dd>
                <Badge dot tone={PAYMENT_STATUS[detail.statut].tone}>
                  {PAYMENT_STATUS[detail.statut].label}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Achat</dt>
              <dd className="font-medium text-slate-900">
                {detail.forfaitNom ?? detail.forfait} · {detail.typeAchat === "UPGRADE" ? PURCHASE_KINDS.UPGRADE : durationLabel(detail.dureeMois)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Montant dû</dt>
              <dd className="tabular font-medium text-slate-900">{formatMoney(detail.montant, detail.devise)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Montant reçu</dt>
              <dd className="tabular font-medium text-slate-900">{detail.montantRecu === null ? "—" : formatMoney(detail.montantRecu, detail.devise)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Moyen</dt>
              <dd className="font-medium text-slate-900">{detail.moyenPaiement ? (PAYMENT_METHODS[detail.moyenPaiement] ?? detail.moyenPaiement) : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Prestataire</dt>
              <dd className="font-medium text-slate-900">{detail.fournisseur === "MANUEL" ? "Paiement hors ligne" : detail.fournisseur}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Référence de l&apos;opération</dt>
              <dd className="font-mono text-[13px] text-slate-900">{detail.referenceExterne ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Créée le</dt>
              <dd className="text-slate-900">{formatDateTime(detail.creeLe)}</dd>
            </div>
          </dl>
          {detail.motif && <Alert tone={detail.statut === "UNDER_REVIEW" ? "warning" : "info"}>{detail.motif}</Alert>}

          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Journal de la transaction</h3>
            <ol className="divide-y divide-slate-100 rounded-lg ring-1 ring-inset ring-slate-200/70">
              {detail.evenements.map((event) => (
                <li key={event.id} className="flex items-start justify-between gap-3 px-3 py-2 text-[13px]">
                  <div>
                    <p className="font-medium text-slate-800">
                      {EVENT_LABELS[event.type] ?? event.type}
                      {event.statutTraitement === "REJECTED" && <span className="ml-1.5 text-red-600">(rejetée)</span>}
                    </p>
                    {event.erreur && <p className="text-xs text-red-600">{event.erreur}</p>}
                    {event.effectuePar && <p className="text-xs text-slate-500">par {`${event.effectuePar.prenom} ${event.effectuePar.nom}`}</p>}
                  </div>
                  <time className="shrink-0 text-xs text-slate-400">{formatDateTime(event.creeLe)}</time>
                </li>
              ))}
            </ol>
          </div>

          {detail.recu && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50/60 px-3 py-2.5 ring-1 ring-inset ring-emerald-200/70">
              <p className="text-sm text-emerald-800">
                Reçu <strong>{detail.recu.numero}</strong> émis le {formatDateTime(detail.recu.emisLe)}
              </p>
              <div className="flex flex-wrap gap-2">
                <DocumentActions document={receiptDocument(detail.recu)} />
              </div>
            </div>
          )}
        </div>
      )}
      <ModalFooter className="mt-5">
        <Button variant="secondary" onClick={onClose}>
          Fermer
        </Button>
      </ModalFooter>
    </Modal>
  );
}
