import { useState } from "react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { loadPage } from "@/lib/api";
import { sendJson } from "@/lib/mutation";
import { Link, usePathname, useRouter, useSearchParams, useSearchParamsRecord } from "@/lib/navigation";
import { formatDate, formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectFilter } from "@/components/ui/SelectFilter";
import { inputClass } from "@/components/ui/FormField";
import { Table, TableContainer, Td, Th, Thead, Tr } from "@/components/ui/Table";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmPaymentModal, confirmable, PaymentDetailModal, rejectable, RejectPaymentDialog } from "@/components/admin/PaymentAdminActions";
import { durationLabel, PAYMENT_STATUS, PURCHASE_KINDS } from "@/lib/subscription";
import { PAYMENT_STATUS_FILTERS, PLAN_FILTERS, type AdminPayment } from "@/lib/admin-billing";

type Anomalies = {
  underReview: AdminPayment[];
  receivedNotActivated: AdminPayment[];
  withoutReceipt: AdminPayment[];
  shortPaid: AdminPayment[];
  stalePending: number;
  rejectedNotifications: number;
};

type PageData = {
  items: AdminPayment[];
  total: number;
  confirmedAmount: number;
  anomalies: Anomalies;
  filters: { status: string; plan: string; search: string; from: string; to: string; organizationId: number | null };
  page: number;
  totalPages: number;
};

export function loader({ request }: LoaderFunctionArgs) {
  return loadPage<PageData>("/admin/paiements", request);
}

/** Filtre de période (dates incluses) dans l'adresse de la page. */
function DateRange() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  function set(name: "from" | "to", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(name, value);
    else params.delete(name);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }
  return (
    <div className="flex items-center gap-2">
      <input type="date" aria-label="Du" className={`${inputClass} h-9 w-auto py-0`} value={searchParams.get("from") ?? ""} onChange={(event) => set("from", event.target.value)} />
      <span className="text-xs text-slate-400">au</span>
      <input type="date" aria-label="Au" className={`${inputClass} h-9 w-auto py-0`} value={searchParams.get("to") ?? ""} onChange={(event) => set("to", event.target.value)} />
    </div>
  );
}

function AnomalyRow({ payment, label, onOpen }: { payment: AdminPayment; label: string; onOpen: (payment: AdminPayment) => void }) {
  return (
    <li className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">
          {payment.organisation?.nom ?? "—"} · <span className="font-mono text-[13px]">{payment.referenceInterne ?? `#${payment.id}`}</span>
        </p>
        <p className="truncate text-xs text-slate-500">
          {label}
          {payment.motif ? ` — ${payment.motif}` : ""}
        </p>
      </div>
      <Button size="sm" variant="secondary" onClick={() => onOpen(payment)}>
        Examiner
      </Button>
    </li>
  );
}

