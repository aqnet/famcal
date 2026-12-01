"use client";

import { useEffect } from "react";
import { Reconnecting } from "@/components/reconnecting";

// Any page that throws (most often a database or network outage) gets a screen that retries itself
// instead of Next's "This page couldn't load", which would need someone to reload the display.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;
  return <Reconnecting retry={retry} detail={digest ? `Error ${digest}` : undefined} />;
}
