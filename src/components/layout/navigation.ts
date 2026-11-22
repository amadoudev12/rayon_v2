import type { Permission } from "@/lib/auth/permissions";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  permission?: Permission;
  /**
   * Fonctionnalité du forfait (clé du catalogue serveur). Non incluse : la
   * rubrique reste visible (les données existantes restent consultables) avec
   * le forfait requis ; le serveur refuse les opérations correspondantes.
   */
  feature?: string;
  /** Groupe d'affichage dans la barre latérale. */
  section: "Général" | "Catalogue" | "Commerce" | "Gestion";
};

export const NAV_SECTIONS = ["Général", "Catalogue", "Commerce", "Gestion"] as const;

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Tableau de bord", icon: "dashboard", section: "Général" },
  { href: "/produits", label: "Produits", icon: "box", section: "Catalogue" },
  { href: "/stock", label: "Stock", icon: "boxes", section: "Catalogue" },
  { href: "/stock/inventaires", label: "Inventaires", icon: "clipboard", permission: "inventory:read", feature: "advanced_stock", section: "Catalogue" },
  { href: "/stock/pertes", label: "Pertes et casses", icon: "packageX", permission: "loss:read", feature: "losses", section: "Catalogue" },
  { href: "/stock/controle", label: "Alertes de stock", icon: "bellRing", permission: "stock:report", section: "Catalogue" },
  { href: "/stock/rapports", label: "Valorisation", icon: "pie", permission: "stock:report", feature: "advanced_stock", section: "Catalogue" },
  { href: "/ventes", label: "Ventes", icon: "cart", section: "Commerce" },
  { href: "/creances", label: "Créances", icon: "handCoins", section: "Commerce" },
  { href: "/devis", label: "Devis", icon: "file", feature: "quotes", section: "Commerce" },
  { href: "/achats", label: "Achats", icon: "truck", permission: "purchase:manage", feature: "purchases", section: "Commerce" },
  { href: "/clients", label: "Clients", icon: "users", section: "Commerce" },
  { href: "/fournisseurs", label: "Fournisseurs", icon: "building", permission: "supplier:manage", feature: "suppliers", section: "Commerce" },
  { href: "/depenses", label: "Dépenses", icon: "wallet", permission: "expense:manage", section: "Gestion" },
  { href: "/parametres", label: "Paramètres", icon: "settings", permission: "members:manage", section: "Gestion" },
  { href: "/abonnement", label: "Abonnement", icon: "crown", section: "Gestion" },
  { href: "/informations-juridiques", label: "Informations juridiques", icon: "shield", section: "Gestion" },
];
