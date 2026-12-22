"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, CalendarDays, NotebookPen, Bookmark, Bell, Settings, LogOut, Menu, X, GraduationCap, BookOpen } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useStore } from "@/lib/store";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/planner", label: "Study planner", icon: CalendarDays },
  { href: "/dashboard/notes", label: "My notes", icon: NotebookPen },
  { href: "/dashboard/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/settings", label: "Settings and profile", icon: Settings },
];
const iconCls = "flex w-5 shrink-0 items-center justify-center";

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout, profile } = useStore(); const router = useRouter(); const path = usePathname(); const [open, setOpen] = useState(false);
  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  if (!ready) return <div className="mx-auto max-w-5xl px-4 py-12 text-base text-[var(--muted)]">Loading your account.</div>;
  if (!user) return null;
  const cls = profile.classLevel || "11";
  const item = (n: typeof NAV[number]) => {
    const active = path === n.href;
    return (
      <Link key={n.href} href={n.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
        className={`relative flex min-h-11 items-center gap-2 rounded-lg px-3 text-base transition-colors duration-150 ${active ? "bg-[var(--fill)] font-medium text-[var(--fg)]" : "text-[var(--muted)] hover:bg-[var(--fill)] hover:text-[var(--fg)]"}`}>
        {active && <span aria-hidden className="absolute left-0 top-2 h-5 w-0.5 rounded-full bg-[var(--fg)]" />}
        <span className={iconCls}><n.icon size={16} strokeWidth={1.5} /></span>
        <span>{n.label}</span>
      </Link>
    );
  };
  const libItem = (href: string, label: string, Icon: typeof BookOpen, key: string) => (
    <Link key={key} href={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-base text-[var(--muted)] transition-colors duration-150 hover:bg-[var(--fill)] hover:text-[var(--fg)]">
      <span className={iconCls}><Icon size={16} strokeWidth={1.5} /></span><span>{label}</span>
    </Link>
  );
  const sidebar = (
    <div className="flex flex-col">
      <div className="px-2 pt-1"><Logo size={34} /></div>
      <nav className="mt-6 space-y-0.5" aria-label="Dashboard">{NAV.map(item)}</nav>
      <div className="mt-6 border-t border-[var(--line)] pt-4">
        <p className="mb-2 px-3 text-[15px] text-[var(--muted)]">Library</p>
        <div className="space-y-0.5">
          {libItem(`/classes/${cls}`, `Class ${cls} subjects`, GraduationCap, "mine")}
          {libItem("/classes/11", "Class 11", BookOpen, "11")}
          {libItem("/classes/12", "Class 12", BookOpen, "12")}
        </div>
      </div>
      <div className="mt-6 border-t border-[var(--line)] pt-4">
        <p className="truncate px-3 text-base font-medium text-[var(--fg)]">{user.name}</p>
        <p className="truncate px-3 text-[15px] text-[var(--muted)]">{user.email}</p>
        <button onClick={async () => { await logout(); window.location.assign("/"); }} className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-base text-[var(--muted)] transition-colors duration-150 hover:bg-[var(--fill)] hover:text-[var(--fg)]">
          <span className={iconCls}><LogOut size={16} strokeWidth={1.5} /></span><span>Log out</span>
        </button>
      </div>
    </div>
  );
  return (
    <div className="mx-auto flex max-w-6xl gap-6 px-4 pb-16 pt-8 sm:px-6">
      <aside className="card sticky top-24 hidden w-[270px] shrink-0 self-start p-4 lg:block">{sidebar}</aside>
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <span className="text-base font-medium text-[var(--fg)]">Dashboard</span>
          <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Dashboard menu" className="dash-btn-secondary min-h-11">{open ? <X size={16} strokeWidth={1.5} /> : <Menu size={16} strokeWidth={1.5} />}</button>
        </div>
        {open && <nav className="card mb-4 space-y-0.5 p-3 lg:hidden" aria-label="Dashboard mobile">{NAV.map(item)}</nav>}
        {children}
      </div>
    </div>
  );
}