/** Transactions d'abonnement : filtres, incohérences, confirmation des paiements reçus (cahier §12.4). */
export default function AdminPaymentsPage() {
  const params = useSearchParamsRecord();
  const router = useRouter();
  const { push } = useToast();
  const { items, total, confirmedAmount, anomalies, filters, page, totalPages } = useLoaderData<PageData>();
  const [detailId, setDetailId] = useState<number | null>(null);
  const [toConfirm, setToConfirm] = useState<AdminPayment | null>(null);
  const [toReject, setToReject] = useState<AdminPayment | null>(null);
  const [reconciling, setReconciling] = useState(false);

  const anomalyRows = [
    ...anomalies.receivedNotActivated.map((payment) => ({ payment, label: "Argent reçu, abonnement non activé" })),
    ...anomalies.underReview.map((payment) => ({ payment, label: "En vérification" })),
    ...anomalies.shortPaid.map((payment) => ({ payment, label: "Confirmé avec un montant inférieur au montant dû" })),
    ...anomalies.withoutReceipt.map((payment) => ({ payment, label: "Confirmé sans reçu" })),
  ];

  async function reconcile() {
    setReconciling(true);
    const result = await sendJson<{ activated: number; underReview: number; expired: number; errors: number }>("/api/admin/subscription-payments/reconcile", {});
    setReconciling(false);
    if (!result.ok) return push(result.message, "error");
    push(`Rapprochement terminé : ${result.data.activated} activé(s), ${result.data.underReview} en vérification, ${result.data.expired} expirée(s).`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Paiements"
        description="Transactions d'abonnement, paiements à confirmer et incohérences."
        action={
          <Button variant="secondary" onClick={() => void reconcile()} loading={reconciling}>
            <Icon name="history" className="h-4 w-4" />
            Lancer le rapprochement
          </Button>
        }
      />

      {(anomalyRows.length > 0 || anomalies.stalePending > 0 || anomalies.rejectedNotifications > 0) && (
        <Card className="border-amber-200/80">
          <CardHeader
            title="À traiter"
            description={[
              anomalies.stalePending > 0 ? `${anomalies.stalePending} transaction(s) en attente depuis plus de 48 h` : null,
              anomalies.rejectedNotifications > 0 ? `${anomalies.rejectedNotifications} notification(s) de prestataire rejetée(s) sur 7 jours` : null,
            ]
              .filter(Boolean)
              .join(" · ") || "Paiements reçus qui demandent une décision."}
          />
          {anomalyRows.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {anomalyRows.map(({ payment, label }) => (
                <AnomalyRow key={`${label}-${payment.id}`} payment={payment} label={label} onOpen={(row) => setDetailId(row.id)} />
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <SearchInput placeholder="Référence, n° d'opération, organisation…" />
          <SelectFilter paramName="status" options={PAYMENT_STATUS_FILTERS} placeholder="Tous les statuts" />
          <SelectFilter paramName="plan" options={PLAN_FILTERS} placeholder="Tous les forfaits" />
          <DateRange />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-2.5 text-[13px] text-slate-500">
          <span>
            {total} transaction(s)
            {filters.organizationId ? (
              <>
                {" "}
                pour une organisation ·{" "}
                <Link href="/admin/paiements" className="font-medium text-brand-600 hover:text-brand-700">
                  voir toutes
                </Link>
              </>
            ) : null}
          </span>
          <span>
            Confirmé sur la sélection : <strong className="tabular text-slate-900">{formatMoney(confirmedAmount)}</strong>
          </span>
        </div>
        {items.length === 0 ? (
          <EmptyState icon="creditCard" title="Aucune transaction" />
        ) : (
          <TableContainer>
            <Table>
              <Thead>
                <Th>Date</Th>
                <Th>Organisation</Th>
                <Th>Référence</Th>
                <Th>Achat</Th>
                <Th className="text-right">Montant</Th>
                <Th>Statut</Th>
                <Th>{""}</Th>
              </Thead>
              <tbody>
                {items.map((payment) => {
                  const status = PAYMENT_STATUS[payment.statut];
                  const received = payment.statut === "PENDING" && payment.paiementRecuLe !== null;
                  return (
                    <Tr key={payment.id} onClick={() => setDetailId(payment.id)}>
                      <Td>{formatDate(payment.creeLe)}</Td>
                      <Td>{payment.organisation?.nom ?? "—"}</Td>
                      <Td>
                        <span className="font-mono text-[13px]">{payment.referenceInterne ?? `#${payment.id}`}</span>
                        {payment.referenceExterne && <p className="font-mono text-[11px] text-slate-400">{payment.referenceExterne}</p>}
                      </Td>
                      <Td>
                        {payment.forfaitNom ?? payment.forfait ?? "—"} · {payment.typeAchat === "UPGRADE" ? PURCHASE_KINDS.UPGRADE : durationLabel(payment.dureeMois)}
                      </Td>
                      <Td className="tabular text-right">
                        {formatMoney(payment.montantRecu ?? payment.montant, payment.devise)}
                        {payment.montantRecu !== null && payment.montantRecu !== payment.montant && (
                          <p className="text-[11px] text-slate-400">dû {formatMoney(payment.montant, payment.devise)}</p>
                        )}
                      </Td>
                      <Td>
                        <Badge dot tone={received ? "warning" : status.tone}>
                          {received ? "Reçu, non activé" : status.label}
                        </Badge>
                      </Td>
                      <Td className="text-right">
                        <span className="inline-flex gap-1" onClick={(event) => event.stopPropagation()}>
                          {confirmable(payment) && (
                            <Button size="sm" onClick={() => setToConfirm(payment)}>
                              Confirmer
                            </Button>
                          )}
                          {rejectable(payment) && payment.paiementRecuLe === null && (
                            <Button size="sm" variant="ghost" onClick={() => setToReject(payment)}>
                              Refuser
                            </Button>
                          )}
                        </span>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </TableContainer>
        )}
        <Pagination basePath="/admin/paiements" searchParams={params} page={page} totalPages={totalPages} total={total} />
      </Card>

      <PaymentDetailModal paymentId={detailId} onClose={() => setDetailId(null)} />
      <ConfirmPaymentModal payment={toConfirm} onClose={() => setToConfirm(null)} />
      <RejectPaymentDialog payment={toReject} onClose={() => setToReject(null)} />
    </div>
  );
}
