/**
 * CS monogram: one flat blue mark made of the C arc and the S fold.
 * No gradients. Works at favicon size and beside the wordmark.
 */
export function LogoMark({ size = 40, tone = "dark", className = "" }: { size?: number; tone?: "dark" | "light" | "mono"; className?: string }) {
  const stroke = tone === "mono" ? "currentColor" : "#0066cc";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" role="img" aria-label="CS logo" className={className}>
      <path d="M59 27 A30 30 0 1 0 59 73" stroke={stroke} strokeWidth="11" strokeLinecap="round" fill="none" />
      <path d="M86 31 H61 L49 50 L61 69 H86" stroke={stroke} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function Logo({ tone = "dark", size = 40, withTagline = true }: { tone?: "dark" | "light" | "mono"; size?: number; withTagline?: boolean }) {
  const ink = tone === "light" || tone === "mono" ? "currentColor" : "var(--fg)";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span aria-hidden="true"><LogoMark size={size} tone={tone} /></span>
      <span className="leading-none">
        <span className="block text-[22px] font-bold tracking-[0.08em]" style={{ color: ink }}>CS</span>
        {withTagline && <span className="mt-1 block text-[15px] font-medium leading-none text-[var(--muted)]">Commerce Students</span>}
      </span>
    </span>
  );
}
