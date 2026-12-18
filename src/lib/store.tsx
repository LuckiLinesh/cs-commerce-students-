"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from "react";
import type { User, Profile, Bookmark, Note, PlanItem, AppNotification, Role } from "./types";
import { supabase, isSupabaseConfigured } from "./supabase";
import { applyTheme, normaliseTheme, THEME_KEY } from "./theme";
type SignUpResult = { error: string | null; needsVerification: boolean };
interface Ctx {
  configured: boolean; user: User | null; profile: Profile; bookmarks: Bookmark[]; notes: Note[]; plan: PlanItem[]; notifications: AppNotification[];
  signIn: (email: string, password: string, captchaToken?: string) => Promise<string | null>;
  signUp: (name: string, email: string, password: string, captchaToken?: string) => Promise<SignUpResult>;
  signInWithGoogle: () => Promise<string | null>;
  sendReset: (email: string, captchaToken?: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  setProfile: (p: Profile) => void; toggleBookmark: (b: Omit<Bookmark, "id" | "createdAt">) => void;
  addNote: (title: string, body: string) => void; deleteNote: (id: string) => void;
  addPlan: (title: string, date: string, kind: PlanItem["kind"]) => void; deletePlan: (id: string) => void;
  ready: boolean;
}
const C = createContext<Ctx | null>(null);
const NOT_CONFIGURED = "Accounts are temporarily unavailable. Please try again shortly.";
const EMPTY_PROFILE: Profile = { classLevel: "", session: "2026–27", subjects: [], goal: "", subjectsByClass: { "11": [], "12": [] }, compact: false, theme: "system" };
function mapErr(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email or password is incorrect";
  if (m.includes("already registered") || m.includes("already exists")) return "An account with this email already exists. Try logging in";
  if (m.includes("email not confirmed")) return "Please verify your email first — check your inbox for the confirmation link";
  if (m.includes("password should be") || m.includes("weak password")) return "Password is too weak — use at least 8 characters";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Wait a minute and try again";
  if (m.includes("fetch") || m.includes("network")) return "Could not reach the server. Check your connection and try again";
  return msg;
}
export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfileS] = useState<Profile>(EMPTY_PROFILE);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const subjectIds = useRef<Map<string, string>>(new Map());
  const uid = user?.id;

  const loadUserData = useCallback(async (u: { id: string; email: string; name: string }) => {
    if (!supabase) return;
    const { data: prof } = await supabase.from("profiles").select("*").eq("id", u.id).single();
    let role: Role = "student";
    let slugs: string[] = [];
    if (prof) {
      role = (prof.role as Role) || "student";
      slugs = (prof.subject_slugs as string[]) || [];
      const profCls = prof.class_level ? String(prof.class_level) as Profile["classLevel"] : "";
      const byClass: Partial<Record<"11" | "12", string[]>> = {
        "11": ((prof.subject_slugs_11 as string[]) || []),
        "12": ((prof.subject_slugs_12 as string[]) || []),
      };
      if (profCls && slugs.length) byClass[profCls] = slugs;
      setProfileS({
        classLevel: profCls,
        session: prof.academic_session || "2026–27",
        subjects: slugs,
        goal: prof.goal || "",
        subjectsByClass: byClass,
        compact: Boolean(prof.compact_cards),
        theme: normaliseTheme(prof.theme),
      });
    } else {
      await supabase.from("profiles").insert({ id: u.id, full_name: u.name, role: "student", subject_slugs: [] });
    }
    if (slugs.length === 0) {
      const { data: enrol } = await supabase.from("student_subjects").select("subject_id, subjects(slug)").eq("user_id", u.id);
      const fromEnrol = ((enrol || []) as unknown as { subjects: { slug: string } | null }[]).map(r => r.subjects?.slug).filter(Boolean) as string[];
      if (fromEnrol.length) { slugs = fromEnrol; setProfileS(p => ({ ...p, subjects: fromEnrol })); }
    }
    const mode = normaliseTheme(prof?.theme);

    applyTheme(mode);

    try { window.localStorage.setItem(THEME_KEY, mode); } catch { /* ignore */ }

    setUser({ id: u.id, name: u.name || prof?.full_name || u.email.split("@")[0], email: u.email, role });
    const [bm, nt, pl, nf] = await Promise.all([
      supabase.from("bookmarks").select("*").eq("user_id", u.id).order("created_at", { ascending: false }),
      supabase.from("personal_notes").select("*").eq("user_id", u.id).order("created_at", { ascending: false }),
      supabase.from("study_plans").select("*").eq("user_id", u.id).order("planned_on", { ascending: true }),
      supabase.from("notifications").select("*").or(`user_id.eq.${u.id},user_id.is.null`).order("created_at", { ascending: false }).limit(20),
    ]);
    setBookmarks((bm.data || []).map((r: Record<string, unknown>) => ({ id: String(r.id), title: String(r.title || ""), href: String(r.href || ""), kind: String(r.kind || ""), createdAt: String(r.created_at || "") })));
    setNotes((nt.data || []).map((r: Record<string, unknown>) => ({ id: String(r.id), title: String(r.title || ""), body: String(r.body || ""), createdAt: String(r.created_at || "") })));
    setPlan((pl.data || []).map((r: Record<string, unknown>) => ({ id: String(r.id), title: String(r.title || ""), date: String(r.planned_on || "").slice(0, 10), kind: (r.kind as PlanItem["kind"]) || "study" })));
    setNotifications((nf.data || []).map((r: Record<string, unknown>) => ({ id: String(r.id), title: String(r.title || ""), body: String(r.body || ""), createdAt: String(r.created_at || "") })));
  }, []);

  useEffect(() => {
    if (!supabase) { setReady(true); return; }
    supabase.from("subjects").select("id,slug").then(({ data }) => { subjectIds.current = new Map((data || []).map((s: { slug: string; id: string }) => [s.slug, s.id])); });
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (u) await loadUserData({ id: u.id, email: u.email || "", name: (u.user_metadata?.full_name as string) || "" });
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, session) => {
      const u = session?.user;
      if (u) await loadUserData({ id: u.id, email: u.email || "", name: (u.user_metadata?.full_name as string) || "" });
      else { setUser(null); setBookmarks([]); setNotes([]); setPlan([]); setNotifications([]); setProfileS(EMPTY_PROFILE); }
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadUserData]);

  // Credentials are only ever posted to our own server routes. The server talks to Supabase and
  // writes the session cookies itself, so no access or refresh token is ever stored by page scripts.
  const post = async (path: string, payload: Record<string, unknown>): Promise<{ ok: boolean; data: Record<string, unknown> }> => {
    try {
      const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      return { ok: res.ok, data };
    } catch {
      return { ok: false, data: { error: "Could not reach the server. Check your connection and try again" } };
    }
  };
  const signIn = async (email: string, password: string, captchaToken?: string): Promise<string | null> => {
    const { ok, data } = await post("/api/auth/login", { email: email.trim(), password, captchaToken });
    return ok ? null : mapErr(String(data.error || "Could not sign you in"));
  };
  const signUp = async (name: string, email: string, password: string, captchaToken?: string): Promise<SignUpResult> => {
    const { ok, data } = await post("/api/auth/signup", { name: name.trim(), email: email.trim(), password, captchaToken });
    if (!ok) return { error: mapErr(String(data.error || "Could not create your account")), needsVerification: false };
    return { error: null, needsVerification: Boolean(data.needsVerification) };
  };
  const signInWithGoogle = async (): Promise<string | null> => {
    if (!supabase) return NOT_CONFIGURED;
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard` } });
    if (error) {
      console.error("Google sign-in could not start:", error.message);
      return "Google sign-in failed. Please try email instead.";
    }
    return null;
  };
  const sendReset = async (email: string, captchaToken?: string): Promise<string | null> => {
    const { ok, data } = await post("/api/auth/reset", { email: email.trim(), captchaToken });
    return ok ? null : mapErr(String(data.error || "Could not send the reset email"));
  };
  const updatePassword = async (password: string): Promise<string | null> => {
    const { ok, data } = await post("/api/auth/password", { password });
    return ok ? null : mapErr(String(data.error || "Could not update your password"));
  };
  const logout = async () => {
    // Server-side sign-out revokes the refresh token and clears the cookies before the UI updates.
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch { /* offline: still clear local state */ }
    if (supabase) { try { await supabase.auth.signOut({ scope: "local" }); } catch { /* cookie already cleared */ } }
    setUser(null); setBookmarks([]); setNotes([]); setPlan([]); setNotifications([]); setProfileS(EMPTY_PROFILE);
  };

  const setProfile = (p: Profile) => {
    // Keep picks for the active class in sync, and never wipe the other class's picks.
    const prevByClass = p.subjectsByClass || profile.subjectsByClass || { "11": [], "12": [] };
    const activeCls: "11" | "12" = p.classLevel || "11";
    const byClass = { ...prevByClass, [activeCls]: p.subjects };
    const merged: Profile = { ...profile, ...p, subjectsByClass: byClass, compact: p.compact ?? profile.compact ?? false, theme: p.theme ?? profile.theme ?? "system" };
    setProfileS(merged);
    if (!supabase || !uid) return;
    void (async () => {
      await supabase.from("profiles").update({
        class_level: merged.classLevel ? parseInt(merged.classLevel, 10) : null,
        academic_session: merged.session,
        goal: merged.goal,
        subject_slugs: merged.subjects,
        subject_slugs_11: byClass["11"] || [],
        subject_slugs_12: byClass["12"] || [],
        compact_cards: Boolean(merged.compact),
        theme: merged.theme || "system",
      }).eq("id", uid);
      if (subjectIds.current.size === 0) {
        const { data } = await supabase.from("subjects").select("id,slug");
        subjectIds.current = new Map((data || []).map((s: { slug: string; id: string }) => [s.slug, s.id]));
      }
      const ids = p.subjects.map(s => subjectIds.current.get(s)).filter(Boolean) as string[];
      await supabase.from("student_subjects").delete().eq("user_id", uid);
      if (ids.length) await supabase.from("student_subjects").insert(ids.map(id => ({ user_id: uid, subject_id: id })));
    })();
  };
  const toggleBookmark = (b: Omit<Bookmark, "id" | "createdAt">) => {
    const existing = bookmarks.find(x => x.href === b.href);
    if (existing) {
      setBookmarks(prev => prev.filter(x => x.id !== existing.id));
      // NOTE: supabase builders only execute when awaited/then'd — always await deletes.
      if (supabase && uid) void (async () => { const { error } = await supabase.from("bookmarks").delete().eq("id", existing.id); if (error) { console.error("Bookmark delete failed", error.message); setBookmarks(prev => [existing, ...prev]); } })();
    } else if (supabase && uid) {
      void supabase.from("bookmarks").insert({ user_id: uid, title: b.title, href: b.href, kind: b.kind }).select("*").single()
        .then(({ data }) => { if (data) setBookmarks(prev => [{ id: String(data.id), title: b.title, href: b.href, kind: b.kind, createdAt: String(data.created_at || "") }, ...prev]); });
    }
  };
  const addNote = (title: string, body: string) => {
    if (!supabase || !uid) return;
    void supabase.from("personal_notes").insert({ user_id: uid, title, body }).select("*").single()
      .then(({ data }) => { if (data) setNotes(prev => [{ id: String(data.id), title, body, createdAt: String(data.created_at || "") }, ...prev]); });
  };
  const deleteNote = (id: string) => { const item = notes.find(x => x.id === id); setNotes(prev => prev.filter(x => x.id !== id)); if (supabase) void (async () => { const { error } = await supabase.from("personal_notes").delete().eq("id", id); if (error) { console.error("Note delete failed", error.message); if (item) setNotes(prev => [item, ...prev]); } })(); };
  const addPlan = (title: string, date: string, kind: PlanItem["kind"]) => {
    if (!supabase || !uid) return;
    void supabase.from("study_plans").insert({ user_id: uid, title, planned_on: date, kind }).select("*").single()
      .then(({ data }) => { if (data) setPlan(prev => [...prev, { id: String(data.id), title, date, kind }]); });
  };
  const deletePlan = (id: string) => { const item = plan.find(x => x.id === id); setPlan(prev => prev.filter(x => x.id !== id)); if (supabase) void (async () => { const { error } = await supabase.from("study_plans").delete().eq("id", id); if (error) { console.error("Plan delete failed", error.message); if (item) setPlan(prev => [...prev, item]); } })(); };

  return (
    <C.Provider value={{ configured: isSupabaseConfigured, user, profile, bookmarks, notes, plan, notifications, signIn, signUp, signInWithGoogle, sendReset, updatePassword, logout, setProfile, toggleBookmark, addNote, deleteNote, addPlan, deletePlan, ready }}>
      {children}
    </C.Provider>
  );
}
export const useStore = () => { const c = useContext(C); if (!c) throw new Error("useStore outside provider"); return c; };
