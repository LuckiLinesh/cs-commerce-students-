"use client";
import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, Clock3, Bookmark } from "lucide-react";
import { useStore } from "@/lib/store";
import { SUBJECTS } from "@/lib/subjects";
import { SubjectCard, EmptyState } from "@/components/ui";
const H2 = "flex items-center gap-2 text-base font-medium text-[#eef0f5]";
const IC = "text-[#8b95a7]";
export default function DashboardHome() {
  const { profile, bookmarks, plan } = useStore();
  const enrolled = SUBJECTS.filter(s => profile.subjects.includes(s.slug));
  const needsSetup = !profile.classLevel;
  const upcoming = [...plan].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  return (
    <div className="space-y-8">
      {/* Header — page name and period, real counts only */}
      <header className="dash-panel px-6 py-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-[28px] font-medium leading-[1.15] text-[#eef0f5]">{needsSetup ? "Dashboard" : `Class ${profile.classLevel}`}</h1>
            <p className="mt-2 text-sm text-[#a3a9b8]">
              {needsSetup
                ? "Choose your class, session and subjects to set up this dashboard"
                : `${profile.session} · ${profile.goal || "Learning"} · ${enrolled.length} ${enrolled.length === 1 ? "subject" : "subjects"} selected`}
            </p>
          </div>
          <div className="flex items-center gap-6">
            {!needsSetup && (
              <div className="text-right">
                <p className="text-[28px] font-medium leading-none text-[#eef0f5] tabular-nums">{enrolled.length}</p>
                <p className="mt-1.5 text-xs text-[#8b95a7]">subjects</p>
              </div>
            )}
            {needsSetup && <Link href="/onboarding" className="dash-btn-primary">Set up profile <ArrowRight size={16} strokeWidth={1.5} /></Link>}
          </div>
        </div>
      </header>

      {/* Subjects — ledger panel */}
      <section aria-label="My subjects">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-base font-medium text-[#eef0f5]">My subjects</h2>
          {profile.classLevel && (
            <Link href={`/classes/${profile.classLevel}`} className="inline-flex items-center gap-1.5 text-sm text-[#a3a9b8] transition-colors duration-150 hover:text-[#eef0f5]">
              All subjects <ArrowRight size={16} strokeWidth={1.5} className="text-[#8b95a7]" />
            </Link>
          )}
        </div>
        {enrolled.length === 0 ? (
          <EmptyState title="No subjects selected yet" body="Choose your subjects in onboarding or Settings and they will appear here, each with its own page, chapters and progress area" cta={needsSetup ? "Set up my profile" : "Choose subjects"} href={needsSetup ? "/onboarding" : "/dashboard/settings"} />
        ) : (
          <div className="dash-panel divide-y divide-white/[0.06] overflow-hidden">
            {enrolled.map((s, i) => <SubjectCard key={s.slug} s={s} cls={profile.classLevel || undefined} index={i} variant="ledger" />)}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="dash-panel p-6 lg:col-span-2" aria-label="Study progress">
          <h2 className={H2}><Clock3 size={16} strokeWidth={1.5} className={IC} /> Study progress</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#a3a9b8]">No activity yet. As you open chapters and complete sections, your progress will appear here. Nothing is estimated in its place</p>
          <div className="mt-5 grid gap-5 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium text-[#eef0f5]">Recently visited</h3>
              <p className="mt-1.5 text-sm text-[#8b95a7]">Chapters you open will appear here</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-[#eef0f5]">Recent activity</h3>
              <p className="mt-1.5 text-sm text-[#8b95a7]">Your latest study actions will appear here</p>
            </div>
          </div>
          <div className="mt-5 border-t border-white/[0.08] pt-5">
            <h3 className="text-sm font-medium text-[#eef0f5]">Achievements</h3>
            <p className="mt-1.5 text-sm text-[#8b95a7]">Achievements are earned by studying chapters. None to show yet</p>
          </div>
        </section>

        <section className="dash-panel p-6" aria-label="Planner and revision">
          <h2 className={H2}><CalendarDays size={16} strokeWidth={1.5} className={IC} /> Planner</h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-[#a3a9b8]">Nothing planned yet. <Link href="/dashboard/planner" className="font-medium text-[#eef0f5] underline decoration-white/25 underline-offset-4 transition-colors duration-150 hover:decoration-white/60">Add a study session</Link></p>
          ) : (
            <>
              <ul className="mt-3 space-y-2">
                {upcoming.map(p => (
                  <li key={p.id} className="dash-raised flex items-baseline justify-between gap-3 rounded-lg px-3.5 py-2.5">
                    <span className="min-w-0 truncate text-sm text-[#eef0f5]">{p.title}</span>
                    <span className="shrink-0 text-xs text-[#8b95a7] tabular-nums">{p.date}</span>
                  </li>
                ))}
              </ul>
              <Link href="/dashboard/planner" className="mt-4 inline-flex items-center gap-1.5 text-sm text-[#a3a9b8] transition-colors duration-150 hover:text-[#eef0f5]">Open planner <ArrowRight size={16} strokeWidth={1.5} className={IC} /></Link>
            </>
          )}
        </section>

        <section className="dash-panel p-6" aria-label="Bookmarks">
          <h2 className={H2}><Bookmark size={16} strokeWidth={1.5} className={IC} /> Bookmarks</h2>
          {bookmarks.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-[#a3a9b8]">Tap the bookmark icon on any subject to save it here. <Link href="/dashboard/bookmarks" className="font-medium text-[#eef0f5] underline decoration-white/25 underline-offset-4 transition-colors duration-150 hover:decoration-white/60">Open bookmarks</Link></p>
          ) : (
            <p className="mt-3 text-sm text-[#a3a9b8]"><span className="text-[#eef0f5] tabular-nums">{bookmarks.length}</span> saved {bookmarks.length === 1 ? "item" : "items"}. <Link href="/dashboard/bookmarks" className="font-medium text-[#eef0f5] underline decoration-white/25 underline-offset-4 transition-colors duration-150 hover:decoration-white/60">View bookmarks</Link></p>
          )}
        </section>

        <section className="dash-panel p-6 lg:col-span-2" aria-label="Notifications and coming tools">
          <h2 className={H2}><Bell size={16} strokeWidth={1.5} className={IC} /> Notifications</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#a3a9b8]">No notifications yet. New chapter content and revision reminders will appear here</p>
          <div className="mt-5 grid gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-3">
            {[{ t: "Practice Lab", d: "Accountancy formats and numerical practice" }, { t: "PYQ Explorer", d: "Previous-year questions by chapter" }, { t: "AI assistant", d: "Planned for a later release" }].map(f => (
              <div key={f.t}>
                <p className="text-sm font-medium text-[#eef0f5]">{f.t}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#8b95a7]">{f.d}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
