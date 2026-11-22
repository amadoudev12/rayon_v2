import { usePathname, useRouter } from "@/lib/navigation";
import { signOut } from "@/lib/auth/client";
import { useState } from "react";
import { NAV_ITEMS, NAV_SECTIONS } from "./navigation";
import { can } from "@/lib/auth/permissions";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { Icon } from "@/components/ui/Icon";
import { Spinner } from "@/components/ui/Button";
import { MenuItem } from "@/components/ui/Dropdown";
import type { Role } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api";
import { userStorageKey } from "@/lib/theme";
import { ShellLayout, HeaderDivider } from "./ShellLayout";
import { ThemeMenu, UserMenu } from "./HeaderMenus";
import { NotificationsMenu } from "./NotificationsMenu";
import { planLabel, type EntitlementsSummary } from "@/lib/subscription";
import { findActiveHref } from "./Sidebar";

type Store = { id: number; nom: string };

export function AppShell({
  children,
  user,
  organization,
  role,
  stores,
  activeStoreId,
  entitlements,
  unreadNotifications = 0,
}: {
  children: React.ReactNode;
  user: { prenom: string; nom: string; email: string | null; telephone: string | null };
  organization: { nom: string; devise: string };
  role: Role;
  stores: Store[];
  /** Null quand le membre est limité à une seule boutique (pas de sélecteur). */
  activeStoreId: number | null;
  /** Forfait et fonctionnalités non incluses (information ; le serveur contrôle). */
  entitlements?: EntitlementsSummary | null;
  unreadNotifications?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [switchingStore, setSwitchingStore] = useState(false);

  // Seules les rubriques autorisées pour le rôle sont affichées.
  const visibleNav = NAV_ITEMS.filter((item) => !item.permission || can(role, item.permission));
  const canCreateSale = can(role, "sale:create");
  const activeHref = findActiveHref(
    visibleNav.map((item) => item.href),
    pathname,
  );
  const currentPage = visibleNav.find((item) => item.href === activeHref);
  const pageTitle = pathname === "/ventes/nouvelle" ? "Nouvelle vente" : (currentPage?.label ?? "Gestion de magasin");

  async function handleSignOut() {
    await signOut({ redirect: false });
    router.push("/login");
  }

  async function handleStoreChange(storeId: number) {
    setSwitchingStore(true);
    await apiFetch("/api/session/active-store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeId }),
    });
    router.refresh();
    setSwitchingStore(false);
  }

  // Rubrique hors forfait : visible (données consultables), avec le forfait requis.
  const lockedPlan = new Map((entitlements?.locked ?? []).map((item) => [item.key, item.requiredPlan]));
  const sections = NAV_SECTIONS.map((section) => ({
    title: section,
    items: visibleNav
      .filter((item) => item.section === section)
      .map((item) => {
        const required = item.feature ? lockedPlan.get(item.feature) : undefined;
        return { href: item.href, label: item.label, icon: item.icon, hint: required ? planLabel(required) : undefined };
      }),
  })).filter((section) => section.items.length > 0);

  return (
    <ShellLayout
      userKey={userStorageKey(user)}
      subtitle={organization.nom}
      sections={sections}
      activeHref={activeHref}
      primaryAction={canCreateSale ? { href: "/ventes/nouvelle", label: "Nouvelle vente", icon: "plus" } : undefined}
      breadcrumbParent={organization.nom}
      pageTitle={pageTitle}
      headerActions={
        <>
          {activeStoreId !== null && stores.length > 1 && (
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                {switchingStore ? <Spinner className="h-3.5 w-3.5" /> : <Icon name="store" className="h-4 w-4" />}
              </span>
              <select
                value={activeStoreId}
                disabled={switchingStore}
                onChange={(event) => handleStoreChange(Number(event.target.value))}
                aria-label="Boutique active"
                title="Boutique active"
                className="h-9 max-w-30 cursor-pointer truncate rounded-lg border border-slate-200 bg-surface pl-8.5 pr-8 text-[13px] font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-300 focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/15 disabled:opacity-60 sm:max-w-56"
              >
                {stores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.nom}
                  </option>
                ))}
              </select>
            </div>
          )}
          <NotificationsMenu initialUnread={unreadNotifications} />
          <ThemeMenu />
          <HeaderDivider />
          <UserMenu
            user={user}
            onSignOut={handleSignOut}
            badge={
              <span className="inline-flex items-center rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200/70">
                {ROLE_LABELS[role]}
              </span>
            }
          >
            <MenuItem href="/abonnement" icon="crown">
              Abonnement
            </MenuItem>
            <MenuItem href="/changer-mot-de-passe" icon="lock">
              Mot de passe et appareils
            </MenuItem>
            <MenuItem href="/informations-juridiques" icon="shield">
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
