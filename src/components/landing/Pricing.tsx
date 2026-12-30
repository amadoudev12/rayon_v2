import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { Catalog, CatalogPlan } from "@/lib/subscription";
import { CtaLink, REGISTER_HREF, SectionHeading } from "./parts";

export type CatalogState = { status: "loading" | "error"; catalog: null } | { status: "ready"; catalog: Catalog };

/** Tarifs publics, lus sur le serveur : aucun prix n'est écrit dans le site. */
export function useCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>({ status: "loading", catalog: null });

  useEffect(() => {
    const controller = new AbortController();
    apiFetch("/api/subscription/catalog", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body = (await response.json()) as { data: Catalog };
        setState({ status: "ready", catalog: body.data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error", catalog: null });
      });
    return () => controller.abort();
  }, []);

  return state;
}

const RECOMMENDED_PLAN = "BUSINESS";
/** Application mobile en pause : elle n'est pas promise aux visiteurs. */
const HIDDEN_FEATURES = new Set(["mobile_app"]);

const TAGLINES: Record<string, string> = {
  STARTER: "Pour tenir une boutique, seul ou à deux.",
  BUSINESS: "Pour suivre aussi les achats, les marges et le bénéfice net.",
  PREMIUM: "Pour plusieurs boutiques et une équipe plus grande.",
};

const count = (value: number, noun: string) => `${value} ${noun}${value > 1 ? "s" : ""}`;

/** Fonctions disponibles que ce forfait ajoute au précédent. */
function addedFeatures(plan: CatalogPlan, previous: CatalogPlan | undefined) {
  const inherited = new Set(previous?.features.filter((feature) => feature.included).map((feature) => feature.key));
  return plan.features.filter(
    (feature) => feature.included && feature.available && !inherited.has(feature.key) && !HIDDEN_FEATURES.has(feature.key),
  );
}

function PlanCard({ plan, previous, currency }: { plan: CatalogPlan; previous: CatalogPlan | undefined; currency: string }) {
  const recommended = plan.code === RECOMMENDED_PLAN;
  const lines = [
    count(plan.limits.stores, "boutique"),
    `${count(plan.limits.users, "utilisateur")}, vous compris`,
    ...(previous ? [`Tout le forfait ${previous.name}`] : []),
    ...addedFeatures(plan, previous).map((feature) => feature.label),
  ];

  return (
    <li
      className={`flex flex-col rounded-2xl bg-white p-6 ${
        recommended ? "shadow-card ring-2 ring-brand-600" : "shadow-card ring-1 ring-slate-200/80"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
        {recommended && (
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">Recommandé</span>
        )}
      </div>
      <p className="mt-1.5 text-sm leading-6 text-slate-600 lg:min-h-12">{TAGLINES[plan.code]}</p>
      <p className="mt-5 flex items-baseline gap-1.5">
        <span className="tabular text-3xl font-semibold tracking-tight text-slate-900">
          {formatMoney(plan.monthlyPrice, currency)}
        </span>
        <span className="text-sm text-slate-500">par mois</span>
      </p>
      <CtaLink href={REGISTER_HREF} size="lg" variant={recommended ? "primary" : "secondary"} className="mt-6">
        Essayer gratuitement
      </CtaLink>
      <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-6">
        {lines.map((line) => (
          <li key={line} className="flex gap-2.5 text-sm leading-6 text-slate-700">
            <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-brand-600" />
            {line}
          </li>
        ))}
      </ul>
    </li>
  );
}

export function Pricing({ state }: { state: CatalogState }) {
  const { status, catalog } = state;
  return (
    <section id="tarifs" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Tarifs"
          title="Essayez gratuitement, choisissez ensuite"
          description={
            catalog
              ? `Pendant ${catalog.trialDays} jours, vous utilisez toutes les fonctions de Rayon. Vous choisissez votre forfait après.`
              : "Commencez par l'essai gratuit. Vous choisissez votre forfait après."
          }
        />

        {catalog && (
          <ul className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {catalog.plans.map((plan, index) => (
              <PlanCard key={plan.code} plan={plan} previous={catalog.plans[index - 1]} currency={catalog.currency} />
            ))}
          </ul>
        )}
        {status === "loading" && (
          <div role="status" className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-3">
            <span className="sr-only">Chargement des tarifs…</span>
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-96 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        )}
        {status === "error" && (
          <div className="mt-10 text-center">
            <p className="text-sm text-slate-600">
              Les tarifs ne peuvent pas être affichés pour le moment. Vous les retrouverez dans votre espace, page Abonnement.
            </p>
            <CtaLink href={REGISTER_HREF} size="lg" className="mt-5">
              Essayer gratuitement
            </CtaLink>
          </div>
        )}

        <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-6 text-slate-500">
          Paiement par Mobile Money, pour 1, 3, 6 ou 12 mois. Si vous ne continuez pas après l&apos;essai, vos données restent
          consultables.
        </p>
      </div>
    </section>
  );
}
