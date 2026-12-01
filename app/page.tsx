import { redirect } from "next/navigation";
import { getUser, isMember } from "@/lib/auth";
import { listAccounts } from "@/lib/google";
import { Display } from "@/components/display/display";
import { HomePage } from "@/components/home-page";
import { googleStatusText } from "@/lib/format";
import { ReconnectingPage } from "@/components/reconnecting";
import type { Account } from "@/lib/google";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const user = await getUser();
  if (!user) return <HomePage />;

  // The database is the one dependency here that can be down while the session is fine. Without it,
  // show a screen that retries by itself rather than a 500 the kitchen display can't recover from.
  let member: boolean;
  let accounts: Account[];
  try {
    member = await isMember(user.id);
    accounts = member ? await listAccounts() : [];
  } catch (err) {
    console.error("home: database unavailable", err);
    return <ReconnectingPage />;
  }
  if (!member) redirect("/auth/no-access");

  const status = googleStatusText((await searchParams).google);

  // One-time setup until the first Google account is connected (FR-1).
  if (!accounts.length) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <div>
            <h1 className="auth-title">Connect Google</h1>
            <p className="auth-subtitle">
              Sign in with the family Google account. The display reads and edits its calendars; you can add
              personal accounts later in Settings.
            </p>
          </div>
          {status?.error && (
            <p className="auth-error" role="alert">
              {status.text}
            </p>
          )}
          <a className="btn btn-primary btn-block" href="/api/google/connect">
            Connect Google
          </a>
          <p className="auth-note">
            famcal asks to view and edit events on your calendars and to list them. Tokens stay on the server.
          </p>
        </div>
      </main>
    );
  }

  return <Display />;
}
