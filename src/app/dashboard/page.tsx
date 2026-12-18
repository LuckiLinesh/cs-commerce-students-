"use client";
import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, Bookmark } from "lucide-react";
import { useStore } from "@/lib/store";
import { SUBJECTS } from "@/lib/subjects";
import { SubjectCard, EmptyState } from "@/components/ui";
const H2 = "flex items-center gap-2 text-base font-medium text-[var(--fg)]";
const IC = "text-[var(--muted)]";
const LINK = "inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-colors duration-150 hover:decoration-[var(--fg)]";
export default function DashboardHome() {
  const { profile, bookmarks, plan, notifications } = useStore();
  const enrolled = SUBJECTS.filter(s => profile.subjects.includes(s.slug));
  const needsSetup = !profile.classLevel;
  const upcoming = [...plan].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const hasActivity = plan.length > 0 || bookmarks.length > 0 || notifications.length > 0;
  return (
    <div className="space-y-8">
      {/* Header — page name and real counts only */}
      <header className="dash-panel px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[length:var(--type-title)] text-[var(--fg)]">{needsSetup ? "Dashboard" : `Class ${profile.classLevel}`}</h1>
            {needsSetup ? (
              <p className="mt-2 text-sm text-[var(--muted)]">Choose your class, session and subjects to set up this dashboard</p>
            ) : (
              <>
                <p className="mt-1.5 text-sm text-[var(--fg)]">{enrolled.length} {enrolled.length === 1 ? "subject" : "subjects"} selected</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{profile.session} · {profile.goal || "Learning"}</p>
              </>
            )}
          </div>
          {needsSetup && <Link href="/onboarding" className="dash-btn-primary">Set up profile <ArrowRight size={16} strokeWidth={1.5} /></Link>}
        </div>
      </header>

      {/* Subjects — ledger panel */}
      <section aria-label="My subjects">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className={H2}>My subjects</h2>
          {profile.classLevel && (
            <Link href={`/classes/${profile.classLevel}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] transition-opacity duration-150 hover:opacity-70">
              All subjects <ArrowRight size={16} strokeWidth={1.5} className={IC} />
            </Link>
          )}
        </div>
        {enrolled.length === 0 ? (
          <EmptyState title="No subjects selected yet" body="Choose your subjects in onboarding or Settings and they will appear here, each with its own page, chapters and progress area" cta={needsSetup ? "Set up my profile" : "Choose subjects"} href={needsSetup ? "/onboarding" : "/dashboard/settings"} />
        ) : (
          <div className="dash-panel divide-y divide-[var(--line)] overflow-hidden">
            {enrolled.map((s, i) => <SubjectCard key={s.slug} s={s} cls={profile.classLevel || undefined} index={i} variant="ledger" />)}
          </div>
        )}
      </section>

      {/* Everything else appears only once there is real data. */}
      {hasActivity ? (
        <div className="grid gap-6 md:grid-cols-2">
          {upcoming.length > 0 && (
            <section className="dash-panel p-6" aria-label="Planner and revision">
              <h2 className={H2}><CalendarDays size={16} strokeWidth={1.5} className={IC} /> Planner</h2>
              <ul className="mt-3 space-y-2">
                {upcoming.map(p => (
                  <li key={p.id} className="dash-raised flex items-baseline justify-between gap-3 rounded-lg px-3.5 py-2.5">
                    <span className="min-w-0 truncate text-sm text-[var(--fg)]">{p.title}</span>
                    <span className="shrink-0 text-xs text-[var(--muted)] tabular-nums">{p.date}</span>
                  </li>
                ))}
              </ul>
              <Link href="/dashboard/planner" className={`${LINK} mt-4`}>Open planner <ArrowRight size={16} strokeWidth={1.5} className={IC} /></Link>
            </section>
          )}

          {bookmarks.length > 0 && (
            <section className="dash-panel p-6" aria-label="Bookmarks">
              <h2 className={H2}><Bookmark size={16} strokeWidth={1.5} className={IC} /> Bookmarks</h2>
              <p className="mt-3 text-sm text-[var(--muted)]"><span className="text-[var(--fg)] tabular-nums">{bookmarks.length}</span> saved {bookmarks.length === 1 ? "item" : "items"}.</p>
              <Link href="/dashboard/bookmarks" className={`${LINK} mt-4`}>View bookmarks</Link>
            </section>
          )}

          {notifications.length > 0 && (
            <section className="dash-panel p-6 md:col-span-2" aria-label="Notifications">
              <h2 className={H2}><Bell size={16} strokeWidth={1.5} className={IC} /> Notifications</h2>
              <ul className="mt-3 space-y-2">
                {notifications.slice(0, 4).map(n => (
                  <li key={n.id} className="dash-raised rounded-lg px-3.5 py-2.5">
                    <p className="text-sm text-[var(--fg)]">{n.title}</p>
                    {n.body && <p className="mt-0.5 text-sm text-[var(--muted)]">{n.body}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <p className="px-1 text-sm leading-relaxed text-[var(--muted)]">Your planner, bookmarks and progress will appear here as you use CS.</p>
      )}
    </div>
  );
}
