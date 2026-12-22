import type { ReactNode } from "react";
import { StoreProvider } from "@/lib/store";
import DashboardShell from "./DashboardShell";

/** The dashboard is the only signed-in area, so the store provider lives here. */
export default function DashLayout({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <DashboardShell>{children}</DashboardShell>
    </StoreProvider>
  );
}
