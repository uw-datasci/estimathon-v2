"use client";

import { useEffect, useState } from "react";
import { cn } from "@estimathon/ui/lib/utils";

/** How long a load can take before we reassure the player. */
const SLOW_AFTER_MS = 8_000;

interface Props {
  /** Light text, for rendering directly on the blue backdrop. */
  light?: boolean;
  className?: string;
}

/**
 * Shown while the game is loading, but only once it's taking a while. Tells
 * players not to reload: a reload starts the wait over and adds to the load
 * (issue #7).
 */
export function SlowLoadHint({ light = false, className }: Readonly<Props>) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!slow) return null;
  return (
    <p
      className={cn("text-sm", light ? "text-portage-100" : "text-muted-foreground", className)}
    >
      Lots of players are joining at once. Hang tight, the game will appear automatically.
    </p>
  );
}
