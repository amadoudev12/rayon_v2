import { useRef, useState } from "react";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { inputClass, selectClass } from "@/components/ui/FormField";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";
import { STARTER_TRADES, type StarterProduct } from "@/lib/starter-catalogs";
import { productImportRowSchema } from "@/lib/validations/product";

type Draft = { product: StarterProduct; nom: string; prixAchat: string; prixVente: string; quantite: string };

/**
 * Produits choisis dans une liste par métier, créés par la même route que
 * l'import Excel (mêmes contrôles, mêmes catégories). La saisie est gardée si
 * la fenêtre est fermée par erreur.
 */
export function StarterCatalogModal({ open, onClose, onImported }: { open: boolean; onClose: () => void; onImported: () => void }) {
  const { push } = useToast();
  const listRef = useRef<HTMLDivElement>(null);
  const [tradeCode, setTradeCode] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const trade = STARTER_TRADES.find((item) => item.code === tradeCode);
  const selected = Object.values(drafts);
  const invalid = selected.filter((draft) => !toRow(draft));

  function toggle(product: StarterProduct) {
    setDrafts((current) => {
      const next = { ...current };
      if (next[product.key]) delete next[product.key];
      else next[product.key] = { product, nom: product.name, prixAchat: "", prixVente: "", quantite: "" };
      return next;
    });
  }

  function edit(key: string, field: "nom" | "prixAchat" | "prixVente" | "quantite", value: string) {
    setDrafts((current) => ({ ...current, [key]: { ...current[key], [field]: value } }));
  }

  /** Affiche le premier produit incomplet, y compris s'il est dans la liste d'un autre métier. */
  function showFirstInvalid() {
    setShowErrors(true);
    const { key } = invalid[0].product;
    setTradeCode(key.split(":")[0]);
    setTimeout(() => listRef.current?.querySelector<HTMLElement>(`[data-product="${CSS.escape(key)}"] input[type="number"]`)?.focus());
  }

  async function submit() {
    if (invalid.length > 0) {
      showFirstInvalid();
      return;
    }
    setSaving(true);
    try {
      const response = await apiFetch("/api/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lignes: selected.map(toRow) }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        push(body?.message ?? "L'ajout a échoué, aucun produit n'a été créé", "error");
        return;
      }
      const { crees, ignores } = body.data as { crees: number; ignores: { nom: string }[] };
      if (crees === 0) {
        push("Ces produits sont déjà dans votre catalogue", "error");
        return;
      }
      const added = crees > 1 ? `${crees} produits ajoutés` : "1 produit ajouté";
      push(ignores.length > 0 ? `${added}. Déjà présents ou en double : ${ignores.map((item) => item.nom).join(", ")}` : added, "success");
      setDrafts({});
      setShowErrors(false);
      onImported();
      onClose();
    } catch {
      push("Connexion au serveur impossible, aucun produit n'a été créé", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Choisir dans une liste"
      description="Cochez ce que vous vendez, puis indiquez vos prix. Vous pouvez préciser le nom, par exemple avec la marque."
      size="lg"
    >
      <label htmlFor="starter-trade" className="text-sm font-medium text-slate-700">
        Votre activité
      </label>
      <select id="starter-trade" className={`${selectClass} mt-1.5`} value={tradeCode} onChange={(event) => setTradeCode(event.target.value)}>
        <option value="">Choisissez une activité</option>
        {STARTER_TRADES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>

      <div ref={listRef}>
        {trade?.groups.map((group) => (
          <fieldset key={group.category} className="mt-5">
            <legend className="text-sm font-semibold text-slate-900">{group.category}</legend>
            <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {group.products.map((product) => {
                const draft = drafts[product.key];
                return (
                  <li key={product.key} data-product={product.key} className="px-3">
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-slate-800">
                      <input
                        type="checkbox"
                        checked={Boolean(draft)}
                        onChange={() => toggle(product)}
                        className="h-4 w-4 shrink-0 accent-brand-600"
                      />
                      {product.name}
                      {product.unit !== "unité" && <span className="text-xs text-slate-500">par {product.unit}</span>}
                    </label>
                    {draft && (
                      <div className="grid grid-cols-2 gap-2 pb-3 sm:grid-cols-[2fr_1fr_1fr_1fr]">
                        <Field label="Nom" value={draft.nom} onChange={(value) => edit(product.key, "nom", value)} invalid={showErrors && draft.nom.trim().length < 2} />
                        <Field label="Quantité en stock" numeric step="1" value={draft.quantite} onChange={(value) => edit(product.key, "quantite", value)} invalid={showErrors && Number(draft.quantite) < 0} />
                        <Field label="Prix d'achat" numeric value={draft.prixAchat} onChange={(value) => edit(product.key, "prixAchat", value)} invalid={showErrors && (draft.prixAchat === "" || Number(draft.prixAchat) < 0)} />
                        <Field label="Prix de vente" numeric value={draft.prixVente} onChange={(value) => edit(product.key, "prixVente", value)} invalid={showErrors && Number(draft.prixVente) <= 0} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>

      {showErrors && invalid.length > 0 && (
        <div className="mt-4">
          <Alert>
            Complétez les prix de : {invalid.map((draft) => draft.nom.trim() || draft.product.name).join(", ")}.
          </Alert>
        </div>
      )}

      <ModalFooter className="sticky -bottom-5 bg-surface pb-5 sm:rounded-b-2xl sm:-bottom-6 sm:pb-6">
        <Button type="button" variant="secondary" onClick={onClose}>
          Annuler
        </Button>
        <Button type="button" loading={saving} disabled={selected.length === 0} onClick={submit}>
          {selected.length === 0 ? "Ajouter" : `Ajouter ${selected.length} ${selected.length > 1 ? "produits" : "produit"}`}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

/** Ligne prête pour l'API ; null si elle est incomplète. Un prix d'achat vide fausserait le bénéfice : il est exigé. */
function toRow(draft: Draft) {
  if (draft.prixAchat === "" || draft.prixVente === "") return null;
  const parsed = productImportRowSchema.safeParse({
    nom: draft.nom,
    unite: draft.product.unit,
    categorie: draft.product.category,
    prixAchat: draft.prixAchat,
    prixVente: draft.prixVente,
    quantiteInitiale: draft.quantite || 0,
    seuilAlerte: 5,
  });
  return parsed.success ? parsed.data : null;
}

function Field({
  label,
  value,
  onChange,
  numeric = false,
  step = "0.01",
  invalid,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
  step?: string;
  invalid: boolean;
}) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <input
        type={numeric ? "number" : "text"}
        inputMode={numeric ? "decimal" : undefined}
        min={numeric ? 0 : undefined}
        step={numeric ? step : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid}
        className={`${inputClass} mt-1 ${invalid ? "border-red-400" : ""}`}
      />
    </label>
  );
}
