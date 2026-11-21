import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { Link, usePathname } from "@/lib/navigation";
import { Icon } from "./Icon";

type TriggerProps = {
  ref: Ref<HTMLButtonElement>;
  onClick: (event: React.MouseEvent) => void;
  "aria-haspopup": "menu";
  "aria-expanded": boolean;
  "aria-controls": string | undefined;
};

const CloseContext = createContext<() => void>(() => undefined);

/**
 * Menu déroulant : profil, thème, notifications, actions d'une ligne de
 * tableau… Rendu dans un portail, il n'est jamais coupé par un tableau qui
 * défile. Se ferme au clic extérieur, avec Échap (le focus revient au
 * bouton), au défilement de la page et après le choix d'une option.
 */
export function Dropdown({
  trigger,
  children,
  align = "end",
  width = "w-56",
}: {
  trigger: (props: TriggerProps & { open: boolean }) => ReactNode;
  children: ReactNode;
  align?: "start" | "end";
  /** Classe de largeur du panneau. */
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const id = useId();

  // Changement de page (lien du menu suivi) : le menu se referme.
  const pathname = usePathname();
  const [trackedPathname, setTrackedPathname] = useState(pathname);
  if (pathname !== trackedPathname) {
    setTrackedPathname(pathname);
    setOpen(false);
    setPosition(null);
  }

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setPosition(null);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  function toggle(event: React.MouseEvent) {
    // Le bouton peut se trouver dans une ligne cliquable : le clic s'arrête ici.
    event.stopPropagation();
    if (open) return close();
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition(
      align === "end"
        ? { top: rect.bottom + 6, right: Math.max(8, window.innerWidth - rect.right) }
        : { top: rect.bottom + 6, left: Math.max(8, rect.left) },
    );
    setOpen(true);
  }

  // Pas assez de place sous le bouton : le panneau s'ouvre au-dessus.
  useLayoutEffect(() => {
    if (!open || !panelRef.current || !triggerRef.current) return;
    const panel = panelRef.current.getBoundingClientRect();
    const trigger = triggerRef.current.getBoundingClientRect();
    if (panel.bottom > window.innerHeight - 8 && trigger.top - panel.height - 6 > 8) {
      setPosition((current) => (current ? { ...current, top: trigger.top - panel.height - 6 } : current));
    }
    panelRef.current.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close(true);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])') ?? []);
      if (items.length === 0) return;
      event.preventDefault();
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = event.key === "ArrowDown" ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
      items[next].focus();
    };
    const handleScroll = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return;
      close();
    };
    const handleResize = () => close();
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [open, close]);

  return (
    <>
      {trigger({
        ref: triggerRef,
        onClick: toggle,
        open,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": open ? id : undefined,
      })}
      {open &&
        position &&
        createPortal(
          <CloseContext.Provider value={() => close()}>
            <div
              ref={panelRef}
              id={id}
              role="menu"
              tabIndex={-1}
              style={position}
              // Les événements React traversent les portails : un clic dans le menu
              // ne doit pas atteindre la ligne de tableau qui le contient.
              onClick={(event) => event.stopPropagation()}
              className={`fixed z-60 max-w-[calc(100vw-1rem)] animate-scale-in rounded-xl border border-slate-200/80 bg-surface p-1.5 shadow-popover outline-none ${width} ${
                align === "end" ? "origin-top-right" : "origin-top-left"
              }`}
            >
              {children}
            </div>
          </CloseContext.Provider>,
          document.body,
        )}
    </>
  );
}

const ITEM =
  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors duration-100 focus-visible:outline-none";

/** Option d'un menu : lien (`href`) ou action (`onSelect`). Le menu se ferme après le choix. */
export function MenuItem({
  icon,
  href,
  onSelect,
  tone = "default",
  disabled = false,
  checked,
  children,
}: {
  icon?: string;
  href?: string;
  onSelect?: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
  /** Option à cocher (choix du thème…) : affiche une coche quand elle est active. */
  checked?: boolean;
  children: ReactNode;
}) {
  const close = useContext(CloseContext);
  const toneClass =
    tone === "danger"
      ? "text-red-600 hover:bg-red-50 focus-visible:bg-red-50"
      : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 focus-visible:bg-slate-100/80 focus-visible:text-slate-900";
  const iconClass = tone === "danger" ? "text-red-500" : "text-slate-400";
  const content = (
    <>
      {icon && <Icon name={icon} className={`h-4 w-4 shrink-0 ${iconClass}`} />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {checked && <Icon name="check" className="h-4 w-4 shrink-0 text-brand-600" />}
    </>
  );
  const role = checked === undefined ? "menuitem" : "menuitemradio";

  if (href && !disabled) {
    return (
      <Link href={href} role={role} tabIndex={-1} onClick={close} className={`${ITEM} ${toneClass}`}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      role={role}
      tabIndex={-1}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={() => {
        close();
        onSelect?.();
      }}
      className={`${ITEM} ${toneClass} disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {content}
    </button>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <p className="px-2.5 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">{children}</p>;
}

export function MenuSeparator() {
  return <div role="separator" className="-mx-1.5 my-1.5 h-px bg-slate-100" />;
}

/** Bouton « ⋯ » qui ouvre les actions secondaires d'une ligne de tableau. */
export function RowActions({ label = "Actions", children }: { label?: string; children: ReactNode }) {
  return (
    <Dropdown
      width="w-52"
      trigger={({ open, ...props }) => (
        <button
          type="button"
          {...props}
          aria-label={label}
          title={label}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
            open ? "bg-slate-100 text-slate-700" : ""
          }`}
        >
          <Icon name="more" className="h-4 w-4" />
        </button>
      )}
    >
      {children}
    </Dropdown>
  );
}
