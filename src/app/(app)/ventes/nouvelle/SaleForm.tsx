import { useEffect, useMemo, useRef, useState } from "react";
import { sendJson } from "@/lib/mutation";
import { useRouter } from "@/lib/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { inputClass, selectClass } from "@/components/ui/FormField";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";
import { Alert } from "@/components/ui/Alert";
import { documentNumber, formatMoney } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { apiFetch } from "@/lib/api";
import { SaleDetailsModal } from "../SaleDetailsModal";
import { QuoteDetailsModal } from "../../devis/QuoteDetailsModal";

type Product = { id: number; nom: string; unite: string; prixVente: number; quantiteStock: number };
type Customer = { id: number; nom: string };
type CartLine = {
  productId: number;
  name: string;
  unit: string;
  /** Prix appliqué : celui du catalogue, ou le prix négocié avec le client. */
  unitPrice: number;
  catalogPrice: number;
  quantity: number;
  maxQuantity: number;
};

/** Devis à transformer en vente (page `/ventes/nouvelle?devis=ID`). */
export type QuoteToConvert = {
  id: number;
  clientId: number | null;
  remise: number;
  /** Vente déjà issue de ce devis : il ne peut plus être transformé. */
  venteId: number | null;
  lignes: { produitId: number | null; designation: string; quantite: number; prixUnitaire: number }[];
};

const PAYMENT_METHODS = Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label }));

/** Icône de chaque mode de paiement (boutons de la caisse). */
const PAYMENT_ICONS: Record<string, string> = {
  CASH: "banknote",
  MOBILE_MONEY: "smartphone",
  CARD: "creditCard",
  CREDIT: "handCoins",
  OTHER: "more",
};

/**
 * Vente en cours de saisie, sous la forme attendue par le serveur : sert au
 * brouillon automatique (navigateur) et aux ventes en attente (serveur).
 */
export type SaleDraft = {
  lignes: { produitId: number; quantite: number; prixUnitaire?: number }[];
  clientId?: number | null;
  modePaiement: string;
  remise: number;
  montantPaye?: number | null;
  modePaiementAcompte?: string | null;
  dateEcheance?: string | null;
  note?: string | null;
};

const DRAFT_KEY = (storeId: number) => `rayon:vente-en-cours:${storeId}`;

/** Brouillon enregistré dans ce navigateur pour cette boutique (null si absent ou illisible). */
export function readStoredDraft(storeId: number): SaleDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY(storeId));
    const draft = raw ? (JSON.parse(raw) as SaleDraft) : null;
    return draft && Array.isArray(draft.lignes) && draft.lignes.length > 0 ? draft : null;
  } catch {
    return null;
  }
}

export function clearStoredDraft(storeId: number) {
  try {
    window.localStorage.removeItem(DRAFT_KEY(storeId));
  } catch {
    /* stockage indisponible : rien à effacer */
  }
}

function storeDraft(storeId: number, draft: SaleDraft | null) {
  try {
    if (draft && draft.lignes.length > 0) window.localStorage.setItem(DRAFT_KEY(storeId), JSON.stringify(draft));
    else window.localStorage.removeItem(DRAFT_KEY(storeId));
  } catch {
    /* stockage indisponible (navigation privée) : le brouillon n'est simplement pas conservé */
  }
}

/**
 * Panier reconstruit à partir de lignes (brouillon ou vente reprise) avec le
 * catalogue À JOUR : produits retirés ou épuisés signalés, quantités bornées
 * au stock actuel. Le serveur revérifie de toute façon à l'encaissement.
 */
function cartFromLines(lines: SaleDraft["lignes"], products: Product[]) {
  return cartFromQuote(
    {
      id: 0,
      clientId: null,
      remise: 0,
      venteId: null,
      lignes: lines.map((line) => {
        const product = products.find((candidate) => candidate.id === line.produitId);
        return { produitId: line.produitId, designation: product?.nom ?? `Produit n° ${line.produitId}`, quantite: line.quantite, prixUnitaire: line.prixUnitaire ?? product?.prixVente ?? 0 };
      }),
    },
    products,
  );
}

