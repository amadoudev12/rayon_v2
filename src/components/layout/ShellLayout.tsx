import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Icon";
import { useUserTheme } from "@/lib/theme";
import { Sidebar, type SidebarAction, type SidebarItem, type SidebarSection } from "./Sidebar";

const WIDE_QUERY = "(min-width: 1024px)";

function subscribeWide(callback: () => void) {
  const media = window.matchMedia(WIDE_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/** Écran large (≥ 1024 px) : la barre latérale peut y être développée. */
function useWideScreen() {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => true,
  );
}

/** Mode réduit de la barre latérale, mémorisé par utilisateur sur l'appareil. */
function useCollapsedPreference(userKey: string) {
  const storageKey = `rayon:sidebar:${userKey}`;
  const read = () => {
    try {
      return window.localStorage.getItem(storageKey) === "collapsed";
    } catch {
      return false;
    }
  };
  const [state, setState] = useState(() => ({ key: storageKey, collapsed: read() }));
  // Autre compte sur le même poste : on relit sa propre préférence.
  if (state.key !== storageKey) setState({ key: storageKey, collapsed: read() });

  function toggle() {
    const next = !state.collapsed;
    setState({ key: storageKey, collapsed: next });
    try {
      window.localStorage.setItem(storageKey, next ? "collapsed" : "expanded");
    } catch {
      // Stockage indisponible : le choix vaut pour la session.
    }
  }

  return [state.collapsed, toggle] as const;
}

/**
 * Cadre commun de l'application et de l'administration : barre latérale
 * (développée, réduite, ou panneau sur mobile), en-tête et contenu.
 *
 * - ≥ 1024 px : barre latérale développée ou réduite selon le choix de
 *   l'utilisateur (bouton en bas de la barre, ou Ctrl/⌘ + B).
 * - 768–1023 px : barre réduite aux icônes, pour laisser la place au contenu.
 * - < 768 px : panneau latéral ouvert par le bouton menu de l'en-tête.
 */
export function ShellLayout({
  userKey,
  subtitle,
  sections,
  activeHref,
  primaryAction,
  footerActions,
  breadcrumbParent,
  pageTitle,
  headerActions,
  children,
}: {
  /** Clé du compte connecté : thème et barre latérale mémorisés pour lui seul. */
  userKey: string;
  subtitle: string;
  sections: SidebarSection[];
  activeHref: string | undefined;
  primaryAction?: SidebarItem;
  footerActions?: SidebarAction[];
  breadcrumbParent: string;
  pageTitle: string;
  headerActions: React.ReactNode;
  children: React.ReactNode;
}) {
  useUserTheme(userKey);
  const wide = useWideScreen();
  const [collapsedPreference, toggleCollapsed] = useCollapsedPreference(userKey);
  const collapsed = !wide || collapsedPreference;
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Ctrl/⌘ + B : réduire ou développer la barre latérale.
  useEffect(() => {
    if (!wide) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "b" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      toggleCollapsed();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  });

  // Panneau mobile : Échap le ferme, la page derrière ne défile pas.
  useEffect(() => {
    if (!mobileOpen) return;
    const button = menuButtonRef.current;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      button?.focus({ preventScroll: true });
    };
  }, [mobileOpen]);

  const sidebarProps = { subtitle, sections, activeHref, primaryAction, footerActions };

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Barre latérale (tablette et ordinateur) */}
      <aside
        className={`sticky top-0 z-40 hidden h-screen shrink-0 transition-[width] duration-200 ease-out md:block ${
          collapsed ? "w-[66px]" : "w-64"
        }`}
      >
        <Sidebar {...sidebarProps} collapsed={collapsed} onToggleCollapsed={wide ? toggleCollapsed : undefined} />
      </aside>

      {/* Panneau latéral (mobile) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu de navigation">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Fermer le menu"
            className="absolute inset-0 animate-fade-in cursor-default bg-overlay backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] animate-slide-in-left shadow-popover">
            <Sidebar {...sidebarProps} onNavigate={() => setMobileOpen(false)} onClose={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/70 bg-surface/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              className="-ml-1.5 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 md:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={mobileOpen}
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
            <nav aria-label="Fil d'Ariane" className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden max-w-56 truncate text-slate-500 sm:inline">{breadcrumbParent}</span>
              <Icon name="chevronRight" className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 sm:block" />
              <span aria-current="page" className="truncate font-semibold text-slate-900">
                {pageTitle}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">{headerActions}</div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 animate-slide-up px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/** Fin séparateur vertical entre les groupes d'actions de l'en-tête. */
export function HeaderDivider() {
  return <span aria-hidden className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />;
}
