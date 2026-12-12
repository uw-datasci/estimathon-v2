"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Card, CardContent } from "@estimathon/ui/components/card";
import { ScoreCounter } from "@/components/play/score-counter";
import type { LeaderboardEntry } from "@estimathon/types";
import { cn } from "@estimathon/ui/lib/utils";

interface PodiumProps {
  entries: LeaderboardEntry[];
  highlightTeamId?: string | null;
  /** Tint places gold / silver / bronze and label them 1st / 2nd / 3rd. */
  medals?: boolean;
  /**
   * Optional content under each pillar (e.g. the admin winners roster),
   * rendered in its own row so uneven heights don't shift the bars.
   */
  renderDetails?: (entry: LeaderboardEntry) => ReactNode;
}

const ORDER = [1, 0, 2] as const;

const MEDALS = [
  { label: "1st", text: "text-amber-500", bar: "bg-amber-400/70" },
  { label: "2nd", text: "text-slate-400", bar: "bg-slate-300/70 dark:bg-slate-500/60" },
  { label: "3rd", text: "text-orange-700 dark:text-orange-500", bar: "bg-orange-700/40" },
] as const;

export function Podium({
  entries,
  highlightTeamId,
  medals = false,
  renderDetails,
}: PodiumProps) {
  const prefersReduced = useReducedMotion();
  const top = entries.slice(0, 3);
  if (top.length === 0) return null;

  const heights = ["h-28", "h-36", "h-24"];

  const pillars = (
    <div className="grid grid-cols-3 items-end gap-3">
      {ORDER.map((slot, displayIndex) => {
        const entry = top[slot];
        if (!entry) {
          return <div key={`empty-${displayIndex}`} />;
        }
        const place = slot + 1;
        const medal = medals ? MEDALS[slot] : null;
        return (
          <motion.div
            key={entry.teamId}
            layout={!prefersReduced}
            className={cn("flex flex-col items-center gap-2")}
          >
            <Card
              className={cn(
                "w-full",
                highlightTeamId === entry.teamId && "ring-2 ring-primary"
              )}
            >
              <CardContent className="p-3 text-center">
                <p
                  className={cn(
                    "text-[10px] tracking-widest text-muted-foreground uppercase",
                    medal && cn("font-semibold", medal.text)
                  )}
                >
                  {medal ? medal.label : `#${place}`}
                </p>
                <p className="truncate text-sm font-semibold">{entry.name ?? entry.code}</p>
                <p className="text-lg font-semibold tabular-nums">
                  <ScoreCounter value={entry.score} />
                </p>
              </CardContent>
            </Card>
            <div
              className={cn("w-full rounded-t-md bg-muted", medal?.bar, heights[displayIndex])}
            />
          </motion.div>
        );
      })}
    </div>
  );

  if (!renderDetails) return pillars;

  return (
    <div className="grid gap-4">
      {pillars}
      <div className="grid grid-cols-3 items-start gap-3">
        {ORDER.map((slot, displayIndex) => {
          const entry = top[slot];
          return (
            <div key={entry?.teamId ?? `empty-${displayIndex}`} className="min-w-0">
              {entry && renderDetails(entry)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
