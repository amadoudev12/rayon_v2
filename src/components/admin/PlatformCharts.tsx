import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const AXIS_TICK = { fontSize: 12, fill: "var(--chart-axis)" };
const TOOLTIP_BOX = "rounded-lg border border-slate-200/80 bg-surface px-3 py-2 text-xs shadow-popover";

type SignupPoint = { week: string; organizations: number; users: number };

/** Nouvelles boutiques et nouveaux utilisateurs par semaine. */
export function SignupsChart({ data }: { data: SignupPoint[] }) {
  return (
    <div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 12, left: 12, bottom: 0 }} barGap={2}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="week" tickLine={false} axisLine={false} tick={AXIS_TICK} minTickGap={16} />
          <YAxis tickLine={false} axisLine={false} width={0} tick={false} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "var(--chart-cursor-fill)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as SignupPoint;
              return (
                <div className={TOOLTIP_BOX}>
                  <p className="font-medium text-slate-900">Semaine du {point.week}</p>
                  <p className="tabular mt-0.5 text-slate-700">{point.organizations} boutique(s)</p>
                  <p className="tabular text-slate-700">{point.users} utilisateur(s)</p>
                </div>
              );
            }}
          />
          <Bar dataKey="organizations" fill="var(--chart-primary)" radius={[3, 3, 0, 0]} maxBarSize={18} />
          <Bar dataKey="users" fill="var(--chart-secondary)" radius={[3, 3, 0, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
      <div className="flex items-center justify-center gap-5 pb-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-(--chart-primary)" aria-hidden />
          Boutiques
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-(--chart-secondary)" aria-hidden />
          Utilisateurs
        </span>
      </div>
    </div>
  );
}

type RevenuePoint = { month: string; amount: number; count: number };

const MONTH_LABEL = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const MONTH_LONG = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
const monthDate = (key: string) => new Date(`${key}-01T00:00:00Z`);
const xof = (value: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value)} FCFA`;

/**
 * Chiffre d'affaires des abonnements par mois (paiements confirmés), une
 * seule série : pas de légende, le titre de la carte la nomme. Un tableau
 * équivalent est fourni aux lecteurs d'écran.
 */
export function SubscriptionRevenueChart({ data }: { data: RevenuePoint[] }) {
  const points = data.map((point) => ({ ...point, label: MONTH_LABEL.format(monthDate(point.month)) }));
  return (
    <div>
      <div aria-hidden>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={points} margin={{ top: 8, right: 12, left: 12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} minTickGap={8} />
            <YAxis tickLine={false} axisLine={false} width={0} tick={false} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "var(--chart-cursor-fill)" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0].payload as RevenuePoint;
                return (
                  <div className={TOOLTIP_BOX}>
                    <p className="font-medium text-slate-900">{MONTH_LONG.format(monthDate(point.month))}</p>
                    <p className="tabular mt-0.5 text-slate-700">{xof(point.amount)}</p>
                    <p className="tabular text-slate-500">{point.count} paiement(s) confirmé(s)</p>
                  </div>
                );
              }}
            />
            <Bar dataKey="amount" fill="var(--chart-primary)" radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Chiffre d'affaires des abonnements par mois</caption>
        <thead>
          <tr>
            <th scope="col">Mois</th>
            <th scope="col">Montant</th>
            <th scope="col">Paiements</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.month}>
              <td>{MONTH_LONG.format(monthDate(point.month))}</td>
              <td>{xof(point.amount)}</td>
              <td>{point.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
