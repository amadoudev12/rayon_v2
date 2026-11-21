import { useEffect, useState } from "react";
import { useRouter } from "@/lib/navigation";
import { sendJson } from "@/lib/mutation";
import { formatDate, formatMoney } from "@/lib/format";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { durationLabel, planLabel, PURCHASE_KINDS, type Payment, type Quote } from "@/lib/subscription";

export type PurchaseRequest = { type: "PERIOD"; plan: string; months: number } | { type: "UPGRADE"; plan: string };

type PaymentStart = { payment: Payment; instructions: string | null; redirectUrl: string | null };

const long = (value: string) => formatDate(value, { dateStyle: "long" });

function Row({ label, children, strong = false }: { label: string; children: React.ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-start justify-between gap-4 py-2 text-sm ${strong ? "border-t border-slate-200 pt-3" : ""}`}>
      <span className={strong ? "font-semibold text-slate-900" : "text-slate-500"}>{label}</span>
      <span className={`text-right ${strong ? "text-lg font-semibold tabular-nums text-slate-900" : "font-medium text-slate-900"}`}>{children}</span>
    </div>
  );
}

/**
 * Récapitulatif de commande puis paiement. Le montant et la période sont
 * ceux du devis CALCULÉ PAR LE SERVEUR ; l'interface ne calcule rien.
 * Le paiement ne modifie l'abonnement qu'une fois confirmé.
 */
export function CheckoutModal({ request, onClose }: { request: PurchaseRequest | null; onClose: () => void }) {
  const router = useRouter();
  const requestKey = request ? JSON.stringify(request) : null;
  // Devis rattaché à la demande qui l'a produit : une autre demande l'invalide.
  const [loaded, setLoaded] = useState<{ key: string; quote: Quote | null; error: string | null } | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [started, setStarted] = useState<{ key: string; data: PaymentStart } | null>(null);
  const current = loaded?.key === requestKey ? loaded : null;
  const quote = current?.quote ?? null;
  const error = payError ?? current?.error ?? null;
  const startedPayment = started?.key === requestKey ? started.data : null;

  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;
    void sendJson<Quote>("/api/subscription/quote", JSON.parse(requestKey)).then((result) => {
      if (cancelled) return;
      setLoaded({ key: requestKey, quote: result.ok ? result.data : null, error: result.ok ? null : result.message });
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  async function pay() {
    if (!request || !requestKey) return;
    setPaying(true);
    setPayError(null);
    const result = await sendJson<PaymentStart>("/api/subscription/payments", request);
    setPaying(false);
    if (!result.ok) return setPayError(result.message);
    if (result.data.redirectUrl) {
      // Paiement en ligne : page du prestataire. Le retour sur Rayon n'est pas une preuve de paiement.
      window.location.assign(result.data.redirectUrl);
      return;
    }
    setStarted({ key: requestKey, data: result.data });
  }

  function close() {
    if (startedPayment) router.refresh();
    setPayError(null);
    onClose();
  }

  const title = startedPayment ? "Demande de paiement enregistrée" : "Récapitulatif de la commande";

  return (
    <Modal open={request !== null} onClose={close} title={title} size="md">
      {startedPayment ? (
        <div className="space-y-4">
          <Alert tone="success">
            Votre demande est enregistrée. Effectuez le paiement en indiquant la référence ci-dessous : votre abonnement sera activé dès sa
            confirmation, et vous recevrez un reçu.
          </Alert>
          <div className="rounded-xl bg-slate-50 p-4 text-center ring-1 ring-inset ring-slate-200/70">
            <p className="text-xs text-slate-500">Montant à payer</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{formatMoney(startedPayment.payment.montant, startedPayment.payment.devise)}</p>
            <p className="mt-3 text-xs text-slate-500">Référence à indiquer</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tracking-wider text-slate-900">{startedPayment.payment.referenceInterne}</p>
          </div>
          {startedPayment.instructions && <p className="text-sm leading-relaxed text-slate-600">{startedPayment.instructions}</p>}
          <ModalFooter>
            <Button onClick={close}>J&apos;ai compris</Button>
          </ModalFooter>
        </div>
      ) : (
        <div>
          {error && <Alert className="mb-4">{error}</Alert>}
          {!quote && !error && (
            <div className="space-y-3" aria-busy>
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-8 w-1/3" />
            </div>
          )}
          {quote && (
            <dl>
              <Row label="Forfait">{quote.planName ?? planLabel(quote.plan)}</Row>
              <Row label="Opération">{PURCHASE_KINDS[quote.kind]}</Row>
              {quote.kind === "UPGRADE" ? (
                <>
                  <Row label="Forfait actuel">{quote.previousPlanName ?? planLabel(quote.previousPlan)}</Row>
                  <Row label="Jours restants">{quote.remainingDays} jours, jusqu&apos;au {long(quote.periodEnd)}</Row>
                </>
              ) : (
                <>
                  <Row label="Durée">{durationLabel(quote.months)}</Row>
                  <Row label="Validité">
                    du {long(quote.periodStart)}
                    <br />
                    au {long(quote.periodEnd)}
                  </Row>
                </>
              )}
              <Row label="Montant à payer" strong>
                {formatMoney(quote.amount, quote.currency)}
              </Row>
            </dl>
          )}
          {quote?.kind === "UPGRADE" && (
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Montant au prorata des jours restants. Le nouveau forfait s&apos;applique dès la confirmation du paiement ; votre date
              d&apos;expiration ne change pas.
            </p>
          )}
          {quote?.scheduledPlan && quote.scheduledAt && (
            <Alert tone="info" className="mt-3">
              Le forfait {planLabel(quote.scheduledPlan)} prendra effet le {long(quote.scheduledAt)}, à la fin de votre période actuelle.
            </Alert>
          )}
          {quote && quote.kind !== "UPGRADE" && (
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {quote.kind === "RENEWAL" && quote.previousPlan
                ? "La nouvelle période s'ajoute à la suite de la précédente : les jours déjà payés ne sont pas perdus."
                : "La période commence à la confirmation du paiement."}{" "}
              Prix sans remise, calculé par Rayon.
            </p>
          )}
          <ModalFooter>
            <Button variant="secondary" onClick={close}>
              Annuler
            </Button>
            <Button onClick={() => void pay()} loading={paying} disabled={!quote}>
              <Icon name="creditCard" className="h-4 w-4" />
              {quote ? `Payer ${formatMoney(quote.amount, quote.currency)}` : "Payer"}
            </Button>
          </ModalFooter>
        </div>
      )}
    </Modal>
  );
}
