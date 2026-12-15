import { useId } from "react";
/**
 * CS monogram — one continuous ligature:
 *  • C = open arc (commerce, growth opening outward)
 *  • S = folded/angular ribbon whose left vertex sits inside the C opening.
 * Shared stroke width + round joints = recognizable at 16px favicon and 200px hero.
 * Concept: commerce + finance-chart fold, NOT ice/snowflake.
 */
export function LogoMark({ size = 40, tone = "dark", className = "" }: { size?: number; tone?: "dark" | "light" | "mono"; className?: string }) {
  const raw = useId().replace(/[:]/g, "");
  const gid = `cs-${raw}`;
  const stroke = tone === "mono" ? "currentColor" : `url(#${gid})`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" role="img" aria-label="CS logo" className={className}>
      <defs>
        <linearGradient id={gid} x1="8" y1="12" x2="92" y2="88" gradientUnits="userSpaceOnUse">
          {tone === "light" ? (<><stop offset="0%" stopColor="#071426" /><stop offset="55%" stopColor="#0E7FB8" /><stop offset="100%" stopColor="#39C6F4" /></>)
            : (<><stop offset="0%" stopColor="#39C6F4" /><stop offset="55%" stopColor="#A5E8FF" /><stop offset="100%" stopColor="#F5FBFF" /></>)}
        </linearGradient>
      </defs>
      <path d="M59 27 A30 30 0 1 0 59 73" stroke={stroke} strokeWidth="11" strokeLinecap="round" fill="none" />
      <path d="M86 31 H61 L49 50 L61 69 H86" stroke={stroke} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
export function Logo({ tone = "dark", size = 42, withTagline = true }: { tone?: "dark" | "light" | "mono"; size?: number; withTagline?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <LogoMark size={size} tone={tone} />
      <span className="leading-none">
        <span className={`block text-[22px] font-extrabold tracking-[0.18em] ${tone === "light" ? "text-[#071426]" : "text-white"}`}>CS</span>
        {withTagline && <span className={`mt-1 block text-[9px] font-semibold tracking-[0.32em] ${tone === "light" ? "text-slate-400" : "text-cyan-200/80"}`}>COMMERCE STUDENTS</span>}
      </span>
    </span>
  );
}
export function AppIcon({ size = 120 }: { size?: number }) {
  const raw = useId().replace(/[:]/g, ""); const gid = `csi-${raw}`;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="CS app icon">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#071426" /><stop offset="60%" stopColor="#0B2A4A" /><stop offset="100%" stopColor="#0E5A86" />
        </linearGradient>
        <linearGradient id={`${gid}-m`} x1="20" y1="24" x2="100" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#39C6F4" /><stop offset="55%" stopColor="#A5E8FF" /><stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="28" fill={`url(#${gid})`} />
      <rect x="1" y="1" width="118" height="118" rx="27" fill="none" stroke="#39C6F4" strokeOpacity="0.35" />
      <g transform="translate(14,14) scale(0.92)">
        <path d="M59 27 A30 30 0 1 0 59 73" stroke={`url(#${gid}-m)`} strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M86 31 H61 L49 50 L61 69 H86" stroke={`url(#${gid}-m)`} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </svg>
  );
}
