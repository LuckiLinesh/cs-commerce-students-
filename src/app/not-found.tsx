import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-start justify-center px-4 pt-28 sm:px-6">
      <p className="text-[15px] text-[var(--muted)]">404</p>
      <h1 className="mt-2 text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--fg)]">Page not found</h1>
      <p className="mt-3 text-base leading-[1.6] text-[var(--muted)]">
        The page you were looking for does not exist, or it is not part of the library.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="btn-primary">Go to home</Link>
        <Link href="/classes/11" className="btn-ghost">Class 11 notes</Link>
        <Link href="/classes/12" className="btn-ghost">Class 12 notes</Link>
        <Link href="/search" className="btn-ghost">Search notes</Link>
      </div>
    </section>
  );
}
