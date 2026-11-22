import type { ComponentProps } from "react";
import { useLoaderData } from "react-router";
import { loadPage } from "@/lib/api";
import { AppShell } from "@/components/layout/AppShell";
import { PageOutlet } from "@/components/layout/PageOutlet";
import AppLoading from "./loading";
import { SubscriptionBanner } from "@/components/ui/SubscriptionBanner";
import { LegalUpdateNotice } from "@/components/legal/LegalUpdateNotice";
import type { SubscriptionAccess } from "@/lib/subscription";

type AppShellData = Omit<ComponentProps<typeof AppShell>, "children"> & {
  subscription?: SubscriptionAccess | null;
  canManageSubscription?: boolean;
};

/** Compte, organisation et boutiques du cadre : relus en base par le backend à chaque chargement. */
export function loader() {
  return loadPage<AppShellData>("/shell");
}

export default function AppLayout() {
  const { user, organization, role, stores, activeStoreId, subscription, entitlements, unreadNotifications, canManageSubscription } =
    useLoaderData<AppShellData>();

  return (
    <AppShell
      user={user}
      organization={organization}
      role={role}
      stores={stores}
      activeStoreId={activeStoreId}
      entitlements={entitlements}
      unreadNotifications={unreadNotifications}
    >
      <LegalUpdateNotice />
      <SubscriptionBanner access={subscription} canManage={canManageSubscription ?? false} />
      <PageOutlet fallback={<AppLoading />} />
    </AppShell>
  );
}
