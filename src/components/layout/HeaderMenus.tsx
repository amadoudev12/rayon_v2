import { Dropdown, MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/Dropdown";
import { Icon } from "@/components/ui/Icon";
import { Tooltip } from "@/components/ui/Tooltip";
import { initials } from "@/lib/format";
import { userContact } from "@/lib/auth/identifier";
import { THEME_OPTIONS, useTheme } from "@/lib/theme";

/** Bouton icône de l'en-tête (thème, notifications…). */
export const HEADER_ICON_BUTTON =
  "relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40";

/** Choix du thème : clair, sombre ou automatique. Le changement est immédiat. */
export function ThemeMenu() {
  const { preference, resolved, setPreference } = useTheme();
  const current = THEME_OPTIONS.find((option) => option.value === preference) ?? THEME_OPTIONS[2];

  return (
    <Dropdown
      width="w-48"
      trigger={({ open, ...props }) => (
        <Tooltip label={open ? null : `Thème : ${current.label.toLowerCase()}`} side="bottom">
          <button
            type="button"
            {...props}
            aria-label={`Thème : ${current.label}`}
            className={`${HEADER_ICON_BUTTON} ${open ? "bg-slate-100 text-slate-900" : ""}`}
          >
            <Icon name={resolved === "dark" ? "moon" : "sun"} className="h-4.5 w-4.5" />
          </button>
        </Tooltip>
      )}
    >
      <MenuLabel>Apparence</MenuLabel>
      {THEME_OPTIONS.map((option) => (
        <MenuItem
          key={option.value}
          icon={option.icon}
          checked={preference === option.value}
          onSelect={() => setPreference(option.value)}
        >
          {option.label}
        </MenuItem>
      ))}
    </Dropdown>
  );
}

type MenuUser = { prenom: string; nom: string; email: string | null; telephone: string | null };

/** Avatar, identité, rôle et actions du compte connecté. */
export function UserMenu({
  user,
  badge,
  avatarClassName = "bg-primary text-white",
  children,
  onSignOut,
}: {
  user: MenuUser;
  /** Rôle ou statut affiché sous l'identité. */
  badge: React.ReactNode;
  avatarClassName?: string;
  /** Liens propres à l'espace (profil, mot de passe…). */
  children?: React.ReactNode;
  onSignOut: () => void;
}) {
  const avatar = (size: string) => (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${avatarClassName} ${size}`}>
      {initials(user.prenom, user.nom)}
    </span>
  );

  return (
    <Dropdown
      width="w-68"
      trigger={({ open, ...props }) => (
        <button
          type="button"
          {...props}
          aria-label={`Compte de ${user.prenom} ${user.nom}`}
          className={`flex h-9 items-center gap-2 rounded-lg pl-1 pr-1 text-sm transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 sm:pr-2 ${
            open ? "bg-slate-100" : ""
          }`}
        >
          {avatar("h-7 w-7 text-[11px]")}
          <span className="hidden max-w-32 truncate font-medium text-slate-700 md:inline">{user.prenom}</span>
          <Icon name="chevronDown" className={`hidden h-3.5 w-3.5 text-slate-400 transition-transform duration-150 md:block ${open ? "rotate-180" : ""}`} />
        </button>
      )}
    >
      <div className="flex items-center gap-3 px-2.5 pb-2 pt-2.5">
        {avatar("h-10 w-10 text-sm")}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {user.prenom} {user.nom}
          </p>
          <p className="truncate text-xs text-slate-500">{userContact(user)}</p>
        </div>
      </div>
      <div className="px-2.5 pb-2">{badge}</div>
      <MenuSeparator />
      {children}
      {children && <MenuSeparator />}
      <MenuItem icon="logout" onSelect={onSignOut}>
        Déconnexion
      </MenuItem>
    </Dropdown>
  );
}
