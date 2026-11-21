import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

const VALUE_TONES = {
  default: "text-slate-900",
  success: "text-emerald-600",
  danger: "text-red-600",
  warning: "text-amber-600",
} as const;

/** Pastille d'icône : teinte de la marque, ou de l'état signalé par la carte. */
const ICON_TONES = {
  default: "bg-brand-50 text-brand-600 ring-brand-200/50",
  success: "bg-emerald-50 text-emerald-600 ring-emerald-200/50",
  danger: "bg-red-50 text-red-600 ring-red-200/50",
  warning: "bg-amber-50 text-amber-600 ring-amber-200/50",
} as const;

export function StatCard({
  label,
  value,
  tone = "default",
  icon,
  hint,
  emphasis = false,
}: {
  label: string;
  value: string;
  tone?: keyof typeof VALUE_TONES;
  /** Nom d'une icône du jeu d'icônes, ou élément personnalisé. */
  icon?: React.ReactNode;
  /** Ligne d'explication sous la valeur (comparaison, détail du calcul…). */
  hint?: React.ReactNode;
  /** Indicateur clé : chiffre plus grand. */
  emphasis?: boolean;
}) {
  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium leading-snug text-slate-500">{label}</p>
        {icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${ICON_TONES[tone]}`}>
            {typeof icon === "string" ? <Icon name={icon} className="h-4 w-4" /> : icon}
          </span>
        )}
      </div>
      <p
        className={`tabular mt-2 font-semibold tracking-tight ${VALUE_TONES[tone]} ${
          emphasis ? "text-2xl sm:text-[28px] sm:leading-9" : "text-xl sm:text-2xl"
        }`}
      >
        {value}
      </p>
      {hint && <div className="mt-auto pt-1.5 text-xs leading-relaxed text-slate-500">{hint}</div>}
    </Card>
  );
}
