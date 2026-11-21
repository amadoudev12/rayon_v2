import { useEffect, useId, useRef, useState, type ReactElement } from "react";
import { createPortal } from "react-dom";

type Side = "right" | "top" | "bottom";

/**
 * Infobulle discrète au survol et au focus clavier. Rendue dans un portail
 * (position fixe) pour ne jamais être coupée par un conteneur qui défile,
 * comme la barre latérale. Sans `label`, l'enfant est rendu tel quel.
 */
export function Tooltip({
  label,
  side = "top",
  children,
}: {
  label: string | null | false | undefined;
  side?: Side;
  children: ReactElement;
}) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const id = useId();

  useEffect(() => () => clearTimer(), []);

  // Le libellé disparaît (barre latérale redéployée) : l'infobulle aussi.
  const [trackedLabel, setTrackedLabel] = useState(label);
  if (label !== trackedLabel) {
    setTrackedLabel(label);
    if (!label) setPosition(null);
  }

  function clearTimer() {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }

  function show() {
    if (!label) return;
    clearTimer();
    timerRef.current = setTimeout(() => {
      const target = wrapperRef.current?.firstElementChild;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (side === "right") setPosition({ top: rect.top + rect.height / 2, left: rect.right + 10 });
      else if (side === "bottom") setPosition({ top: rect.bottom + 8, left: rect.left + rect.width / 2 });
      else setPosition({ top: rect.top - 8, left: rect.left + rect.width / 2 });
    }, 120);
  }

  function hide() {
    clearTimer();
    setPosition(null);
  }

  const transform = {
    right: "translateY(-50%)",
    top: "translate(-50%, -100%)",
    bottom: "translateX(-50%)",
  }[side];

  return (
    <span
      ref={wrapperRef}
      className="contents"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onPointerDown={hide}
      aria-describedby={position ? id : undefined}
    >
      {children}
      {label &&
        position &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            style={{ top: position.top, left: position.left, transform }}
            className="pointer-events-none fixed z-200 animate-fade-in whitespace-nowrap rounded-md bg-tooltip px-2 py-1 text-xs font-medium text-tooltip-fg shadow-popover"
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  );
}
