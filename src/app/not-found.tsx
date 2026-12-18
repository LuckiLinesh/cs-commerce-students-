import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-start justify-center px-4 pt-28 sm:px-6">
      <p className="muted text-sm">404</p>
      <h1 className="mt-2 text-[34px] font-semibold leading-tight tracking-[-0.02em]">Page not found</h1>
      <p className="mt-3 text-[var(--muted)]">The page you were looking for does not exist or has moved.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="btn-primary">Go to home</Link>
        <Link href="/classes/11" className="btn-ghost">Browse Class 11</Link>
      </div>
    </section>
  );
}
