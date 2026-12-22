
"use client";
import { useEffect } from "react";

/** Last-resort error boundary. Shows a short plain message and never a stack trace.
 *  Reports to Sentry only when a DSN is configured. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      void import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
    }
  }, [error]);

  return (
    <html lang="en" style={{ colorScheme: "dark" }}>
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif", background: "#0e0e10", color: "#f5f5f7", padding: 24 }}>
        <main style={{ maxWidth: 440, textAlign: "center" }}>
          <h1 style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.2, margin: 0 }}>Something went wrong</h1>
          <p style={{ fontSize: 18, lineHeight: 1.6, color: "#a8a8ae", margin: "12px 0 0" }}>
            This page hit an unexpected problem. Your account and saved work are safe.
          </p>
          <button onClick={reset} style={{ marginTop: 24, minHeight: 48, padding: "0 24px", borderRadius: 12, border: 0, background: "#0066cc", color: "#ffffff", fontSize: 18, fontWeight: 600, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
