import { useState } from "react";
import { useRouter } from "@/lib/navigation";
import { TableContainer, Table, Thead, Th, Tr, Td } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { MenuItem, MenuSeparator, RowActions } from "@/components/ui/Dropdown";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { formatMoney } from "@/lib/format";
import { ProductFormModal, type ProductRow } from "./ProductFormModal";
import { StockAdjustModal } from "./StockAdjustModal";
import { ProductDetailsModal } from "./ProductDetailsModal";
import { apiFetch } from "@/lib/api";

export function ProductsTable({
  products,
  categories,
  canManage,
  currency,
}: {
  products: ProductRow[];
  categories: { id: number; nom: string }[];
  canManage: boolean;
  currency: string;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [viewing, setViewing] = useState<ProductRow | null>(null);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [adjusting, setAdjusting] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState<ProductRow | null>(null);

  async function handleDelete() {
    if (!deleting) return;
    const response = await apiFetch(`/api/products/${deleting.id}`, { method: "DELETE" });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      push(body?.message ?? "Suppression impossible", "error");
      return;
    }
    push(body?.data?.mode === "archived" ? "Produit archivé : son historique de ventes et de stock est conservé" : "Produit supprimé", "success");
    router.refresh();
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon="box"
        title="Aucun produit"
        description="Ajoutez votre premier produit pour commencer à vendre."
      />
    );
  }

  return (
    <>
      <TableContainer>
        <Table>
          <Thead>
            <tr>
              <Th>Produit</Th>
              <Th>Catégorie</Th>
              <Th className="text-right">Prix de vente</Th>
              <Th className="text-right">Stock</Th>
              <Th>Statut</Th>
              {canManage && (
                <Th className="w-14 text-right">
                  <span className="sr-only">Actions</span>
                </Th>
              )}
            </tr>
          </Thead>
          <tbody>
            {products.map((product) => (
              <Tr key={product.id} onClick={() => setViewing(product)}>
                <Td>
                  <p className="font-medium text-slate-900">{product.nom}</p>
                </Td>
                <Td>{categories.find((c) => c.id === product.categorieId)?.nom ?? "—"}</Td>
                <Td className="tabular text-right font-medium text-slate-900">{formatMoney(Number(product.prixVente), currency)}</Td>
                <Td className="text-right">
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={(event) => {
                      event.stopPropagation();
                      setAdjusting(product);
                    }}
                    className={canManage ? "tabular inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-slate-900 ring-1 ring-inset ring-slate-200 transition-colors hover:bg-brand-50 hover:text-brand-700 hover:ring-brand-200" : "tabular font-medium text-slate-700"}
                    title={canManage ? "Ajuster le stock" : undefined}
                  >
                    {product.quantiteStock ?? 0}
                  </button>
                </Td>
                <Td>
                  <Badge dot tone={product.actif ? "success" : "neutral"}>
                    {product.actif ? "Actif" : "Archivé"}
                  </Badge>
                </Td>
                {canManage && (
                  <Td className="py-2 text-right">
                    {/* Le menu d'actions n'ouvre pas le détail du produit (clic arrêté par le bouton). */}
                    <RowActions label={`Actions pour ${product.nom}`}>
                      <MenuItem icon="eye" onSelect={() => setViewing(product)}>
                        Voir le détail
                      </MenuItem>
                      <MenuItem icon="edit" onSelect={() => setEditing(product)}>
                        Modifier
                      </MenuItem>
                      <MenuItem icon="boxes" onSelect={() => setAdjusting(product)}>
                        Ajuster le stock
                      </MenuItem>
                      <MenuSeparator />
                      <MenuItem icon="trash" tone="danger" onSelect={() => setDeleting(product)}>
                        Retirer
                      </MenuItem>
                    </RowActions>
                  </Td>
                )}
              </Tr>
            ))}
          </tbody>
        </Table>
      </TableContainer>

      <ProductDetailsModal
        product={viewing}
        categoryName={categories.find((c) => c.id === viewing?.categorieId)?.nom ?? null}
        currency={currency}
        canManage={canManage}
        onClose={() => setViewing(null)}
        onEdit={() => {
          setEditing(viewing);
          setViewing(null);
        }}
        onAdjust={() => {
          setAdjusting(viewing);
          setViewing(null);
        }}
      />

      <ProductFormModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        onSaved={() => router.refresh()}
        product={editing}
        categories={categories}
      />

      {adjusting && (
        <StockAdjustModal
          open={Boolean(adjusting)}
          onClose={() => setAdjusting(null)}
          onSaved={() => router.refresh()}
          productId={adjusting.id}
          productName={adjusting.nom}
          currentQuantity={adjusting.quantiteStock ?? 0}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Retirer ce produit ?"
        description={`« ${deleting?.nom} » : s'il a déjà été vendu, acheté ou mouvementé, il sera archivé (retiré du catalogue, historique conservé). Sinon il sera supprimé définitivement.`}
        confirmLabel="Retirer"
        danger
      />
    </>
  );
}
