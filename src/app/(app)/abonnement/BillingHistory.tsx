import { useState } from "react";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { Table, TableContainer, Td, Th, Thead, Tr } from "@/components/ui/Table";
import { DocumentActions } from "@/components/documents/DocumentActions";
import { SEGMENTED_ACTIVE, SEGMENTED_GROUP, SEGMENTED_IDLE, SEGMENTED_OPTION } from "@/components/ui/segmented";
import {
  durationLabel,
  HISTORY_ACTIONS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  planLabel,
  PURCHASE_KINDS,
  type HistoryEntry,
  type Payment,
  type Receipt,
} from "@/lib/subscription";
import { receiptDocument } from "./receipt";

type Tab = "payments" | "receipts" | "history";
const TABS: { value: Tab; label: string }[] = [
  { value: "payments", label: "Paiements" },
  { value: "receipts", label: "Reçus" },
  { value: "history", label: "Historique de l'abonnement" },
];

const short = (value: string) => formatDate(value, { dateStyle: "medium" });

function ReceiptModal({ receipt, onClose }: { receipt: Receipt | null; onClose: () => void }) {
  return (
    <Modal open={receipt !== null} onClose={onClose} title={receipt ? `Reçu ${receipt.numero}` : "Reçu"} size="md">
      {receipt && (
        <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Organisation</dt>
              <dd className="font-medium text-slate-900">{receipt.nomOrganisation}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Montant payé</dt>
              <dd className="font-semibold tabular-nums text-slate-900">{formatMoney(receipt.montant, receipt.devise)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Forfait</dt>
              <dd className="font-medium text-slate-900">
                {receipt.forfaitNom ?? receipt.forfait} — {durationLabel(receipt.dureeMois)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Moyen de paiement</dt>
              <dd className="font-medium text-slate-900">{receipt.moyenPaiement ? (PAYMENT_METHODS[receipt.moyenPaiement] ?? receipt.moyenPaiement) : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Transaction</dt>
              <dd className="font-mono text-[13px] text-slate-900">{receipt.referenceTransaction}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Référence du paiement</dt>
              <dd className="font-mono text-[13px] text-slate-900">{receipt.referenceExterne ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Confirmé le</dt>
              <dd className="font-medium text-slate-900">{formatDateTime(receipt.confirmeLe)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Validité</dt>
              <dd className="font-medium text-slate-900">
                {short(receipt.periodeDebut)} → {short(receipt.periodeFin)}
              </dd>
            </div>
          </dl>
          <ModalFooter className="flex-wrap">
            <DocumentActions document={receiptDocument(receipt)} />
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}

/** Historique des paiements, reçus téléchargeables et historique de l'abonnement. */
export function BillingHistory({ payments, receipts, history }: { payments: Payment[]; receipts: Receipt[]; history: HistoryEntry[] }) {
  const [tab, setTab] = useState<Tab>("payments");
  const [openReceipt, setOpenReceipt] = useState<Receipt | null>(null);
  const receiptById = new Map(receipts.map((receipt) => [receipt.id, receipt]));

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-[15px] font-semibold text-slate-900">Historique</h2>
        <div className={SEGMENTED_GROUP} role="tablist" aria-label="Historique">
          {TABS.map((item) => (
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
        (payments.length === 0 ? (
          <EmptyState compact icon="creditCard" title="Aucun paiement" description="Vos paiements d'abonnement apparaîtront ici." />
        ) : (
          <TableContainer>
            <Table>
              <Thead>
                <Th>Date</Th>
                <Th>Référence</Th>
                <Th>Achat</Th>
                <Th className="text-right">Montant</Th>
                <Th>Statut</Th>
                <Th>Reçu</Th>
              </Thead>
              <tbody>
                {payments.map((payment) => {
                  const status = PAYMENT_STATUS[payment.statut];
                  const receipt = payment.recu ? receiptById.get(payment.recu.id) : undefined;
                  return (
                    <Tr key={payment.id}>
                      <Td>{short(payment.creeLe)}</Td>
                      <Td>
                        <span className="font-mono text-[13px]">{payment.referenceInterne ?? `#${payment.id}`}</span>
                      </Td>
                      <Td>
                        {payment.forfaitNom ?? planLabel(payment.forfait)} · {payment.typeAchat === "UPGRADE" ? PURCHASE_KINDS.UPGRADE : durationLabel(payment.dureeMois)}
                      </Td>
                      <Td className="text-right tabular-nums">{formatMoney(payment.montantRecu ?? payment.montant, payment.devise)}</Td>
                      <Td>
                        <span title={payment.motif ?? undefined}>
                          <Badge tone={status.tone} dot>
                            {status.label}
                          </Badge>
                        </span>
                      </Td>
                      <Td>
                        {receipt ? (
                          <Button size="sm" variant="ghost" onClick={() => setOpenReceipt(receipt)}>
                            <Icon name="receipt" className="h-4 w-4" />
                            {receipt.numero}
                          </Button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </TableContainer>
        ))}

      {tab === "receipts" &&
        (receipts.length === 0 ? (
          <EmptyState compact icon="receipt" title="Aucun reçu" description="Un reçu est émis à chaque paiement confirmé." />
        ) : (
          <TableContainer>
            <Table>
              <Thead>
                <Th>Numéro</Th>
                <Th>Date</Th>
                <Th>Forfait</Th>
                <Th>Validité</Th>
                <Th className="text-right">Montant</Th>
                <Th>{""}</Th>
              </Thead>
              <tbody>
                {receipts.map((receipt) => (
                  <Tr key={receipt.id}>
                    <Td>
                      <span className="font-mono text-[13px] font-medium">{receipt.numero}</span>
                    </Td>
                    <Td>{short(receipt.confirmeLe)}</Td>
                    <Td>{receipt.forfaitNom ?? receipt.forfait}</Td>
                    <Td>
                      {short(receipt.periodeDebut)} → {short(receipt.periodeFin)}
                    </Td>
                    <Td className="text-right tabular-nums">{formatMoney(receipt.montant, receipt.devise)}</Td>
                    <Td className="text-right">
                      <Button size="sm" variant="secondary" onClick={() => setOpenReceipt(receipt)}>
                        <Icon name="download" className="h-4 w-4" />
                        Voir et télécharger
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </TableContainer>
        ))}

      {tab === "history" &&
        (history.length === 0 ? (
          <EmptyState compact icon="history" title="Aucun événement" />
        ) : (
          <ol className="divide-y divide-slate-100">
            {history.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900">{HISTORY_ACTIONS[entry.action] ?? entry.action}</p>
                  <p className="text-[13px] text-slate-500">
                    {entry.ancienForfait && entry.ancienForfait !== entry.nouveauForfait
                      ? `${planLabel(entry.ancienForfait)} → ${planLabel(entry.nouveauForfait)}`
                      : planLabel(entry.nouveauForfait)}
                    {entry.nouvellePeriodeFin && ` · échéance ${short(entry.nouvellePeriodeFin)}`}
                  </p>
                </div>
                <time className="text-xs text-slate-400" dateTime={entry.creeLe}>
                  {formatDateTime(entry.creeLe)}
                </time>
              </li>
            ))}
          </ol>
        ))}

      <ReceiptModal receipt={openReceipt} onClose={() => setOpenReceipt(null)} />
    </Card>
  );
}
