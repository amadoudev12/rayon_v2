import { Link } from "@/lib/navigation";
import { Icon } from "@/components/ui/Icon";
import { Tooltip } from "@/components/ui/Tooltip";
import { BrandMark } from "./BrandMark";

export type SidebarItem = {
  href: string;
  label: string;
  icon: string;
  /** Mention discrète à droite de l'intitulé (ex : forfait requis). */
  hint?: string;
};
export type SidebarSection = { title: string; items: SidebarItem[] };
export type SidebarAction = { label: string; icon: string; onClick: () => void };

/**
 * Barre latérale bleu nuit, commune à l'espace boutique et à l'administration.
 *
 * Développée : logo, nom, groupes et intitulés. Réduite : icônes seules, avec
 * une infobulle au survol. Les icônes ne bougent pas pendant l'animation :
 * seuls les intitulés apparaissent ou s'effacent.
 */
export function Sidebar({
  subtitle,
  sections,
  activeHref,
  primaryAction,
  footerActions = [],
  collapsed = false,
  onToggleCollapsed,
  onNavigate,
  onClose,
}: {
  subtitle: string;
  sections: SidebarSection[];
  /** Lien de la page affichée (le plus précis qui correspond à l'adresse). */
  activeHref: string | undefined;
  /** Action mise en avant sous le logo (ex : « Nouvelle vente »). */
  primaryAction?: SidebarItem;
  footerActions?: SidebarAction[];
  collapsed?: boolean;
  /** Absent sur mobile ou quand la largeur impose le mode réduit. */
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
  /** Bouton de fermeture du panneau mobile. */
  onClose?: () => void;
}) {
  const label = (text: string) => (
    <span
      className={`min-w-0 truncate whitespace-nowrap transition-opacity duration-200 ${
        collapsed ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {text}
    </span>
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-fg">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-[17px]">
        <Link href={sections[0]?.items[0]?.href ?? "/"} onClick={onNavigate} aria-label="Rayon — accueil" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent">
          <BrandMark />
        </Link>
        <div className={`min-w-0 flex-1 transition-opacity duration-200 ${collapsed ? "opacity-0" : "opacity-100"}`}>
          <p className="truncate text-[15px] font-semibold leading-tight tracking-tight text-sidebar-strong">Rayon</p>
          <p className="truncate text-xs leading-tight text-sidebar-muted">{subtitle}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le menu"
            className="-mr-1.5 rounded-lg p-1.5 text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent"
          >
            <Icon name="x" className="h-4.5 w-4.5" />
          </button>
        )}
      </div>

      {primaryAction && (
        <div className="shrink-0 px-3 pt-4">
          <Tooltip label={collapsed && primaryAction.label} side="right">
            <Link
              href={primaryAction.href}
              onClick={onNavigate}
              aria-label={collapsed ? primaryAction.label : undefined}
              className="flex h-9 items-center gap-2 overflow-hidden rounded-lg bg-primary px-3 text-sm font-medium text-white shadow-xs transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
            >
              <Icon name={primaryAction.icon} className="h-4.5 w-4.5 shrink-0" strokeWidth={2} />
              {label(primaryAction.label)}
            </Link>
          </Tooltip>
        </div>
      )}

      <nav aria-label="Navigation principale" className="scrollbar-sidebar flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
        {sections.map((section, index) => (
          <div key={section.title} className={index > 0 ? "mt-4" : ""}>
            <div className="relative mb-1 h-5">
              <p
                className={`absolute inset-x-3 top-0 truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-sidebar-subtle transition-opacity duration-200 ${
                  collapsed ? "opacity-0" : "opacity-100"
                }`}
              >
                {section.title}
              </p>
              <span
                aria-hidden
                className={`absolute inset-x-2.5 top-1/2 h-px bg-sidebar-border transition-opacity duration-200 ${
                  collapsed ? "opacity-100" : "opacity-0"
                }`}
              />
            </div>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = item.href === activeHref;
                return (
                  <li key={item.href}>
                    <Tooltip label={collapsed && (item.hint ? `${item.label} (${item.hint})` : item.label)} side="right">
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        aria-label={collapsed ? item.label : undefined}
                        className={`group relative flex h-8.5 items-center gap-3 overflow-hidden rounded-lg px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent ${
                          active
                            ? "bg-sidebar-active text-sidebar-strong before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-sidebar-accent"
                            : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-fg"
                        }`}
                      >
                        <Icon
                          name={item.icon}
                          className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                            active ? "text-sidebar-accent" : "text-sidebar-muted group-hover:text-sidebar-fg"
                          }`}
                        />
                        {label(item.label)}
                        {item.hint && !collapsed && (
                          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sidebar-subtle ring-1 ring-inset ring-sidebar-border">
                            <Icon name="lock" className="h-2.5 w-2.5" />
                            {item.hint}
                          </span>
                        )}
                      </Link>
                    </Tooltip>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {(footerActions.length > 0 || onToggleCollapsed) && (
        <div className="shrink-0 space-y-0.5 border-t border-sidebar-border px-3 py-3">
          {footerActions.map((action) => (
            <SidebarButton key={action.label} action={action} collapsed={collapsed} label={label} />
          ))}
          {onToggleCollapsed && (
            <SidebarButton
              collapsed={collapsed}
              label={label}
              action={{
                label: collapsed ? "Développer le menu" : "Réduire le menu",
                icon: collapsed ? "panelOpen" : "panelClose",
                onClick: onToggleCollapsed,
              }}
              ariaExpanded={!collapsed}
            />
          )}
        </div>
      )}
    </div>
  );
}

function SidebarButton({
  action,
  collapsed,
  label,
  ariaExpanded,
}: {
  action: SidebarAction;
  collapsed: boolean;
  label: (text: string) => React.ReactNode;
  ariaExpanded?: boolean;
}) {
  return (
    <Tooltip label={collapsed && action.label} side="right">
      <button
        type="button"
        onClick={action.onClick}
        aria-label={collapsed ? action.label : undefined}
        aria-expanded={ariaExpanded}
        className="group flex h-9 w-full items-center gap-3 overflow-hidden rounded-lg px-3 text-sm font-medium text-sidebar-muted transition-colors duration-150 hover:bg-sidebar-hover hover:text-sidebar-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent"
      >
        <Icon name={action.icon} className="h-4.5 w-4.5 shrink-0 text-sidebar-muted transition-colors group-hover:text-sidebar-fg" />
        {label(action.label)}
      </button>
    </Tooltip>
  );
}

/** Lien actif : celui dont l'adresse correspond le plus précisément à la page affichée. */
export function findActiveHref(hrefs: string[], pathname: string, exact: string[] = []) {
  return hrefs
    .filter((href) => pathname === href || (!exact.includes(href) && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
}
