import { useState } from "react";
import { useRouter } from "@/lib/navigation";
import { TableContainer, Table, Thead, Th, Tr, Td } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/EmptyState";
import { MenuItem, MenuSeparator, RowActions } from "@/components/ui/Dropdown";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { SupplierFormModal, type SupplierRow } from "./SupplierFormModal";
import { sendJson } from "@/lib/mutation";

type Row = SupplierRow & { _count: { achats: number } };


/**
 * Fournisseurs. Retirer un fournisseur ayant des achats (dettes comprises)
 * l'archive : il disparaît des listes et des nouveaux achats, son historique
 * reste intact. Seul un fournisseur sans aucun achat est supprimé.
 */
export function SuppliersTable({ suppliers, canDelete = false, showArchived = false }: { suppliers: Row[]; canDelete?: boolean; showArchived?: boolean }) {
  const router = useRouter();
  const { push } = useToast();
  const [editing, setEditing] = useState<Row | null>(null);
  const [removing, setRemoving] = useState<Row | null>(null);

  async function handleRemove() {
    if (!removing) return;
    const result = await sendJson<{ mode: "deleted" | "archived" }>(`/api/suppliers/${removing.id}`, {}, { method: "DELETE" });
    if (!result.ok) return push(result.message, "error");
    push(result.data.mode === "archived" ? "Fournisseur archivé : son historique est conservé" : "Fournisseur supprimé", "success");
    router.refresh();
  }

  async function handleRestore(supplier: Row) {
    const result = await sendJson(`/api/suppliers/${supplier.id}/restore`, {});
    if (!result.ok) return push(result.message, "error");
    push("Fournisseur restauré", "success");
    router.refresh();
  }

  if (suppliers.length === 0) {
    return showArchived ? (
      <EmptyState icon="truck" title="Aucun fournisseur archivé" description="Les fournisseurs archivés apparaissent ici." />
    ) : (
      <EmptyState icon="truck" title="Aucun fournisseur" description="Ajoutez vos fournisseurs pour suivre vos achats." />
    );
  }

  return (
    <>
      <TableContainer>
        <Table>
          <Thead>
            <tr>
              <Th>Nom</Th>
              <Th>Téléphone</Th>
              <Th>Email</Th>
              <Th className="text-right">Achats</Th>
              <Th className="w-14 text-right">
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </Thead>
          <tbody>
            {suppliers.map((supplier) => (
              <Tr key={supplier.id}>
                <Td className="font-medium text-slate-900">{supplier.nom}</Td>
                <Td className="tabular">{supplier.telephone ?? "—"}</Td>
                <Td>{supplier.email ?? "—"}</Td>
                <Td className="tabular text-right">{supplier._count.achats}</Td>
                <Td className="text-right">
                  <div className="flex justify-end gap-1">
                    {showArchived ? (
                      canDelete && (
                        <button type="button" onClick={() => void handleRestore(supplier)} className="rounded-md px-2 py-1 text-[13px] font-medium text-brand-700 hover:bg-brand-50">
                          Restaurer
                        </button>
                      )
                    ) : (
                      <RowActions label={`Actions pour ${supplier.nom}`}>
                        <MenuItem icon="edit" onSelect={() => setEditing(supplier)}>
                          Modifier
                        </MenuItem>
                        {canDelete && (
                          <>
                            <MenuSeparator />
                            <MenuItem icon="trash" tone="danger" onSelect={() => setRemoving(supplier)}>
                              {supplier._count.achats > 0 ? "Archiver" : "Supprimer"}
                            </MenuItem>
                          </>
                        )}
                      </RowActions>
                    )}
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </TableContainer>

      <SupplierFormModal open={Boolean(editing)} onClose={() => setEditing(null)} onSaved={() => router.refresh()} supplier={editing} />

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={handleRemove}
        title={removing && removing._count.achats > 0 ? "Archiver ce fournisseur ?" : "Supprimer ce fournisseur ?"}
        description={
          removing && removing._count.achats > 0
            ? `« ${removing.nom} » a ${removing._count.achats} achat(s) : il sera archivé (masqué), ses achats et dettes restent rattachés à son nom.`
            : `« ${removing?.nom} » n'a aucun achat et sera définitivement supprimé.`
        }
        confirmLabel={removing && removing._count.achats > 0 ? "Archiver" : "Supprimer"}
        danger
      />
    </>
  );
}
