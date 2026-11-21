import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import { sendJson } from "@/lib/mutation";
import { useRouter } from "@/lib/navigation";
import { Dropdown, MenuLabel } from "@/components/ui/Dropdown";
import { Icon } from "@/components/ui/Icon";
import { Spinner } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { HEADER_ICON_BUTTON } from "./HeaderMenus";

type NotificationItem = { id: number; type: string; titre: string; message: string; lien: string | null; luLe: string | null; creeLe: string };

/**
 * Notifications intégrées de l'utilisateur (rappels d'échéance, paiement
 * confirmé, changement de forfait). Chargées à l'ouverture du menu ; le
 * compteur initial vient du cadre de l'application.
 */
export function NotificationsMenu({ initialUnread }: { initialUnread: number }) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [unread, setUnread] = useState(initialUnread);
  const [trackedInitial, setTrackedInitial] = useState(initialUnread);
  const [error, setError] = useState(false);
  // Le cadre est relu après chaque action : le compteur suit la valeur du serveur.
  if (initialUnread !== trackedInitial) {
    setTrackedInitial(initialUnread);
    setUnread(initialUnread);
  }

  async function load() {
    setError(false);
    try {
      const response = await apiFetch("/api/notifications");
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as { data: { items: NotificationItem[]; unread: number } };
      setItems(body.data.items);
      setUnread(body.data.unread);
    } catch {
      setError(true);
      setItems([]);
    }
  }

  async function open(item: NotificationItem) {
    if (!item.luLe) {
      setItems((current) => current?.map((entry) => (entry.id === item.id ? { ...entry, luLe: new Date().toISOString() } : entry)) ?? null);
      setUnread((count) => Math.max(0, count - 1));
      void sendJson(`/api/notifications/${item.id}/read`, {});
    }
    if (item.lien) router.push(item.lien);
  }

  async function markAll() {
    const result = await sendJson("/api/notifications/read-all", {});
    if (!result.ok) return;
    setItems((current) => current?.map((entry) => ({ ...entry, luLe: entry.luLe ?? new Date().toISOString() })) ?? null);
    setUnread(0);
  }

  return (
    <Dropdown
      width="w-80"
      trigger={({ open: isOpen, onClick, ...props }) => (
        <Tooltip label={isOpen ? null : "Notifications"} side="bottom">
          <button
            type="button"
            {...props}
            onClick={(event) => {
              onClick(event);
              if (!isOpen) void load();
            }}
            aria-label={unread > 0 ? `Notifications (${unread} non lues)` : "Notifications"}
            className={`${HEADER_ICON_BUTTON} ${isOpen ? "bg-slate-100 text-slate-900" : ""}`}
          >
            <Icon name="bell" className="h-4.5 w-4.5" />
            {unread > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-surface">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
        </Tooltip>
      )}
    >
      <div className="flex items-center justify-between pr-1">
        <MenuLabel>Notifications</MenuLabel>
        {unread > 0 && (
          <button type="button" onClick={() => void markAll()} className="rounded px-1.5 py-0.5 text-xs font-medium text-brand-600 hover:bg-brand-50">
            Tout marquer comme lu
          </button>
        )}
      </div>
      {items === null ? (
        <p className="flex items-center gap-2 px-2.5 pb-3 pt-1 text-sm text-slate-500">
          <Spinner /> Chargement…
        </p>
      ) : error ? (
        <p className="px-2.5 pb-3 pt-1 text-sm text-red-600">Notifications indisponibles pour le moment.</p>
      ) : items.length === 0 ? (
        <p className="flex items-center gap-2 px-2.5 pb-3 pt-1 text-sm text-slate-500">
          <Icon name="checkCircle" className="h-4 w-4 text-emerald-500" />
          Aucune notification.
        </p>
      ) : (
        <div className="max-h-96 overflow-y-auto">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => void open(item)}
              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100/80 focus-visible:bg-slate-100/80 focus-visible:outline-none"
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.luLe ? "bg-transparent" : "bg-brand-500"}`} aria-hidden />
              <span className="min-w-0">
                <span className={`block text-sm ${item.luLe ? "text-slate-700" : "font-semibold text-slate-900"}`}>{item.titre}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-slate-500">{item.message}</span>
                <span className="mt-1 block text-xs text-slate-400">{formatRelative(item.creeLe)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  );
}
