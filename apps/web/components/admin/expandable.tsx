"use client";

import { useCallback, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "@estimathon/ui/components/button";
import { cn } from "@estimathon/ui/lib/utils";

/**
 * Which items (by id) are expanded. Shared by the admin Teams table and the
 * Winners podium so their roster dropdowns behave identically.
 */
export function useExpandedSet(ids: readonly string[]) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  const toggle = useCallback(
    (id: string) =>
      setOpen((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    []
  );

  const allOpen = ids.length > 0 && ids.every((id) => open.has(id));
  const toggleAll = () => setOpen(allOpen ? new Set() : new Set(ids));

  return { isOpen: (id: string) => open.has(id), toggle, allOpen, toggleAll };
}

/** Right-pointing chevron that rotates down when open. */
export function ExpandChevron({ open, className }: { open: boolean; className?: string }) {
  return (
    <ChevronRight
      aria-hidden
      className={cn(
        "size-4 transition-transform motion-reduce:transition-none",
        open && "rotate-90",
        className
      )}
    />
  );
}

/** "Expand all" / "Collapse all" ghost button. */
export function ExpandAllButton({
  allOpen,
  onToggle,
}: {
  allOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <Button variant="ghost" size="sm" onClick={onToggle}>
      {allOpen ? "Collapse all" : "Expand all"}
    </Button>
  );
}
