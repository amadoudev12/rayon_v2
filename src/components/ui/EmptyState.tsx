import { Icon, isIconName } from "./Icon";

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}: {
  /** Nom d'une icône du jeu d'icônes (recommandé) ou élément personnalisé. */
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** Version resserrée, pour les petites cartes. */
  compact?: boolean;
}) {
  return (
    <div
      className={`flex animate-fade-in flex-col items-center justify-center text-center ${
        compact ? "gap-2.5 px-6 py-10" : "gap-3 px-6 py-16"
      }`}
    >
      {icon && (
        <div
          className={`flex items-center justify-center rounded-full bg-slate-100 text-slate-400 ring-8 ring-slate-50 ${
            compact ? "h-10 w-10" : "h-12 w-12"
          }`}
        >
          {isIconName(icon) ? <Icon name={icon} className={compact ? "h-4.5 w-4.5" : "h-5 w-5"} /> : icon}
        </div>
      )}
      <div className={compact ? "" : "mt-1"}>
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        {description && <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-slate-500">{description}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
