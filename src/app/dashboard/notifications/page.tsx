"use client";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";

export default function Notifications() {
  const { notifications } = useStore();
  return (
    <div>
      <h1 className="font-semibold leading-tight text-[length:var(--type-title)] text-[var(--fg)]">Notifications</h1>
      <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">Content releases, revision reminders and announcements.</p>
      <div className="mt-6">
        {notifications.length === 0 ? (
          <EmptyState title="No notifications yet" body="When new chapters are published or a revision session approaches, it will appear here." />
        ) : (
          <ul className="dash-panel divide-y divide-[var(--line)] overflow-hidden">
            {notifications.map((n) => (
              <li key={n.id} className="px-5 py-4">
                <p className="text-base font-medium text-[var(--fg)]">{n.title}</p>
                {n.body && <p className="mt-1 text-base leading-[1.6] text-[var(--muted)]">{n.body}</p>}
                <p className="mt-1.5 text-[15px] text-[var(--muted)] tabular-nums">{new Date(n.createdAt).toLocaleString("en-IN")}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
