import { createBrowserRouter, type ShouldRevalidateFunctionArgs } from "react-router";
import { redirectIfSignedIn } from "@/lib/api";
import RootLayout, { RootError } from "@/app/root";
import NotFound from "@/app/not-found";
import HomePage from "@/app/page";
import DemoPage from "@/app/demo/page";
import { LegalDocumentPage } from "@/app/juridique/LegalDocumentPage";
import LegalAcceptancePage, { loader as legalAcceptanceLoader } from "@/app/acceptation-conditions/page";
import LegalInformationPage, { loader as legalInformationLoader } from "@/app/informations-juridiques/page";
import AuthLayout from "@/app/(auth)/layout";
import LoginPage from "@/app/(auth)/login/page";
import RegisterPage from "@/app/(auth)/register/page";
import OnboardingPage, { loader as onboardingLoader } from "@/app/onboarding/page";
import SuspendedPage, { loader as suspendedLoader } from "@/app/suspendu/page";
import ChangePasswordPage from "@/app/changer-mot-de-passe/page";
import AppLayout, { loader as appShellLoader } from "@/app/(app)/layout";
import AppError from "@/app/(app)/error";
import DashboardPage, { loader as dashboardLoader } from "@/app/(app)/dashboard/page";
import ProductsPage, { loader as productsLoader } from "@/app/(app)/produits/page";
import StockPage, { loader as stockLoader } from "@/app/(app)/stock/page";
import StockMovementsPage, { loader as stockMovementsLoader } from "@/app/(app)/stock/mouvements/page";
import InventoriesPage from "@/app/(app)/stock/inventaires/page";
import LossesPage, { loader as lossesLoader } from "@/app/(app)/stock/pertes/page";
import StockControlPage, { loader as stockControlLoader } from "@/app/(app)/stock/controle/page";
import StockReportsPage, { loader as stockReportsLoader } from "@/app/(app)/stock/rapports/page";
import SalesPage, { loader as salesLoader } from "@/app/(app)/ventes/page";
import NewSalePage, { loader as newSaleLoader } from "@/app/(app)/ventes/nouvelle/page";
import CreditsPage, { loader as creditsLoader } from "@/app/(app)/creances/page";
import QuotesPage, { loader as quotesLoader } from "@/app/(app)/devis/page";
import NewQuotePage, { loader as newQuoteLoader } from "@/app/(app)/devis/nouveau/page";
import PurchasesPage, { loader as purchasesLoader } from "@/app/(app)/achats/page";
import CustomersPage, { loader as customersLoader } from "@/app/(app)/clients/page";
import SuppliersPage, { loader as suppliersLoader } from "@/app/(app)/fournisseurs/page";
import ExpensesPage, { loader as expensesLoader } from "@/app/(app)/depenses/page";
import SettingsPage, { loader as settingsLoader } from "@/app/(app)/parametres/page";
import SubscriptionPage, { loader as subscriptionLoader } from "@/app/(app)/abonnement/page";
import AdminLayout, { loader as adminShellLoader } from "@/app/admin/layout";
import AdminError from "@/app/admin/error";
import AdminDashboardPage, { loader as adminDashboardLoader } from "@/app/admin/page";
import AdminOrganizationsPage, { loader as adminOrganizationsLoader } from "@/app/admin/boutiques/page";
import AdminOrganizationPage, { loader as adminOrganizationLoader } from "@/app/admin/boutiques/[id]/page";
import AdminUsersPage, { loader as adminUsersLoader } from "@/app/admin/utilisateurs/page";
import AdminAnalyticsPage, { loader as adminAnalyticsLoader } from "@/app/admin/statistiques/page";
import AdminActivityPage, { loader as adminActivityLoader } from "@/app/admin/activite/page";
import AdminProfilePage, { loader as adminProfileLoader } from "@/app/admin/profil/page";
import AdminSubscriptionsPage, { loader as adminSubscriptionsLoader } from "@/app/admin/abonnements/page";
import AdminPaymentsPage, { loader as adminPaymentsLoader } from "@/app/admin/paiements/page";
import AdminAuditPage, { loader as adminAuditLoader } from "@/app/admin/journal/page";

/**
 * Le cadre (application ou administration) n'est pas rechargé quand seule la
 * recherche de l'adresse change (pagination, filtres) : ses données n'en
 * dépendent pas. Il l'est après chaque action (`router.refresh()`).
 */
function shellShouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  const onlySearchChanged = currentUrl.pathname === nextUrl.pathname && currentUrl.search !== nextUrl.search;
  return onlySearchChanged ? false : defaultShouldRevalidate;
}

