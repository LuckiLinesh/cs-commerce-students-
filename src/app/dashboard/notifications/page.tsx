"use client";
import { Bell } from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";
export default function Notifications() {
  const { notifications } = useStore();
  return (
    <div>
      <h1 className="flex items-center gap-3 text-[28px] font-medium leading-[1.15] text-[#eef0f5]"><Bell size={20} strokeWidth={1.5} className="text-[#8b95a7]" /> Notifications</h1>
      <p className="mt-2 text-sm text-[#a3a9b8]">Content releases, revision reminders and announcements</p>
      <div className="mt-6">
        {notifications.length === 0 ? (
          <EmptyState title="You are all caught up" body="No notifications yet. When new chapters are published or a revision session approaches, it will appear here" />
        ) : (
          <ul className="dash-panel divide-y divide-white/[0.06] overflow-hidden">
            {notifications.map(n => (
              <li key={n.id} className="px-5 py-4">
                <p className="text-sm font-medium text-[#eef0f5]">{n.title}</p>
                {n.body && <p className="mt-1 text-sm leading-relaxed text-[#a3a9b8]">{n.body}</p>}
                <p className="mt-1.5 text-xs text-[#8b95a7] tabular-nums">{new Date(n.createdAt).toLocaleString("en-IN")}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
