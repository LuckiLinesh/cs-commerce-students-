"use client";
import { StoreProvider } from "@/lib/store";

/** The auth pages and onboarding are the only public routes that read account state,
 *  so the store provider is scoped here instead of the root layout. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}
