import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { buildCsp } from "@/lib/csp";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommandPalette from "@/components/CommandPalette";

export const metadata: Metadata = {
  title: "CS — Commerce Students | Class 11 & 12 CBSE Learning Platform",
  description: "CS is a calm, premium CBSE learning workspace for Class 11 and 12 commerce students: Accountancy, Business Studies, Economics, English Core, Mathematics, Applied Mathematics, Information Technology, Informatics Practices and Entrepreneurship.",
  icons: { icon: "/brand/cs-app-icon.svg", apple: "/brand/cs-app-icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

// Applies the saved appearance before first paint so there is no light/dark flash.
const THEME_BOOT = `(function(){try{var t=localStorage.getItem('cs-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading request headers makes every route dynamic so Next.js can attach the
  // per-request CSP nonce from middleware to its scripts. The <meta> policy keeps
  // the strict CSP enforced even when a hosting proxy rewrites response headers.
  const h = await headers();
  const nonce = h.get("x-nonce") ?? "";
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {nonce ? <meta httpEquiv="Content-Security-Policy" content={buildCsp(nonce, "meta")} /> : null}
        <script nonce={nonce || undefined} dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body className="min-h-screen antialiased">
        <StoreProvider>
          <div aria-hidden className="app-bg" />
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg">Skip to content</a>
          <Navbar />
          <CommandPalette />
          <main id="main">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
