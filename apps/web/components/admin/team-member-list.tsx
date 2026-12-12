import type { AdminTeamMember } from "@estimathon/types";
import { cn } from "@estimathon/ui/lib/utils";

/** "First Last", else WatIAM, else a neutral placeholder. */
export function memberDisplayName(member: AdminTeamMember): string {
  const name = [member.firstName, member.lastName].filter(Boolean).join(" ").trim();
  return name || member.watIam || "Unnamed player";
}

interface TeamMemberListProps {
  members: AdminTeamMember[];
  /** Centered, tighter variant for narrow spaces such as podium columns. */
  compact?: boolean;
  className?: string;
}

/**
 * Staff-only roster: name on top, WatIAM underneath in mono. Shared by the
 * admin Teams table and the Winners podium so members read identically.
 */
export function TeamMemberList({ members, compact = false, className }: TeamMemberListProps) {
  if (members.length === 0) {
    return (
      <p className={cn("text-sm text-muted-foreground", compact && "text-center", className)}>
        No members
      </p>
    );
  }

  return (
    <ul className={cn(compact ? "space-y-1.5 text-center" : "space-y-1", className)}>
      {members.map((member) => {
        const name = memberDisplayName(member);
        const showWatIam = member.watIam && member.watIam !== name;
        return (
          <li key={member.userId} className="min-w-0 leading-tight">
            <p className="truncate text-sm font-medium" title={name}>
              {name}
            </p>
            {showWatIam && (
              <p className="truncate font-mono text-xs text-muted-foreground">
                {member.watIam}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
