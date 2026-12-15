import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";
// Fonts: system stacks named Inter/Sora-first (see globals.css @theme) — no external fetch, instant load.
export const metadata: Metadata = {
  title: "CS — Commerce Students | Class 11 & 12 CBSE Learning Platform",
  description: "CS is a premium CBSE learning platform for Class 11 and 12 commerce students: Accountancy, Business Studies, Economics, English, Maths and more.",
  icons: { icon: "/brand/cs-app-icon.svg", apple: "/brand/cs-app-icon.svg" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <StoreProvider>
          <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#0B2A4A_0%,#071426_45%,#040B16_100%)]" />
            <div className="absolute -top-40 left-1/4 h-[480px] w-[480px] rounded-full bg-cyan-500/15 blur-[120px]" />
            <div className="absolute right-[-120px] top-1/3 h-[420px] w-[420px] rounded-full bg-sky-600/15 blur-[120px]" />
            <div className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(rgba(165,232,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(165,232,255,.05)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
          </div>
          <Navbar />
          <CommandPalette />
          <main>{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
