import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface Crumb {
  label: string;
  href?: string;
}

/** Breadcrumb trail. Every crumb except the last is a real link to a real page. */
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-[var(--muted)]">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className={`flex min-w-0 items-center gap-1.5 ${last ? "max-w-full" : "shrink-0"}`}>
              {i > 0 && <ChevronRight size={14} aria-hidden className="shrink-0 text-[var(--muted)]" />}
              {last || !item.href ? (
                <span aria-current={last ? "page" : undefined} className={`${last ? "font-medium text-[var(--fg)]" : ""} break-words`}>
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className="font-medium text-[var(--fg-2)] underline-offset-4 transition-colors hover:text-[var(--fg)] hover:underline">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
