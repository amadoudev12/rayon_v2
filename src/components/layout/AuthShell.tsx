import { Icon } from "@/components/ui/Icon";
import { BrandMark } from "./BrandMark";
import { ThemeMenu } from "./HeaderMenus";
import { LegalFooterLinks } from "@/components/legal/LegalConsent";

const HIGHLIGHTS = [
  { icon: "cart", text: "Ventes, crédits et encaissements enregistrés en quelques secondes" },
  { icon: "boxes", text: "Stock suivi à chaque mouvement, alertes avant la rupture" },
  { icon: "trendingUp", text: "Marge, dépenses et bénéfice calculés pour vous" },
] as const;

/**
 * Cadre commun des écrans hors application (connexion, inscription,
 * onboarding, mot de passe) : panneau bleu nuit aux couleurs de Rayon sur
 * grand écran, formulaire centré, choix du thème toujours accessible.
 */
export function AuthShell({
  title,
  subtitle,
  width = "md",
  children,
}: {
  title: string;
  subtitle?: string;
  width?: "md" | "lg";
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Panneau d'identité (grand écran) */}
      <aside className="relative hidden w-[42%] max-w-xl shrink-0 flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-fg lg:flex xl:p-12 sidebar-navy">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-size-[44px_44px] mask-[radial-gradient(ellipse_at_top_left,black_10%,transparent_70%)]"
        />
        <div className="relative flex items-center gap-3">
          <BrandMark className="h-9 w-9" />
          <span className="text-lg font-semibold tracking-tight text-white">Rayon</span>
        </div>

        <div className="relative">
          <h2 className="max-w-sm text-3xl font-semibold leading-tight tracking-tight text-white">
            La gestion de votre commerce, en toute clarté.
          </h2>
          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li key={item.text} className="flex items-start gap-3 text-[15px] text-sidebar-muted">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-active text-sidebar-accent">
                  <Icon name={item.icon} className="h-4 w-4" />
                </span>
                <span className="pt-1.5">{item.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-sidebar-subtle">Rayon · Gestion de magasin</p>
      </aside>

      {/* Formulaire */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5 lg:invisible">
            <BrandMark className="h-8 w-8" />
            <span className="text-[15px] font-semibold tracking-tight text-slate-900">Rayon</span>
          </div>
          <ThemeMenu />
        </div>

        <main className="flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-4">
          <div className={`w-full animate-slide-up ${width === "lg" ? "max-w-xl" : "max-w-sm"}`}>
            <div className="mb-7">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
              {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {children}
          </div>
        </main>
        <LegalFooterLinks className="px-4 pb-6" />
      </div>
    </div>
  );
}
