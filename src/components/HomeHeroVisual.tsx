"use client";
import dynamic from "next/dynamic";
import { LogoMark } from "./Logo";

const CrystalScene = dynamic(() => import("./CrystalScene"), {
  ssr: false,
  loading: () => (
    <div data-hero-visual className="grid h-full place-items-center" aria-hidden="true">
      <LogoMark size={120} />
    </div>
  ),
});

/** Lazy, client-only wrapper so the home page itself stays a server component. */
export default function HomeHeroVisual({ className = "" }: { className?: string }) {
  return <CrystalScene className={className} />;
}
