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
