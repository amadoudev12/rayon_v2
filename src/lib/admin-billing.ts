/**
 * Administration centrale des abonnements : types des données du serveur et
 * libellés. Aucune règle métier : états, montants et droits sont calculés
 * par le backend.
 */
import type { BadgeTone } from "@/components/ui/Badge";
import type { Payment, Receipt, SubscriptionAccess, UsageItem } from "@/lib/subscription";

export type AdminPayment = Payment & { organisation: { id: number; nom: string } | null };

export type AdminSubscriptionRow = {
  id: number;
  nom: string;
  pays: string | null;
  actif: boolean;
  creeLe: string;
  owner: { prenom: string; nom: string; email: string | null; telephone: string | null } | null;
  access: SubscriptionAccess;
  planName: string | null;
  stores: { used: number; limit: number | null };
  users: { used: number; limit: number | null };
  suspensionReason: string | null;
};

export type SubscriptionDashboard = {
  organizations: number;
  unmanaged: number;
  states: { TRIAL: number; ACTIVE: number; GRACE: number; READ_ONLY: number };
  readOnly: { TRIAL_ENDED: number; EXPIRED: number; SUSPENDED: number; CANCELLED: number };
  paidByPlan: Record<string, number>;
  expiringSoon: number;
  payments: { confirmed: number; pending: number; underReview: number; failed: number };
  revenue: { month: string; amount: number; count: number }[];
  revenueThisMonth: number;
  revenueTwelveMonths: number;
};

export type AuditEntry = {
  id: number;
  action: string;
  entite: string;
  entiteId: number | null;
  ancienneValeur: Record<string, unknown> | null;
  nouvelleValeur: Record<string, unknown> | null;
  motif: string | null;
  creeLe: string;
  admin: { id: number; prenom: string; nom: string };
  organisation: { id: number; nom: string } | null;
};

export type OrganizationBilling = {
  pays: string | null;
  access: SubscriptionAccess;
  subscription: {
    plan: string;
    planName: string | null;
    statut: string;
    periodeDebut: string;
    periodeFin: string;
    essaiDebutLe: string | null;
    essaiFinLe: string | null;
    scheduledPlan: string | null;
    scheduledAt: string | null;
    suspenduLe: string | null;
    motifSuspension: string | null;
  } | null;
  usage: { stores: UsageItem; users: UsageItem };
  history: {
    id: number;
    action: string;
    ancienForfait: string | null;
    nouveauForfait: string | null;
    ancienStatut: string | null;
    nouveauStatut: string | null;
    anciennePeriodeFin: string | null;
    nouvellePeriodeFin: string | null;
    motif: string | null;
    creeLe: string;
    effectuePar: { prenom: string; nom: string; superAdmin: boolean } | null;
  }[];
  payments: Payment[];
  receipts: Receipt[];
  interventions: AuditEntry[];
};

export const COUNTRY_NAMES: Record<string, string> = { CI: "Côte d'Ivoire", SN: "Sénégal", GN: "Guinée", ML: "Mali", BF: "Burkina Faso", TG: "Togo", BJ: "Bénin", NE: "Niger", CM: "Cameroun" };
export const countryLabel = (code: string | null) => (code ? (COUNTRY_NAMES[code] ?? code) : "—");

export const AUDIT_ACTIONS: Record<string, string> = {
  "subscription.plan_assigned": "Forfait attribué",
  "subscription.extended": "Échéance prolongée",
  "subscription.suspended": "Abonnement suspendu",
  "subscription.reactivated": "Abonnement réactivé",
  "subscription.trial_granted": "Essai gratuit accordé",
  "subscription.updated": "Abonnement modifié (saisie directe)",
  "payment.confirmed": "Paiement confirmé",
  "payment.rejected": "Paiement refusé",
  "payment.recorded": "Paiement saisi",
};

export const STATE_FILTERS = [
  { value: "TRIAL", label: "Essais gratuits" },
  { value: "ACTIVE", label: "Actifs" },
  { value: "EXPIRING", label: "Expirent sous 7 jours" },
  { value: "GRACE", label: "Délai de grâce" },
  { value: "READ_ONLY", label: "Lecture seule" },
  { value: "SUSPENDED", label: "Suspendus" },
  { value: "UNMANAGED", label: "Sans abonnement" },
];

export const PLAN_FILTERS = [
  { value: "STARTER", label: "Starter" },
  { value: "BUSINESS", label: "Business" },
  { value: "PREMIUM", label: "Premium" },
];

export const PAYMENT_STATUS_FILTERS = [
  { value: "PENDING", label: "En attente" },
  { value: "UNDER_REVIEW", label: "En vérification" },
  { value: "SUCCEEDED", label: "Confirmés" },
  { value: "FAILED", label: "Échoués" },
  { value: "CANCELLED", label: "Annulés" },
];

export const EVENT_LABELS: Record<string, string> = {
  CREATED: "Transaction créée",
  CHECKOUT_CREATED: "Demande envoyée au prestataire",
  CHECKOUT_FAILED: "Échec de la demande au prestataire",
  NOTIFICATION: "Notification du prestataire",
  PAYMENT_RECEIVED: "Paiement reçu",
  ACTIVATED: "Abonnement activé, reçu émis",
  UNDER_REVIEW: "Mis en vérification",
  ADMIN_RECONFIRMED: "Confirmation ressaisie par l'administration",
  REJECTED: "Refusé par l'administration",
  CANCELLED: "Annulée",
  FAILED: "Échouée",
};

export const usageTone = (used: number, limit: number | null): BadgeTone => (limit === null ? "neutral" : used > limit ? "danger" : used >= limit ? "warning" : "neutral");
