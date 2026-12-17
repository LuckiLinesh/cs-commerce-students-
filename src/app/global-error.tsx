"use client";
import { useEffect } from "react";

/** Last-resort error boundary. Shows a calm, brand-consistent message and never a stack trace.
 *  Reports to Sentry only when a DSN is configured. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      void import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
    }
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', sans-serif", background: "#f5f5f7", color: "#1d1d1f", padding: 24 }}>
        <main style={{ maxWidth: 420, textAlign: "center" }}>
          <p style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "#6e6e73", margin: 0 }}>CS</p>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em", margin: "12px 0 8px" }}>Something went wrong</h1>
          <p style={{ fontSize: 15, lineHeight: 1.6, color: "#6e6e73", margin: 0 }}>
            This page hit an unexpected problem. Your account and saved work are safe.
          </p>
          <button onClick={reset} style={{ marginTop: 24, minHeight: 44, padding: "0 22px", borderRadius: 999, border: 0, background: "#0071e3", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