/**
 * Panier prérempli à partir d'un devis : prix et quantités du devis. Les
 * produits supprimés, archivés ou en stock insuffisant sont signalés.
 */
function cartFromQuote(quote: QuoteToConvert, products: Product[]) {
  const cart: CartLine[] = [];
  const warnings: string[] = [];
  for (const line of quote.lignes) {
    const product = products.find((candidate) => candidate.id === line.produitId);
    if (!product) {
      warnings.push(`« ${line.designation} » n'est plus en vente : ligne retirée.`);
      continue;
    }
    if (product.quantiteStock <= 0) {
      warnings.push(`« ${line.designation} » est en rupture de stock : ligne retirée.`);
      continue;
    }
    if (product.quantiteStock < line.quantite) {
      warnings.push(`« ${line.designation} » : ${product.quantiteStock} en stock sur ${line.quantite} prévus, quantité ajustée.`);
    }
    cart.push({
      productId: product.id,
      name: product.nom,
      unit: product.unite,
      unitPrice: line.prixUnitaire,
      catalogPrice: product.prixVente,
      quantity: Math.min(line.quantite, product.quantiteStock),
      maxQuantity: product.quantiteStock,
    });
  }
  return { cart, warnings };
}

/** Validité proposée par défaut pour un devis : 30 jours, au format AAAA-MM-JJ. */
function defaultValidity() {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/**
 * Panier de vente, ou de devis avec `mode="quote"` : même choix de produits,
 * mêmes prix et même remise, mais un devis ne limite pas les quantités au
 * stock, n'a pas de paiement et n'engage rien.
 */
export function SaleForm({
  products,
  customers: initialCustomers,
  currency,
  pricing,
  mode = "sale",
  fromQuote,
  onRestart,
  storeId,
  initialDraft,
  onDraftChange,
  onHeld,
}: {
  products: Product[];
  customers: Customer[];
  currency: string;
  /** Plafond de remise du rôle (null : sans limite), appliqué aussi par le serveur. */
  pricing?: { maxDiscountPct: number | null; belowCostAllowed: boolean };
  mode?: "sale" | "quote";
  /** Devis transformé en vente : panier, client et remise repris du devis. */
  fromQuote?: QuoteToConvert | null;
  /** « Nouvelle vente / Nouveau devis » après un enregistrement : la page repart d'un formulaire vide. */
  onRestart?: () => void;
  /** Boutique de la vente : le brouillon automatique est propre à chaque boutique. */
  storeId?: number;
  /** Vente reprise (mise en attente) : prioritaire sur le brouillon du navigateur. */
  initialDraft?: SaleDraft | null;
  /** Vente en cours, transmise à la page (pour la mettre en attente avant d'en reprendre une autre). */
  onDraftChange?: (draft: SaleDraft | null) => void;
  /** Après une mise en attente réussie : la page repart d'un panier vide. */
  onHeld?: () => void;
}) {
  const isQuote = mode === "quote";
  // Un devis déjà transformé n'est pas repris : le serveur refuserait la vente.
  const quote = !isQuote && fromQuote && !fromQuote.venteId ? fromQuote : null;
  const router = useRouter();
  const { push } = useToast();
  // Point de départ : devis à transformer, sinon vente reprise, sinon brouillon de ce navigateur.
  const [start] = useState<SaleDraft | null>(() =>
    isQuote || quote ? null : (initialDraft ?? (storeId ? readStoredDraft(storeId) : null)),
  );
  const [prefill] = useState(() =>
    quote ? cartFromQuote(quote, products) : start ? cartFromLines(start.lignes, products) : { cart: [], warnings: [] },
  );
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>(prefill.cart);
  const [customers, setCustomers] = useState(initialCustomers);
  const [customerId, setCustomerId] = useState<string>(
    quote?.clientId ? String(quote.clientId) : start?.clientId && initialCustomers.some((customer) => customer.id === start.clientId) ? String(start.clientId) : "",
  );
  const [newCustomerName, setNewCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(start?.modePaiement ?? "CASH");
  const [initialTender, setInitialTender] = useState(start?.modePaiementAcompte ?? "CASH");
  const [discount, setDiscount] = useState(quote?.remise ?? start?.remise ?? 0);
  const [dueDate, setDueDate] = useState(start?.dateEcheance ?? "");
  const [initialPayment, setInitialPayment] = useState(start?.montantPaye ? String(start.montantPaye) : "");
  const [holding, setHolding] = useState(false);
  const [freeCustomerName, setFreeCustomerName] = useState("");
  const [validUntil, setValidUntil] = useState(defaultValidity);
  const [note, setNote] = useState(start?.note ?? "");
  const [submitting, setSubmitting] = useState(false);
  const saleKey = useRef<string | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Sur ordinateur, la recherche est prête dès l'ouverture : le caissier tape
  // directement (pas sur mobile, où le clavier masquerait l'écran).
  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) searchRef.current?.focus({ preventScroll: true });
  }, []);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products.slice(0, 20);
    return products.filter((product) => product.nom.toLowerCase().includes(term)).slice(0, 20);
  }, [products, search]);

  const subtotal = cart.reduce((total, line) => total + line.unitPrice * line.quantity, 0);
  const total = Math.max(0, subtotal - discount);
  // Remise effective (prix négociés + remise globale) en % du prix catalogue.
  const catalogTotal = cart.reduce((sum, line) => sum + line.catalogPrice * line.quantity, 0);
  const effectiveDiscountPct = catalogTotal > 0 ? Math.max(0, ((catalogTotal - total) / catalogTotal) * 100) : 0;
  const overCap = !isQuote && pricing?.maxDiscountPct != null && effectiveDiscountPct > pricing.maxDiscountPct + 1e-9;
  const isCredit = !isQuote && paymentMethod === "CREDIT";
  const firstPayment = Number(initialPayment) || 0;
  const creditError = !isCredit
    ? null
    : !customerId
      ? "Sélectionnez le client : il est obligatoire pour une vente à crédit."
      : firstPayment < 0 || firstPayment > total
        ? "Le premier versement doit être compris entre 0 et le total."
        : null;

  // Vente en cours sous la forme du serveur (prix envoyé seulement s'il a été négocié).
  const draft: SaleDraft | null =
    isQuote || cart.length === 0
      ? null
      : {
          lignes: cart.map((line) => ({
            produitId: line.productId,
            quantite: line.quantity,
            ...(line.unitPrice !== line.catalogPrice ? { prixUnitaire: line.unitPrice } : {}),
          })),
          clientId: customerId ? Number(customerId) : null,
          modePaiement: paymentMethod,
          remise: discount,
          montantPaye: isCredit ? firstPayment : null,
          modePaiementAcompte: isCredit ? initialTender : null,
          dateEcheance: isCredit && dueDate ? dueDate : null,
          note: note.trim() || null,
        };
  const draftJson = JSON.stringify(draft);

  // Brouillon automatique : quitter l'écran (ajouter un client, consulter un
  // stock…) puis revenir retrouve la vente telle qu'elle était.
  useEffect(() => {
    if (isQuote || createdId || !storeId) return;
    storeDraft(storeId, draftJson === "null" ? null : (JSON.parse(draftJson) as SaleDraft));
    onDraftChange?.(draftJson === "null" ? null : (JSON.parse(draftJson) as SaleDraft));
  }, [draftJson, isQuote, createdId, storeId, onDraftChange]);

  async function holdCurrentSale() {
    if (!draft) return;
    setHolding(true);
    const result = await sendJson<{ libelle: string }>(`/api/held-sales${storeId ? `?storeId=${storeId}` : ""}`, { panier: draft });
    setHolding(false);
    if (!result.ok) {
      push(result.message, "error");
      return;
    }
    if (storeId) clearStoredDraft(storeId);
    push(`Vente « ${result.data.libelle} » mise en attente`, "success");
    onHeld?.();
  }

  function addToCart(product: Product) {
    if (!isQuote && product.quantiteStock <= 0) return;
    // Un devis n'engage pas le stock : la quantité n'est pas plafonnée.
    const maxQuantity = isQuote ? Number.MAX_SAFE_INTEGER : product.quantiteStock;
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        if (existing.quantity >= maxQuantity) return current;
        return current.map((line) =>
          line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [
        ...current,
        {
          productId: product.id,
          name: product.nom,
          unit: product.unite,
          unitPrice: product.prixVente,
          catalogPrice: product.prixVente,
          quantity: 1,
          maxQuantity,
        },
      ];
    });
  }

  /** Prix négocié avec le client pour cette ligne ; le catalogue n'est pas modifié. */
  function updatePrice(productId: number, price: number) {
    setCart((current) =>
      current.map((line) => (line.productId === productId ? { ...line, unitPrice: Math.max(0, price || 0) } : line)),
    );
  }

  function updateQuantity(productId: number, quantity: number) {
    setCart((current) =>
      current
        .map((line) =>
          line.productId === productId
            ? { ...line, quantity: Math.max(1, Math.min(quantity, line.maxQuantity)) }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  function removeLine(productId: number) {
    setCart((current) => current.filter((line) => line.productId !== productId));
  }

  async function addCustomer() {
    if (!newCustomerName.trim()) return;
    const response = await apiFetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nom: newCustomerName.trim() }),
    });
    const body = await response.json();
    if (!response.ok) {
      push(body?.message ?? "Impossible d'ajouter ce client", "error");
      return;
    }
    setCustomers((current) => [...current, body.data]);
    setCustomerId(String(body.data.id));
    setNewCustomerName("");
  }

  async function submit() {
    if (cart.length === 0 || creditError) return;
    setSubmitting(true);
    try {
      // Le prix n'est envoyé que s'il a été négocié : sinon le serveur applique le prix du catalogue.
      const lignes = cart.map((line) => ({
        produitId: line.productId,
        quantite: line.quantity,
        prixUnitaire: line.unitPrice !== line.catalogPrice ? line.unitPrice : undefined,
      }));
      const clientId = customerId ? Number(customerId) : undefined;
      const response = await apiFetch(isQuote ? "/api/quotes" : "/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(!isQuote ? { "Idempotency-Key": (saleKey.current ??= crypto.randomUUID()) } : {}) },
        body: JSON.stringify(
          isQuote
            ? {
                lignes,
                clientId,
                nomClient: clientId ? undefined : freeCustomerName.trim() || undefined,
                remise: discount,
                valableJusquAu: validUntil || undefined,
                note: note.trim() || undefined,
              }
            : {
                lignes,
                clientId,
                modePaiement: paymentMethod,
                remise: discount,
                montantPaye: isCredit ? firstPayment : undefined,
                modePaiementAcompte: isCredit ? initialTender : undefined,
                dateEcheance: isCredit && dueDate ? dueDate : undefined,
                devisId: quote?.id,
              },
        ),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        push(body?.message ?? (isQuote ? "Impossible d'enregistrer le devis" : "Impossible d'enregistrer la vente"), "error");
        return;
      }
      push(isQuote ? "Devis enregistré" : "Vente enregistrée avec succès", "success");
      saleKey.current = null;
      if (!isQuote && storeId) clearStoredDraft(storeId);
      // Le reçu (ou le devis) s'affiche aussitôt, prêt à être imprimé.
      setCreatedId(body.data.id);
    } finally {
      setSubmitting(false);
    }
  }

  const restartLabel = isQuote ? "Nouveau devis" : "Nouvelle vente";
  const restartButton = (
    <Button type="button" onClick={() => onRestart?.()}>
      <Icon name="plus" className="h-4 w-4" />
      {restartLabel}
    </Button>
  );

  const articleCount = cart.reduce((count, line) => count + line.quantity, 0);

  /** Entrée dans la recherche : ajoute le premier produit disponible et vide le champ. */
  function addFirstMatch() {
    if (!search.trim()) return;
    const candidate = filteredProducts.find((product) => isQuote || product.quantiteStock > 0);
    if (!candidate) return;
    addToCart(candidate);
    setSearch("");
  }

  return (
    <div className={`grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-3 ${cart.length > 0 && !createdId ? "pb-24 lg:pb-0" : ""}`}>
      {fromQuote && !isQuote && (
        <div className="space-y-2 lg:col-span-3">
          {fromQuote.venteId ? (
            <Alert tone="warning">
              Le devis {documentNumber("DEV", fromQuote.id)} a déjà été transformé en vente ({documentNumber("VTE", fromQuote.venteId)}). Vous
              pouvez saisir une nouvelle vente normalement.
            </Alert>
          ) : (
            <Alert tone="info">
              Vente créée à partir du devis <span className="font-medium">{documentNumber("DEV", fromQuote.id)}</span> : produits, prix,
              client et remise sont repris. Vérifiez le panier, choisissez le paiement puis encaissez.
            </Alert>
          )}
          {prefill.warnings.length > 0 && (
            <Alert tone="warning">
              <ul className="list-disc space-y-0.5 pl-4">
                {prefill.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Alert>
          )}
        </div>
      )}
      {!fromQuote && start && prefill.warnings.length > 0 && (
        <div className="lg:col-span-3">
          <Alert tone="warning">
            Le stock a changé depuis la mise de côté de cette vente :
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {prefill.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </Alert>
        </div>
      )}
      <Card className="lg:col-span-2">
        <CardHeader
          title="Produits"
          description={
            isQuote ? "Cliquez sur un produit pour l'ajouter au devis (le stock n'est pas réservé)." : "Cliquez sur un produit pour l'ajouter au panier."
          }
        />
        <div className="p-4">
          <div className="relative mb-4">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                addFirstMatch();
              }}
              placeholder="Rechercher un produit à ajouter…"
              aria-label="Rechercher un produit"
              aria-describedby="product-search-hint"
              className={`${inputClass} h-11 pl-10 text-[15px] sm:pr-28`}
            />
            <kbd
              id="product-search-hint"
              className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border font-sans border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-400 sm:block"
              title="Entrée ajoute le premier résultat"
            >
              Entrée ↵ ajoute
            </kbd>
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyState compact icon="search" title="Aucun produit trouvé" description="Essayez un autre nom de produit." />
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const outOfStock = product.quantiteStock <= 0;
                const inCart = cart.find((line) => line.productId === product.id)?.quantity ?? 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={outOfStock && !isQuote}
                    onClick={() => addToCart(product)}
                    aria-label={`Ajouter ${product.nom}${inCart > 0 ? ` (${inCart} dans le panier)` : ""}`}
                    className={`group flex min-h-15 items-center justify-between gap-3 rounded-xl border bg-surface px-3.5 py-2.5 text-left shadow-xs transition-[border-color,background-color,box-shadow] duration-150 hover:border-brand-300 hover:bg-brand-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 active:translate-y-px disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 disabled:shadow-none ${
                      inCart > 0 ? "border-brand-300 bg-brand-50/30" : "border-slate-200"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{product.nom}</p>
                      <p className="tabular mt-0.5 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{formatMoney(product.prixVente, currency)}</span>
                        {" · "}
                        {outOfStock ? (
                          <span className="font-medium text-red-600">Rupture</span>
                        ) : (
                          `${product.quantiteStock} ${product.unite} en stock`
                        )}
                      </p>
                    </div>
                    {inCart > 0 ? (
                      <span className="tabular flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg bg-primary px-2 text-sm font-semibold text-white shadow-xs">
                        {inCart}
                      </span>
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-400 ring-1 ring-inset ring-slate-200 transition-colors group-hover:bg-primary group-hover:text-white group-hover:ring-transparent group-disabled:bg-slate-50 group-disabled:text-slate-300 group-disabled:ring-slate-200">
                        <Icon name="plus" className="h-4 w-4" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      <Card className="lg:sticky lg:top-22">
        <div id="sale-cart" className="scroll-mt-20" />
        <CardHeader
          title={isQuote ? "Devis" : "Panier"}
          description={
            cart.length === 0
              ? "Aucun article"
              : `${cart.length} produit${cart.length > 1 ? "s" : ""} · ${articleCount} article${articleCount > 1 ? "s" : ""}`
          }
        />
        <div className="scrollbar-thin max-h-80 divide-y divide-slate-100 overflow-y-auto lg:max-h-[min(22rem,40vh)]">
          {cart.length === 0 ? (
            <EmptyState compact icon="cart" title={isQuote ? "Devis vide" : "Panier vide"} description="Ajoutez des produits pour commencer." />
          ) : (
            cart.map((line) => (
              <div key={line.productId} className="animate-fade-in px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-slate-900">{line.name}</p>
                  <button
                    type="button"
                    onClick={() => removeLine(line.productId)}
                    aria-label={`Retirer ${line.name} du panier`}
                    title="Retirer du panier"
                    className="-mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 hover:bg-red-50 hover:text-red-600 focus-visible:ring-red-500/40"
                  >
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </div>
                <div className="tabular mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-xs text-slate-500">
                  {/* Prix unitaire : négociable pour ce client, le catalogue n'est pas modifié. */}
                  <input
                    type="number"
                    min={0}
                    step="any"
                    inputMode="decimal"
                    value={line.unitPrice === 0 ? "" : line.unitPrice}
                    placeholder="0"
                    onChange={(event) => updatePrice(line.productId, Number(event.target.value))}
                    aria-label={`Prix unitaire de ${line.name}`}
                    title="Prix unitaire : modifiable pour ce client"
                    className={`tabular h-8 w-20 rounded-lg border bg-surface px-2 text-right text-[13px] shadow-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30 ${
                      line.unitPrice !== line.catalogPrice ? "border-amber-300 text-amber-800" : "border-slate-200 text-slate-900"
                    }`}
                  />
                  <span aria-hidden>×</span>
                  <div className="flex items-center rounded-lg border border-slate-200 bg-surface shadow-xs">
                    <button
                      type="button"
                      onClick={() => updateQuantity(line.productId, line.quantity - 1)}
                      disabled={line.quantity <= 1}
                      aria-label="Diminuer la quantité"
                      className="flex h-8 w-8 items-center justify-center rounded-l-lg text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:text-slate-300 disabled:hover:bg-transparent"
                    >
                      <Icon name="minus" className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={isQuote ? undefined : line.maxQuantity}
                      value={line.quantity}
                      onChange={(event) => updateQuantity(line.productId, Number(event.target.value))}
                      aria-label={`Quantité de ${line.name}`}
                      className="tabular h-8 w-10 border-x border-slate-200 bg-transparent text-center text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-500/30"
                    />
                    <button
                      type="button"
                      onClick={() => updateQuantity(line.productId, line.quantity + 1)}
                      disabled={line.quantity >= line.maxQuantity}
                      aria-label="Augmenter la quantité"
                      className="flex h-8 w-8 items-center justify-center rounded-r-lg text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:text-slate-300 disabled:hover:bg-transparent"
                    >
                      <Icon name="plus" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="ml-auto whitespace-nowrap text-sm font-medium text-slate-900">
                    {formatMoney(line.unitPrice * line.quantity, currency)}
                  </span>
                </div>
                {line.unitPrice !== line.catalogPrice && (
                  <p className="mt-1.5 text-[11px] text-amber-700">
                    Prix négocié (catalogue {formatMoney(line.catalogPrice, currency)}) ·{" "}
                    <button
                      type="button"
                      onClick={() => updatePrice(line.productId, line.catalogPrice)}
                      className="font-medium underline underline-offset-2 hover:text-amber-900"
                    >
                      Rétablir
                    </button>
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        <div className="space-y-4 border-t border-slate-100 p-4">
          <div>
            <label htmlFor="saleCustomer" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Client{" "}
              {isCredit ? (
                <span className="font-normal text-amber-700">(obligatoire pour un crédit)</span>
              ) : (
                <span className="font-normal text-slate-400">(optionnel)</span>
              )}
            </label>
            <select
              id="saleCustomer"
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className={selectClass}
            >
              <option value="">{isQuote ? "Client non enregistré" : "Client de passage"}</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.nom}
                </option>
              ))}
            </select>
            {isQuote && !customerId && (
              <input
                value={freeCustomerName}
                onChange={(event) => setFreeCustomerName(event.target.value)}
                placeholder="Nom du client sur le devis (optionnel)"
                aria-label="Nom du client sur le devis"
                className={`${inputClass} mt-2 h-8 py-1 text-[13px]`}
              />
            )}
            <div className="mt-2 flex gap-2">
              <input
                value={newCustomerName}
                onChange={(event) => setNewCustomerName(event.target.value)}
                placeholder="Nouveau client…"
                aria-label="Nom du nouveau client"
                className={`${inputClass} h-8 flex-1 py-1 text-[13px]`}
              />
              <Button type="button" size="sm" variant="secondary" onClick={addCustomer}>
                <Icon name="plus" className="h-3.5 w-3.5" />
                Ajouter
              </Button>
            </div>
          </div>

          {!isQuote && (
            <fieldset>
              <legend className="mb-1.5 block text-[13px] font-medium text-slate-700">Paiement</legend>
              {/* Boutons plutôt qu'une liste : un seul geste pour choisir le mode de paiement. */}
              <div role="radiogroup" aria-label="Mode de paiement" className="grid grid-cols-3 gap-1.5">
                {PAYMENT_METHODS.map((method) => {
                  const selected = paymentMethod === method.value;
                  return (
                    <button
                      key={method.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPaymentMethod(method.value)}
                      className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg border px-1.5 py-2 text-center text-xs font-medium leading-tight transition-[color,background-color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                        selected
                          ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500"
                          : "border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <Icon
                        name={PAYMENT_ICONS[method.value] ?? "wallet"}
                        className={`h-4.5 w-4.5 ${selected ? "text-brand-600" : "text-slate-400"}`}
                      />
                      {method.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className={isQuote ? "grid grid-cols-2 gap-3" : ""}>
            {isQuote && (
              <div>
                <label htmlFor="quoteValidity" className="mb-1.5 block text-[13px] font-medium text-slate-700">
                  Valable jusqu&apos;au
                </label>
                <input
                  id="quoteValidity"
                  type="date"
                  value={validUntil}
                  onChange={(event) => setValidUntil(event.target.value)}
                  className={`${inputClass} h-9`}
                />
              </div>
            )}

            <div>
              <label htmlFor="saleDiscount" className="mb-1.5 block text-[13px] font-medium text-slate-700">
                Remise
              </label>
              <input
                id="saleDiscount"
                type="number"
                min={0}
                placeholder="0"
                defaultValue={discount || undefined}
                onChange={(event) => setDiscount(Math.max(0, Number(event.target.value)))}
                className={`${inputClass} h-9`}
              />
              {!isQuote && pricing?.maxDiscountPct != null && (
                <p className={`mt-1 text-xs ${overCap ? "font-medium text-red-600" : "text-slate-500"}`}>
                  {overCap
                    ? `Remise totale ${effectiveDiscountPct.toFixed(1)} % : au-delà de votre plafond de ${pricing.maxDiscountPct} %. Un gérant ou le propriétaire doit encaisser.`
                    : `Remise totale ${effectiveDiscountPct.toFixed(1)} % (plafond ${pricing.maxDiscountPct} %, prix négociés compris).`}
                </p>
              )}
            </div>
          </div>

          {isCredit && (
            <div>
              <label htmlFor="saleFirstPayment" className="mb-1.5 block text-[13px] font-medium text-slate-700">
                Premier versement <span className="font-normal text-slate-400">(acompte reçu maintenant)</span>
              </label>
              <input
                id="saleFirstPayment"
                type="number"
                min={0}
                max={total}
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={initialPayment}
                onChange={(event) => setInitialPayment(event.target.value)}
                className={`${inputClass} tabular h-9`}
              />
              <label htmlFor="saleInitialTender" className="mb-1.5 mt-3 block text-[13px] font-medium text-slate-700">Mode de l&apos;acompte reçu</label>
              <select id="saleInitialTender" value={initialTender} onChange={(event) => setInitialTender(event.target.value)} className={selectClass}>
                {PAYMENT_METHODS.filter((method) => method.value !== "CREDIT").map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}
              </select>
              <label htmlFor="saleDueDate" className="mb-1.5 mt-3 block text-[13px] font-medium text-slate-700">
                Échéance <span className="font-normal text-slate-400">(date promise par le client, optionnel)</span>
              </label>
              <input id="saleDueDate" type="date" min={new Date().toISOString().slice(0, 10)} value={dueDate} onChange={(event) => setDueDate(event.target.value)} className={`${inputClass} h-9`} />
            </div>
          )}

          {isQuote && (
            <div>
              <label htmlFor="quoteNote" className="mb-1.5 block text-[13px] font-medium text-slate-700">
                Note <span className="font-normal text-slate-400">(conditions, délai de livraison…)</span>
              </label>
              <input id="quoteNote" value={note} onChange={(event) => setNote(event.target.value)} className={`${inputClass} h-9`} />
            </div>
          )}

          <dl className="tabular space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm ring-1 ring-inset ring-slate-200/70">
            <div className="flex justify-between text-slate-500">
              <dt>Sous-total</dt>
              <dd>{formatMoney(subtotal, currency)}</dd>
            </div>
            <div className="flex justify-between text-slate-500">
              <dt>Remise</dt>
              <dd>-{formatMoney(discount, currency)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-slate-200/80 pt-2.5 text-slate-900">
              <dt className="text-sm font-semibold">Total</dt>
              <dd className="text-2xl font-semibold tracking-tight">{formatMoney(total, currency)}</dd>
            </div>
            {isCredit && (
              <>
                <div className="flex justify-between text-slate-500">
                  <dt>Payé maintenant</dt>
                  <dd>{formatMoney(Math.min(firstPayment, total), currency)}</dd>
                </div>
                <div className="flex justify-between font-medium text-amber-700">
                  <dt>Reste à payer (crédit)</dt>
                  <dd>{formatMoney(Math.max(0, total - firstPayment), currency)}</dd>
                </div>
              </>
            )}
          </dl>

          {creditError && cart.length > 0 && (
            <p className="flex items-start gap-1.5 text-xs font-medium text-amber-700" role="status">
              <Icon name="alert" className="mt-px h-3.5 w-3.5 shrink-0" />
              {creditError}
            </p>
          )}

          <Button
            className="w-full"
            size="xl"
            disabled={cart.length === 0 || Boolean(creditError) || overCap}
            loading={submitting}
            onClick={submit}
          >
            {!submitting && <Icon name={isQuote ? "file" : "check"} className="h-4.5 w-4.5" strokeWidth={2.2} />}
            {isQuote ? "Enregistrer le devis" : isCredit ? "Valider la vente à crédit" : "Encaisser la vente"}
          </Button>
          {!isQuote && !quote && (
            <Button type="button" variant="secondary" className="w-full" disabled={cart.length === 0 || submitting} loading={holding} onClick={() => void holdCurrentSale()}>
              <Icon name="pause" className="h-4 w-4" />
              Mettre en attente
            </Button>
          )}
        </div>
      </Card>

      {/* Mobile : total toujours visible pendant le choix des produits. */}
      {cart.length > 0 && !createdId && (
        <div className="fixed inset-x-0 bottom-0 z-30 animate-slide-up border-t border-slate-200 bg-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-popover backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-500">
                {articleCount} article{articleCount > 1 ? "s" : ""} · {isQuote ? "Total du devis" : "Total"}
              </p>
              <p className="tabular truncate text-lg font-semibold tracking-tight text-slate-900">{formatMoney(total, currency)}</p>
            </div>
            <Button
              type="button"
              size="lg"
              onClick={() => document.getElementById("sale-cart")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              {isQuote ? "Voir le devis" : "Voir le panier"}
              <Icon name="arrowDown" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {!isQuote && (
        <SaleDetailsModal
          saleId={createdId}
          currency={currency}
          canCancel={false}
          title="Vente enregistrée"
          extraActions={restartButton}
          onClose={() => router.push("/ventes")}
        />
      )}
      {isQuote && (
        <QuoteDetailsModal
          quoteId={createdId}
          currency={currency}
          title="Devis enregistré"
          extraActions={restartButton}
          onClose={() => router.push("/devis")}
        />
      )}
    </div>
  );
}
