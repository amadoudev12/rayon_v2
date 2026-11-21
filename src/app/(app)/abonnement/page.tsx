import { useLoaderData } from "react-router";
import { loadPage } from "@/lib/api";
import { useDocumentTitle } from "@/lib/document";
import { PageHeader } from "@/components/ui/PageHeader";
import type { SubscriptionPageData } from "@/lib/subscription";
import { CurrentSubscription, PendingPayment } from "./CurrentSubscription";
import { FeatureComparison, PlanSelector } from "./PlanSelector";
import { BillingHistory } from "./BillingHistory";

export function loader({ request }: { request: Request }) {
  return loadPage<SubscriptionPageData>("/abonnement", request);
}

/**
 * Abonnement de l'organisation : état et échéances, forfaits et durées,
 * paiement, historique et reçus. Toujours accessible, même en lecture seule.
 */
export default function SubscriptionPage() {
  const data = useLoaderData<SubscriptionPageData>();
  useDocumentTitle("Abonnement");
  const pending = data.payments.find((payment) => payment.statut === "PENDING") ?? null;

  return (
    <div className="space-y-8">
      <PageHeader title="Abonnement" description={`Forfait, paiements et reçus de ${data.organizationName}.`} />

      <div className={`grid grid-cols-1 gap-4 ${pending ? "lg:grid-cols-3" : ""}`}>
        <div className={pending ? "lg:col-span-2" : ""}>
          <CurrentSubscription data={data} />
        </div>
        {pending && <PendingPayment payment={pending} instructions={data.pendingInstructions} canManage={data.canManage} />}
      </div>

      <PlanSelector data={data} />
      <FeatureComparison plans={data.catalog.plans} />
      {data.canManage && <BillingHistory payments={data.payments} receipts={data.receipts} history={data.history} />}
    </div>
  );
}
