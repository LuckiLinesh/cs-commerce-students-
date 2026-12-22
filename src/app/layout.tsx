import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommandPaletteLoader from "@/components/CommandPaletteLoader";
import { buildCsp } from "@/lib/csp";

export const metadata: Metadata = {
  title: "CS | Notes for Class 11 and 12 commerce",
  description:
    "Chapter notes, revision sheets, MCQs, short and long answers and practice tests for Class 11 and 12 commerce students.",
  icons: { icon: "/brand/cs-app-icon.svg", apple: "/brand/cs-app-icon.svg" },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0e0e10",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta httpEquiv="Content-Security-Policy" content={buildCsp("meta")} />
      </head>
      <body className="min-h-screen antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-base focus:font-semibold focus:text-[var(--fg)] focus:underline"
        >
          Skip to content
        </a>
        <Navbar />
        <CommandPaletteLoader />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}