/** Pages du site : mêmes adresses que l'application d'origine. */
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RootError />,
    hydrateFallbackElement: <div className="min-h-screen bg-canvas" />,
    children: [
      // Pages publiques : un visiteur déjà connecté est envoyé vers son espace.
      { path: "/", loader: ({ request }) => redirectIfSignedIn(request), element: <HomePage /> },
      // Démonstration animée : visible par tous, connecté ou non.
      { path: "demo", element: <DemoPage /> },
      // Documents juridiques : publics, lisibles aussi avant d'avoir accepté.
      { path: "conditions-utilisation", element: <LegalDocumentPage key="terms" kind="terms" /> },
      { path: "politique-confidentialite", element: <LegalDocumentPage key="privacy" kind="privacy" /> },
      { path: "acceptation-conditions", loader: legalAcceptanceLoader, element: <LegalAcceptancePage /> },
      {
        element: <AuthLayout />,
        loader: ({ request }) => redirectIfSignedIn(request),
        children: [
          { path: "login", element: <LoginPage /> },
          { path: "register", element: <RegisterPage /> },
        ],
      },
      { path: "onboarding", loader: onboardingLoader, element: <OnboardingPage /> },
      { path: "suspendu", loader: suspendedLoader, element: <SuspendedPage /> },
      // Hors du cadre de l'application : accessible avec un mot de passe temporaire.
      { path: "changer-mot-de-passe", element: <ChangePasswordPage /> },

      // Espace boutique.
      {
        element: <AppLayout />,
        loader: appShellLoader,
        shouldRevalidate: shellShouldRevalidate,
        children: [
          {
            errorElement: <AppError />,
            children: [
              { path: "dashboard", loader: dashboardLoader, element: <DashboardPage /> },
              { path: "produits", loader: productsLoader, element: <ProductsPage /> },
              { path: "stock", loader: stockLoader, element: <StockPage /> },
              { path: "stock/mouvements", loader: stockMovementsLoader, element: <StockMovementsPage /> },
              { path: "stock/inventaires", element: <InventoriesPage /> },
              { path: "stock/inventaires/:id", element: <InventoriesPage /> },
              { path: "stock/pertes", loader: lossesLoader, element: <LossesPage /> },
              { path: "stock/controle", loader: stockControlLoader, element: <StockControlPage /> },
              { path: "stock/rapports", loader: stockReportsLoader, element: <StockReportsPage /> },
              { path: "ventes", loader: salesLoader, element: <SalesPage /> },
              { path: "ventes/nouvelle", loader: newSaleLoader, element: <NewSalePage /> },
              { path: "creances", loader: creditsLoader, element: <CreditsPage /> },
              { path: "devis", loader: quotesLoader, element: <QuotesPage /> },
              { path: "devis/nouveau", loader: newQuoteLoader, element: <NewQuotePage /> },
              { path: "achats", loader: purchasesLoader, element: <PurchasesPage /> },
              { path: "clients", loader: customersLoader, element: <CustomersPage /> },
              { path: "fournisseurs", loader: suppliersLoader, element: <SuppliersPage /> },
              { path: "depenses", loader: expensesLoader, element: <ExpensesPage /> },
              { path: "parametres", loader: settingsLoader, element: <SettingsPage /> },
              { path: "abonnement", loader: subscriptionLoader, element: <SubscriptionPage /> },
              { path: "informations-juridiques", loader: legalInformationLoader, element: <LegalInformationPage /> },
            ],
          },
        ],
      },

      // Espace super administrateur.
      {
        path: "admin",
        element: <AdminLayout />,
        loader: adminShellLoader,
        shouldRevalidate: shellShouldRevalidate,
        children: [
          {
            errorElement: <AdminError />,
            children: [
              { index: true, loader: adminDashboardLoader, element: <AdminDashboardPage /> },
              { path: "boutiques", loader: adminOrganizationsLoader, element: <AdminOrganizationsPage /> },
              { path: "boutiques/:id", loader: adminOrganizationLoader, element: <AdminOrganizationPage /> },
              { path: "utilisateurs", loader: adminUsersLoader, element: <AdminUsersPage /> },
              { path: "statistiques", loader: adminAnalyticsLoader, element: <AdminAnalyticsPage /> },
              { path: "activite", loader: adminActivityLoader, element: <AdminActivityPage /> },
              { path: "profil", loader: adminProfileLoader, element: <AdminProfilePage /> },
              { path: "abonnements", loader: adminSubscriptionsLoader, element: <AdminSubscriptionsPage /> },
              { path: "paiements", loader: adminPaymentsLoader, element: <AdminPaymentsPage /> },
              { path: "journal", loader: adminAuditLoader, element: <AdminAuditPage /> },
              { path: "informations-juridiques", loader: legalInformationLoader, element: <LegalInformationPage /> },
            ],
          },
        ],
      },

      { path: "*", element: <NotFound /> },
    ],
  },
]);
