import { Bell, CheckCheck, Flag, Inbox } from "lucide-react";
import { useState } from "react";
import { listNotifications, markAllRead, markRead } from "../api/notifications.js";
import PageHeader from "../components/PageHeader.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../components/ui/EmptyState.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { timeAgo } from "../lib/format.js";

const TYPE_ICON = { SUBMISSION_REVIEWED: Inbox, DEADLINE_REMINDER: Bell, APPLICATION_RECEIVED: Inbox, APPLICATION_UPDATED: Bell, SYSTEM: Flag };

export default function Notifications() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload, setData } = useFetch(() => listNotifications({ page, limit: 15 }), [page]);

  async function handleRead(item) {
    if (item.isRead) return;
    setData((current) => ({
      items: current.items.map((row) => (row.id === item.id ? { ...row, isRead: true } : row)),
      meta: { ...current.meta, unreadCount: Math.max(0, current.meta.unreadCount - 1) },
    }));
    markRead(item.id).catch(reload);
  }

  async function handleReadAll() {
    await markAllRead().catch(() => {});
    reload();
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Notifications"
        description={data ? (data.meta.unreadCount ? `${data.meta.unreadCount} unread` : "You are all caught up.") : undefined}
        actions={data?.meta.unreadCount > 0 && <Button variant="secondary" icon={CheckCheck} onClick={handleReadAll}>Mark all as read</Button>}
      />
      <ErrorNotice message={error} onRetry={reload} />
      {!data && loading && <Skeleton className="h-40" />}
      {data && data.items.length === 0 && <EmptyState icon={Bell} title="No notifications yet">When an admin reviews your submissions or reports, you will see it here.</EmptyState>}
      {data && data.items.length > 0 && (
        <ul className="card-shadow divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {data.items.map((item) => {
            const Icon = TYPE_ICON[item.type] ?? Bell;
            return (
              <li key={item.id}>
                <button onClick={() => handleRead(item)} className={`flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-slate-50 ${item.isRead ? "" : "bg-navy-50/50"}`}>
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${item.isRead ? "bg-slate-100 text-slate-400" : "bg-navy-100 text-navy-700"}`}><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm leading-snug ${item.isRead ? "text-slate-600" : "font-medium text-slate-900"}`}>{item.message}</span>
                    <span className="mt-1 block text-xs text-slate-400">{timeAgo(item.createdAt)}</span>
                  </span>
                  {!item.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-navy-600" aria-label="Unread" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination meta={data?.meta} onChange={setPage} />
    </div>
  );
}