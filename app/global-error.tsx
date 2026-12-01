"use client";

import { useEffect } from "react";

const RELOAD_SECONDS = 60;

// The root layout itself failed, so none of the app's styles are loaded: a plain page that reloads
// itself every minute until the server answers again.
export default function GlobalError({ error }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    const t = setTimeout(() => window.location.reload(), RELOAD_SECONDS * 1000);
    return () => clearTimeout(t);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: 16,
        }}
      >
        <title>FamCal</title>
        <div>
          <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Reconnecting…</h1>
          <p style={{ margin: "0 0 16px" }}>
            FamCal can&apos;t reach its server right now. This page reloads every {RELOAD_SECONDS} seconds.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ fontSize: 18, padding: "12px 24px" }}
          >
            Try now
          </button>
        </div>
      </body>
    </html>
  );
}
