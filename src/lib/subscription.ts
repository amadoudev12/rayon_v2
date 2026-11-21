/**
 * Abonnement : types des données renvoyées par le serveur et libellés
 * d'affichage. AUCUNE règle métier ici : prix, droits, quotas, montants et
 * dates viennent exclusivement du backend (seule autorité).
 */
import type { BadgeTone } from "@/components/ui/Badge";

export type AccessState = "UNMANAGED" | "TRIAL" | "ACTIVE" | "GRACE" | "READ_ONLY";
export type ReadOnlyReason = "TRIAL_ENDED" | "EXPIRED" | "SUSPENDED" | "CANCELLED";

export type SubscriptionAccess = {
  state: AccessState;
  canWrite: boolean;
  accessUntil: string | null;
  plan: string | null;
  endsSoon: boolean;
  reason?: ReadOnlyReason | null;
  periodEnd?: string | null;
  graceEndsAt?: string | null;
  scheduledPlan?: string | null;
  scheduledAt?: string | null;
};

export type CatalogPlan = {
  code: string;
  name: string;
  monthlyPrice: number;
  prices: { months: number; amount: number }[];
  limits: { stores: number; users: number };
  features: { key: string; label: string; included: boolean; available: boolean }[];
};

export type Catalog = { currency: string; trialDays: number; graceDays: number; durations: number[]; plans: CatalogPlan[] };

export type UsageItem = { used: number; limit: number | null; overLimit: boolean; atLimit: boolean };

export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED" | "REFUNDED" | "CANCELLED" | "UNDER_REVIEW";

export type Payment = {
  id: number;
  referenceInterne: string | null;
  referenceExterne: string | null;
  fournisseur: string;
  statut: PaymentStatus;
  typeAchat: string | null;
  forfait: string | null;
  forfaitNom: string | null;
  dureeMois: number | null;
  montant: number;
  montantRecu: number | null;
  devise: string;
  moyenPaiement: string | null;
  periodeDebut: string;
  periodeFin: string;
  paiementRecuLe: string | null;
  payeLe: string | null;
  motif: string | null;
  creeLe: string;
  recu: { id: number; numero: string } | null;
};

export type Receipt = {
  id: number;
  numero: string;
  nomOrganisation: string;
  forfait: string;
  forfaitNom: string | null;
  typeAchat: string;
  dureeMois: number | null;
  montant: number;
  devise: string;
  moyenPaiement: string | null;
  referenceTransaction: string;
  referenceExterne: string | null;
  confirmeLe: string;
  periodeDebut: string;
  periodeFin: string;
  emisLe: string;
};

export type HistoryEntry = {
  id: number;
  action: string;
  ancienForfait: string | null;
  nouveauForfait: string | null;
  ancienStatut: string | null;
  nouveauStatut: string | null;
  anciennePeriodeFin: string | null;
  nouvellePeriodeFin: string | null;
  creeLe: string;
};

export type Quote = {
  kind: "SUBSCRIPTION" | "RENEWAL" | "UPGRADE";
  plan: string;
  planName: string | null;
  months: number | null;
  amount: number;
  currency: string;
  previousPlan: string | null;
  previousPlanName: string | null;
  periodStart: string;
  periodEnd: string;
  remainingDays: number | null;
  scheduledPlan: string | null;
  scheduledAt: string | null;
};

export type SubscriptionPageData = {
  enforced: boolean;
  access: SubscriptionAccess;
  subscription: {
    plan: string;
    planName: string | null;
    statut: string;
    periodeDebut: string;
    periodeFin: string;
    essaiDebutLe: string | null;
    essaiFinLe: string | null;
    trialConsumed: boolean;
    scheduledPlan: string | null;
    scheduledAt: string | null;
  } | null;
  usage: { stores: UsageItem; users: UsageItem };
  catalog: Catalog;
  canManage: boolean;
  organizationName: string;
  paymentMode: "MANUAL" | "ONLINE";
  pendingInstructions: string | null;
  payments: Payment[];
  receipts: Receipt[];
  history: HistoryEntry[];
};

/** Forfaits et fonctionnalités non incluses, fournis par le cadre de l'application. */
export type EntitlementsSummary = {
  restricted: boolean;
  plan: string | null;
  locked: { key: string; label: string; requiredPlan: string }[];
};

export const PLAN_NAMES: Record<string, string> = { STARTER: "Starter", BUSINESS: "Business", PREMIUM: "Premium" };
export const planLabel = (code: string | null | undefined) => (code ? (PLAN_NAMES[code] ?? code) : "—");

export const STATE_LABELS: Record<AccessState, { label: string; tone: BadgeTone }> = {
  UNMANAGED: { label: "Sans abonnement", tone: "neutral" },
  TRIAL: { label: "Essai gratuit", tone: "brand" },
  ACTIVE: { label: "Actif", tone: "success" },
  GRACE: { label: "Délai de grâce", tone: "warning" },
  READ_ONLY: { label: "Lecture seule", tone: "danger" },
};

export const READ_ONLY_REASONS: Record<ReadOnlyReason, string> = {
  TRIAL_ENDED: "Votre période d'essai est terminée.",
  EXPIRED: "Votre abonnement a expiré et le délai de grâce est écoulé.",
  SUSPENDED: "Votre abonnement est suspendu par l'administration de Rayon.",
  CANCELLED: "Votre abonnement est résilié.",
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "En attente", tone: "warning" },
  SUCCEEDED: { label: "Confirmé", tone: "success" },
  FAILED: { label: "Échoué", tone: "danger" },
  REFUNDED: { label: "Remboursé", tone: "neutral" },
  CANCELLED: { label: "Annulé", tone: "neutral" },
  UNDER_REVIEW: { label: "En vérification", tone: "warning" },
};

export const PURCHASE_KINDS: Record<string, string> = {
  SUBSCRIPTION: "Souscription",
  RENEWAL: "Renouvellement",
  UPGRADE: "Mise à niveau",
  PERIOD: "Abonnement",
};

export const PAYMENT_METHODS: Record<string, string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  MTN_MOMO: "MTN Mobile Money",
  MOOV_MONEY: "Moov Money",
  FREE_MONEY: "Free Money",
  CARTE: "Carte bancaire",
  VIREMENT: "Virement",
  ESPECES: "Espèces",
  AUTRE: "Autre",
};

export const HISTORY_ACTIONS: Record<string, string> = {
  TRIAL_STARTED: "Début de l'essai gratuit",
  SUBSCRIBED: "Souscription",
  RENEWED: "Renouvellement",
  UPGRADED: "Mise à niveau",
  DOWNGRADE_SCHEDULED: "Changement de forfait programmé",
  DOWNGRADE_CANCELLED: "Changement programmé annulé",
  PLAN_CHANGED: "Changement de forfait",
  ADMIN_UPDATED: "Modification par Rayon",
  PAYMENT_RECORDED: "Paiement enregistré par Rayon",
};

export function durationLabel(months: number | null | undefined) {
  if (!months) return "Mise à niveau";
  return months === 12 ? "12 mois (1 an)" : `${months} mois`;
}
