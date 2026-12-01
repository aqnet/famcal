"use client";

import { useEffect } from "react";

export const RETRY_SECONDS = 30;

// Shown in place of a page whose server data is unreachable (a database or network outage). It calls
// `retry` every RETRY_SECONDS, so the kitchen display comes back by itself once the outage ends.
export function Reconnecting({ retry, detail }: { retry: () => void; detail?: string }) {
  useEffect(() => {
    const t = setInterval(retry, RETRY_SECONDS * 1000);
    return () => clearInterval(t);
  }, [retry]);

  return (
    <main className="auth-page">
      <div className="auth-card" role="status">
        <div>
          <h1 className="auth-title">Reconnecting…</h1>
          <p className="auth-subtitle">
            FamCal can&apos;t reach its server right now. It will try again every {RETRY_SECONDS} seconds.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-block" onClick={retry}>
          Try now
        </button>
        {detail && <p className="auth-note">{detail}</p>}
      </div>
    </main>
  );
}

// For a server component: re-runs the page on the server via a full reload of the current URL.
export function ReconnectingPage() {
  return <Reconnecting retry={reload} />;
}

function reload() {
  window.location.reload();
}
