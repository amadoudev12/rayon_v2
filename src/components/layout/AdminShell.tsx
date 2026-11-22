import { Link } from "@/lib/navigation";
import { usePathname, useRouter } from "@/lib/navigation";
import { signOut } from "@/lib/auth/client";
import { ADMIN_NAV_ITEMS, ADMIN_NAV_SECTIONS, isAdminNavActive } from "./admin-navigation";
import { Icon } from "@/components/ui/Icon";
import { Dropdown, MenuItem, MenuLabel } from "@/components/ui/Dropdown";
import { Tooltip } from "@/components/ui/Tooltip";
import { userStorageKey } from "@/lib/theme";
import { ShellLayout, HeaderDivider } from "./ShellLayout";
import { HEADER_ICON_BUTTON, ThemeMenu, UserMenu } from "./HeaderMenus";

/** Point d'attention affiché dans la cloche (calculé côté serveur). */
type ShellAlert = { key: string; tone: "warning" | "danger" | "neutral"; title: string; description: string; href: string };

const ALERT_DOT = { warning: "bg-amber-500", danger: "bg-red-500", neutral: "bg-slate-400" } as const;

/**
 * Cadre de l'espace super administrateur : même structure et même identité
 * visuelle que `AppShell`, avec sa propre navigation (aucun lien vers
 * l'espace commerçant, et inversement).
 */
export function AdminShell({
  children,
  user,
  alerts,
}: {
  children: React.ReactNode;
  user: { prenom: string; nom: string; email: string | null; telephone: string | null };
  alerts: ShellAlert[];
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await signOut({ redirect: false });
    router.push("/login");
  }

  const currentPage = ADMIN_NAV_ITEMS.find((item) => isAdminNavActive(item.href, pathname));
  const sections = ADMIN_NAV_SECTIONS.map((section) => ({
    title: section,
    items: ADMIN_NAV_ITEMS.filter((item) => item.section === section),
  }));

  return (
    <ShellLayout
      userKey={userStorageKey(user)}
      subtitle="Administration"
      sections={sections}
      activeHref={currentPage?.href}
      footerActions={[{ label: "Déconnexion", icon: "logout", onClick: () => void handleSignOut() }]}
      breadcrumbParent="Administration"
      pageTitle={currentPage?.label ?? "Plateforme"}
      headerActions={
        <>
          {/* Notifications : points nécessitant l'attention du super administrateur. */}
          <Dropdown
            width="w-80"
            trigger={({ open, ...props }) => (
              <Tooltip label={open ? null : "Notifications"} side="bottom">
                <button
                  type="button"
                  {...props}
                  aria-label={alerts.length > 0 ? `Notifications (${alerts.length})` : "Notifications"}
                  className={`${HEADER_ICON_BUTTON} ${open ? "bg-slate-100 text-slate-900" : ""}`}
                >
                  <Icon name="bell" className="h-4.5 w-4.5" />
                  {alerts.length > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-surface" aria-hidden />
                  )}
                </button>
              </Tooltip>
            )}
          >
            <MenuLabel>À surveiller</MenuLabel>
            {alerts.length === 0 ? (
              <p className="flex items-center gap-2 px-2.5 pb-3 pt-1 text-sm text-slate-500">
                <Icon name="checkCircle" className="h-4 w-4 text-emerald-500" />
                Rien à signaler pour le moment.
              </p>
            ) : (
              alerts.map((alert) => (
                <Link
                  key={alert.key}
                  href={alert.href}
                  role="menuitem"
                  tabIndex={-1}
                  className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-slate-100/80 focus-visible:bg-slate-100/80 focus-visible:outline-none"
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${ALERT_DOT[alert.tone]}`} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900">{alert.title}</span>
                    <span className="block text-xs text-slate-500">{alert.description}</span>
                  </span>
                </Link>
              ))
            )}
          </Dropdown>
          <ThemeMenu />
          <HeaderDivider />
          <UserMenu
            user={user}
            onSignOut={handleSignOut}
            avatarClassName="bg-inverse text-inverse-fg"
            badge={
              <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200/70">
                <Icon name="shield" className="h-3 w-3" />
                Super administrateur
              </span>
            }
          >
            <MenuItem href="/admin/profil" icon="userCircle">
              Mon profil
            </MenuItem>
            <MenuItem href="/admin/informations-juridiques" icon="file">
              Informations juridiques
            </MenuItem>
          </UserMenu>
        </>
      }
    >
      {children}
    </ShellLayout>
  );
}
