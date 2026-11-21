import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { loadPage } from "@/lib/api";
import { Link, useRouter, useSearchParamsRecord } from "@/lib/navigation";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectFilter } from "@/components/ui/SelectFilter";
import { Table, TableContainer, Td, Th, Thead, Tr } from "@/components/ui/Table";
import { StatCard } from "@/components/dashboard/StatCard";
import { ShareBar } from "@/components/admin/parts";
import { SubscriptionRevenueChart } from "@/components/admin/PlatformCharts";
import { READ_ONLY_REASONS, STATE_LABELS } from "@/lib/subscription";
import { countryLabel, PLAN_FILTERS, STATE_FILTERS, usageTone, type AdminSubscriptionRow, type SubscriptionDashboard } from "@/lib/admin-billing";

type PageData = {
  dashboard: SubscriptionDashboard;
  items: AdminSubscriptionRow[];
  total: number;
  filters: { search: string; state: string; plan: string };
  page: number;
  totalPages: number;
};

export function loader({ request }: LoaderFunctionArgs) {
  return loadPage<PageData>("/admin/abonnements", request);
}

const PLAN_LABELS: Record<string, string> = { STARTER: "Starter", BUSINESS: "Business", PREMIUM: "Premium", LEGACY: "Ancien forfait" };

/** Tableau de bord des abonnements et liste des organisations (cahier §12.1 et §12.2). */
export default function AdminSubscriptionsPage() {
  const params = useSearchParamsRecord();
  const router = useRouter();
  const { dashboard, items, total, page, totalPages, filters } = useLoaderData<PageData>();
  const paidTotal = Object.values(dashboard.paidByPlan).reduce((sum, value) => sum + value, 0);
  const filtered = Boolean(filters.search || filters.state || filters.plan);

  return (
    <div className="space-y-6">
      <PageHeader title="Abonnements" description="Essais, forfaits, échéances et chiffre d'affaires des abonnements Rayon." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Organisations" value={formatNumber(dashboard.organizations)} icon="store" hint={`${dashboard.unmanaged} sans abonnement`} />
        <StatCard label="Abonnements actifs" value={formatNumber(dashboard.states.ACTIVE)} tone="success" icon="checkCircle" hint={`${dashboard.expiringSoon} expirent sous 7 jours`} />
        <StatCard label="Essais gratuits" value={formatNumber(dashboard.states.TRIAL)} icon="sparkles" />
        <StatCard
          label="Lecture seule"
          value={formatNumber(dashboard.states.READ_ONLY)}
          tone={dashboard.states.READ_ONLY > 0 ? "danger" : "default"}
          icon="lock"
          hint={`${dashboard.readOnly.EXPIRED} expirés · ${dashboard.readOnly.TRIAL_ENDED} fins d'essai · ${dashboard.readOnly.SUSPENDED} suspendus`}
        />
        <StatCard label="Délai de grâce" value={formatNumber(dashboard.states.GRACE)} tone={dashboard.states.GRACE > 0 ? "warning" : "default"} icon="clock" />
        <StatCard label="Paiements confirmés" value={formatNumber(dashboard.payments.confirmed)} icon="creditCard" hint={`${dashboard.payments.pending} en attente · ${dashboard.payments.underReview} à vérifier`} />
        <StatCard label="Chiffre d'affaires du mois" value={formatMoney(dashboard.revenueThisMonth)} icon="coins" emphasis />
        <StatCard label="Sur 12 mois" value={formatMoney(dashboard.revenueTwelveMonths)} icon="chartLine" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Chiffre d'affaires des abonnements" description="Paiements confirmés, par mois (12 derniers mois)." />
          <div className="px-2 pb-3 pt-2">
            <SubscriptionRevenueChart data={dashboard.revenue} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Abonnements payés par forfait" description="Périodes payées en cours ou en délai de grâce." />
          {paidTotal === 0 ? (
            <EmptyState compact icon="crown" title="Aucun abonnement payé" />
          ) : (
            <ul className="space-y-3 px-5 py-4">
              {Object.entries(dashboard.paidByPlan)
                .filter(([code, count]) => code !== "LEGACY" || count > 0)
                .map(([code, count]) => (
                  <li key={code}>
                    <div className="flex items-baseline justify-between text-sm">
                      <Link href={`/admin/abonnements?plan=${code === "LEGACY" ? "" : code}`} className="font-medium text-slate-700 hover:text-brand-700">
                        {PLAN_LABELS[code] ?? code}
                      </Link>
                      <span className="tabular font-semibold text-slate-900">{count}</span>
                    </div>
                    <ShareBar value={count} max={paidTotal} />
                  </li>
                ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput placeholder="Rechercher une organisation…" />
          <SelectFilter paramName="state" options={STATE_FILTERS} placeholder="Tous les états" />
          <SelectFilter paramName="plan" options={PLAN_FILTERS} placeholder="Tous les forfaits" />
        </div>
        {items.length === 0 ? (
          <EmptyState icon="crown" title={filtered ? "Aucun résultat" : "Aucune organisation"} description={filtered ? "Modifiez les filtres." : undefined} />
        ) : (
          <TableContainer>
            <Table>
              <Thead>
                <Th>Organisation</Th>
                <Th>Pays</Th>
                <Th>Forfait</Th>
                <Th>État</Th>
                <Th>Échéance</Th>
                <Th>Boutiques</Th>
                <Th>Utilisateurs</Th>
              </Thead>
              <tbody>
                {items.map((row) => {
                  const state = STATE_LABELS[row.access.state];
                  return (
                    <Tr key={row.id} onClick={() => router.push(`/admin/boutiques/${row.id}`)}>
                      <Td>
                        <Link href={`/admin/boutiques/${row.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                          {row.nom}
                        </Link>
                        {row.owner && <p className="text-xs text-slate-500">{`${row.owner.prenom} ${row.owner.nom}`}</p>}
                      </Td>
                      <Td>{countryLabel(row.pays)}</Td>
                      <Td>{row.planName ?? <span className="text-slate-400">—</span>}</Td>
                      <Td>
                        <span title={row.access.reason ? READ_ONLY_REASONS[row.access.reason] : undefined}>
                          <Badge dot tone={state.tone}>
                            {row.access.reason === "SUSPENDED" ? "Suspendu" : state.label}
                          </Badge>
                        </span>
                      </Td>
                      <Td>{row.access.accessUntil ? formatDate(row.access.accessUntil) : <span className="text-slate-400">—</span>}</Td>
                      <Td>
                        <Badge tone={usageTone(row.stores.used, row.stores.limit)}>
                          {row.stores.used} / {row.stores.limit ?? "∞"}
                        </Badge>
                      </Td>
                      <Td>
                        <Badge tone={usageTone(row.users.used, row.users.limit)}>
                          {row.users.used} / {row.users.limit ?? "∞"}
                        </Badge>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </TableContainer>
        )}
        <Pagination basePath="/admin/abonnements" searchParams={params} page={page} totalPages={totalPages} total={total} />
      </Card>
    </div>
  );
}
