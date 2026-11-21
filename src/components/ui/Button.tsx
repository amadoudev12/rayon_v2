import type { ButtonHTMLAttributes, AnchorHTMLAttributes } from "react";
import { Link } from "@/lib/navigation";

const BASE =
  "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg font-medium transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:translate-y-px disabled:pointer-events-none disabled:opacity-55 disabled:shadow-none disabled:active:translate-y-0 aria-disabled:pointer-events-none aria-disabled:opacity-55";

const VARIANTS = {
  primary: "bg-primary text-white shadow-xs hover:bg-primary-hover focus-visible:ring-brand-500/50",
  secondary:
    "border border-slate-200 bg-surface text-slate-700 shadow-xs hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-brand-500/40",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-brand-500/40",
  danger: "bg-danger text-white shadow-xs hover:bg-danger-hover focus-visible:ring-red-500/50",
  /** Action destructive secondaire : visible sans dominer l'écran. */
  "danger-outline":
    "border border-red-200 bg-surface text-red-600 shadow-xs hover:border-red-300 hover:bg-red-50 focus-visible:ring-red-500/40",
} as const;

const SIZES = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-9 px-3.5 text-sm gap-2",
  lg: "h-10 px-4 text-sm gap-2",
  /** Action principale d'un écran de caisse : grande cible tactile. */
  xl: "h-12 px-5 text-[15px] gap-2 rounded-xl",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
  loading?: boolean;
};

export function Spinner({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

type LinkButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
};

/** Même apparence que `Button`, mais rend un `<Link>` navigable au lieu d'un `<button>`. */
export function LinkButton({ href, variant = "primary", size = "md", className = "", children, ...props }: LinkButtonProps) {
  return (
    <Link href={href} className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`} {...props}>
      {children}
    </Link>
  );
}

/** Bouton carré ne contenant qu'une icône (actions de ligne, fermeture…). */
export function IconButton({
  label,
  tone = "default",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: "default" | "danger" }) {
  const toneClass =
    tone === "danger"
      ? "hover:bg-red-50 hover:text-red-600 focus-visible:ring-red-500/40"
      : "hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-brand-500/40";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-40 ${toneClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
