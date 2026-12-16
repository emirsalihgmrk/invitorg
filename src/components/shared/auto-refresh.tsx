"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface AutoRefreshProps {
  intervalMs: number;
}

// Re-renders the page's server components on an interval while the tab is
// visible, so live numbers (occupancy, check-ins) stay current. Client state
// such as an open dialog survives a refresh.
export default function AutoRefresh({ intervalMs }: AutoRefreshProps) {
  const router = useRouter();

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => window.clearInterval(intervalId);
  }, [router, intervalMs]);

  return null;
}
