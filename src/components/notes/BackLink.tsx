import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** The way back to the page this one sits under. The label always names the real target. */
export default function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--fg)] transition-opacity duration-150 hover:opacity-70">
      <ArrowLeft size={15} aria-hidden className="text-[var(--muted)]" />
      {children}
    </Link>
  );
}
