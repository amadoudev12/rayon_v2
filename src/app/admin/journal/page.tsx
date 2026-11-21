import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { loadPage } from "@/lib/api";
import { Link, useSearchParamsRecord } from "@/lib/navigation";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SelectFilter } from "@/components/ui/SelectFilter";
import { Icon } from "@/components/ui/Icon";
import { AUDIT_ACTIONS, type AuditEntry } from "@/lib/admin-billing";

type PageData = { items: AuditEntry[]; nextBefore: number | null; filters: { action: string; organizationId: number | null } };

export function loader({ request }: LoaderFunctionArgs) {
  return loadPage<PageData>("/admin/journal", request);
}

const ACTION_FILTERS = [
  { value: "subscription", label: "Abonnements" },
  { value: "payment", label: "Paiements" },
  ...Object.entries(AUDIT_ACTIONS).map(([value, label]) => ({ value, label })),
];

/** Champs comparés entre l'ancienne et la nouvelle valeur. */
const FIELD_LABELS: Record<string, string> = {
  plan: "Forfait",
  statut: "Statut",
  periodeFin: "Échéance",
  essaiFinLe: "Fin d'essai",
  motifSuspension: "Motif de suspension",
  montantRecu: "Montant reçu",
  resultat: "Résultat",
  moyenPaiement: "Moyen",
  referenceExterne: "Référence",
};

function display(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return formatDateTime(value);
  return String(value);
}

function Changes({ before, after }: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }) {
  const keys = Object.keys(FIELD_LABELS).filter((key) => (before && key in before) || (after && key in after));
  const changed = keys.filter((key) => display(before?.[key]) !== display(after?.[key]));
  if (changed.length === 0) return null;
  return (
    <dl className="mt-1.5 grid grid-cols-1 gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2">
      {changed.map((key) => (
        <div key={key} className="flex gap-1.5">
          <dt className="text-slate-500">{FIELD_LABELS[key]} :</dt>
          <dd className="text-slate-700">
            <span className="text-slate-400 line-through">{display(before?.[key])}</span> → {display(after?.[key])}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Journal d'audit de l'administration centrale (ajout seul) : qui, quand, quoi, avant/après, pourquoi. */
export default function AdminAuditPage() {
  const params = useSearchParamsRecord();
  const { items, nextBefore } = useLoaderData<PageData>();
  const nextParams = new URLSearchParams(params);
  if (nextBefore) nextParams.set("before", String(nextBefore));

  return (
    <div className="space-y-6">
      <PageHeader title="Journal d'audit" description="Toutes les interventions manuelles des administrateurs de Rayon. Le journal ne peut être ni modifié ni effacé." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SelectFilter paramName="action" options={ACTION_FILTERS} placeholder="Toutes les actions" />
          {params.organizationId && (
            <Link href="/admin/journal" className="text-[13px] font-medium text-brand-600 hover:text-brand-700">
              Toutes les organisations
            </Link>
          )}
        </div>
        {items.length === 0 ? (
          <EmptyState icon="shield" title="Aucune intervention" description="Les interventions manuelles apparaîtront ici." />
        ) : (
          <ol className="divide-y divide-slate-100">
            {items.map((entry) => (
              <li key={entry.id} className="px-5 py-3">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {AUDIT_ACTIONS[entry.action] ?? entry.action}
                      {entry.organisation && (
                        <>
                          {" · "}
                          <Link href={`/admin/boutiques/${entry.organisation.id}`} className="text-brand-700 hover:underline">
                            {entry.organisation.nom}
                          </Link>
                        </>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      par {entry.admin.prenom} {entry.admin.nom}
                      {entry.entiteId ? ` · ${entry.entite} #${entry.entiteId}` : ""}
                    </p>
                    {entry.motif && (
                      <p className="mt-1 text-[13px] text-slate-700">
                        <span className="text-slate-500">Motif : </span>
                        {entry.motif}
                      </p>
                    )}
                    <Changes before={entry.ancienneValeur} after={entry.nouvelleValeur} />
                  </div>
                  <time className="shrink-0 text-xs text-slate-400" dateTime={entry.creeLe}>
                    {formatDateTime(entry.creeLe)}
                  </time>
                </div>
              </li>
            ))}
          </ol>
        )}
        {nextBefore && (
          <div className="border-t border-slate-100 px-5 py-3 text-right">
            <Link href={`/admin/journal?${nextParams.toString()}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700">
              Plus ancien
              <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
