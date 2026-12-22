import Link from "next/link";

export type Crumb = { label: string; href?: string };

/**
 * Breadcrumb trail from Home to the current page. The last item is the current
 * page and renders as plain text with aria-current, never as a link; every
 * earlier item links to its page. Each crumb is a 44px-tall target.
 * On phones only the parent crumb (the item just before the current page) is
 * shown; from the sm breakpoint up the whole trail is shown.
 */
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  const last = items.length - 1;
  return (
    <nav aria-label="Breadcrumb" className="mb-2">
      <ol className="flex flex-wrap items-center gap-x-2 text-[16px] font-medium leading-none">
        {items.map((item, index) => {
          const current = index === last;
          const parent = index === last - 1;
          return (
            <li
              key={`${index}-${item.label}`}
              className={`${current ? "hidden sm:flex" : parent ? "flex" : "hidden sm:flex"} items-center gap-2`}
            >
              {index > 0 ? (
                <span aria-hidden="true" className="hidden text-[var(--muted)] sm:inline">
                  /
                </span>
              ) : null}
              {current || !item.href ? (
                <span aria-current={current ? "page" : undefined} className="inline-flex min-h-11 items-center text-[var(--fg)]">
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  data-crumb=""
                  className="inline-flex min-h-11 items-center text-[var(--muted)] underline-offset-4 hover:text-[var(--fg)] hover:underline"
                >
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
