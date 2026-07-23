"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Renders nothing on the server and on the very first client render (which
 * matches the server output exactly), then swaps to the real children after
 * mount. Whatever attaches extra attributes to the DOM before/during
 * hydration (browser extension, security software, etc.) has nothing to
 * diff against inside this boundary — the real tree is built fresh on the
 * client, so there's no hydration mismatch to warn about.
 */
export function ClientOnly({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  return <>{children}</>;
}
