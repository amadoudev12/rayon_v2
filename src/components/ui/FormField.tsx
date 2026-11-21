import { Icon } from "./Icon";

export function FormField({
  label,
  htmlFor,
  error,
  children,
  hint,
  required = false,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  /** Ajoute un repère discret « obligatoire » au libellé. */
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-slate-700">
        {label}
        {required && (
          <span className="ml-0.5 text-red-500" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600" role="alert">
          <Icon name="alertCircle" className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          {error}
        </p>
      )}
    </div>
  );
}

const FIELD_BASE =
  "w-full rounded-lg border border-slate-200 bg-surface text-sm text-slate-900 shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/15 aria-invalid:border-red-300 aria-invalid:focus:border-red-500 aria-invalid:focus:ring-red-500/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

/** Champ texte, nombre, textarea. */
export const inputClass = `${FIELD_BASE} px-3 py-[7px]`;

/** Liste déroulante : réserve la place du chevron défini dans globals.css. */
export const selectClass = `${FIELD_BASE} h-9 cursor-pointer py-0 pl-3 pr-9`;
