import type { CommercialDocument } from "@/lib/commercial-document";
import { formatDate } from "@/lib/format";
import { durationLabel, PAYMENT_METHODS, PURCHASE_KINDS, type Receipt } from "@/lib/subscription";

/**
 * Reçu d'abonnement au format des documents commerciaux de Rayon (impression,
 * PDF, partage). Toutes les valeurs viennent du reçu figé par le serveur.
 */
export function receiptDocument(receipt: Receipt): CommercialDocument {
  const plan = receipt.forfaitNom ?? receipt.forfait;
  const period = `du ${formatDate(receipt.periodeDebut, { dateStyle: "long" })} au ${formatDate(receipt.periodeFin, { dateStyle: "long" })}`;
  const what = receipt.typeAchat === "UPGRADE" ? `Mise à niveau vers le forfait ${plan}` : `Abonnement Rayon ${plan} — ${durationLabel(receipt.dureeMois)}`;

  return {
    title: "Reçu d'abonnement",
    number: receipt.numero,
    date: receipt.confirmeLe,
    withTime: true,
    shop: { name: "Rayon", storeName: "Logiciel de gestion commerciale" },
    party: { label: "Client", name: receipt.nomOrganisation },
    meta: [
      { label: "Type", value: PURCHASE_KINDS[receipt.typeAchat] ?? receipt.typeAchat },
      { label: "Transaction", value: receipt.referenceTransaction },
      ...(receipt.referenceExterne ? [{ label: "Référence du paiement", value: receipt.referenceExterne }] : []),
      ...(receipt.moyenPaiement ? [{ label: "Moyen de paiement", value: PAYMENT_METHODS[receipt.moyenPaiement] ?? receipt.moyenPaiement }] : []),
      { label: "Validité", value: period },
    ],
    badge: "Payé",
    lines: [{ designation: `${what} (${period})`, quantity: "1", unitPrice: receipt.montant, total: receipt.montant }],
    totals: [{ label: "Total payé", value: receipt.montant, strong: true }],
    footer: `Reçu émis le ${formatDate(receipt.emisLe, { dateStyle: "long" })}. Merci de votre confiance.`,
    currency: receipt.devise,
    fileName: `recu-abonnement-${receipt.numero}`,
  };
}
