import { useLayoutEffect, useRef } from "react";

export function TableContainer({ children }: { children: React.ReactNode }) {
  return <div className="scrollbar-thin overflow-x-auto overscroll-x-contain">{children}</div>;
}

/**
 * Tableau de données. Sur mobile (< 640 px), chaque ligne devient une carte :
 * la première cellule sert de titre, les suivantes sont précédées du nom de
 * leur colonne (lu dans l'en-tête, voir `.table-stack` dans globals.css).
 * `stackOnMobile={false}` garde le défilement horizontal.
 */
export function Table({ children, stackOnMobile = true }: { children: React.ReactNode; stackOnMobile?: boolean }) {
  const tableRef = useRef<HTMLTableElement>(null);

  // Étiquette de colonne de chaque cellule, pour l'affichage en cartes.
  useLayoutEffect(() => {
    const table = tableRef.current;
    if (!stackOnMobile || !table?.tHead?.rows[0]) return;
    const headers = Array.from(table.tHead.rows[0].cells).flatMap((cell) =>
      Array.from({ length: cell.colSpan }, () => cell.textContent?.trim() ?? ""),
    );
    for (const body of Array.from(table.tBodies)) {
      for (const row of Array.from(body.rows)) {
        let column = 0;
        for (const cell of Array.from(row.cells)) {
          cell.dataset.label = cell.colSpan > 1 ? "" : (headers[column] ?? "");
          column += cell.colSpan;
        }
      }
    }
  });

  return (
    <table ref={tableRef} className={`w-full min-w-160 border-collapse text-left text-sm ${stackOnMobile ? "table-stack" : ""}`}>
      {children}
    </table>
  );
}

export function Thead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-slate-200/70 bg-slate-50/80 text-xs font-medium text-slate-500 [&_th]:font-medium">
      {children}
    </thead>
  );
}

export function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`h-10 whitespace-nowrap px-5 font-medium first:pl-5 ${className}`}>{children}</th>;
}

export function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-5 py-3.5 text-slate-600 ${className}`}>{children}</td>;
}

export function Tr({
  children,
  className = "",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  /** Rend la ligne cliquable (ex : ouvrir le détail). */
  onClick?: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      onKeyDown={
        onClick
          ? (event) => {
              // Ligne cliquable atteignable au clavier : Entrée ouvre le détail.
              if (event.key === "Enter" && event.target === event.currentTarget) onClick();
            }
          : undefined
      }
      tabIndex={onClick ? 0 : undefined}
      className={`border-b border-slate-100 transition-colors duration-100 last:border-0 hover:bg-slate-50/80 ${
        onClick ? "cursor-pointer focus-visible:bg-slate-50 focus-visible:outline-none" : ""
      } ${className}`}
    >
      {children}
    </tr>
  );
}
