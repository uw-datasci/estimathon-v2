"use client";

import type { AdminTeamMember } from "@estimathon/types";
import { cn } from "@estimathon/ui/lib/utils";

/** Full name, else WatIAM, else a neutral placeholder. */
export function memberDisplayName(member: AdminTeamMember): string {
  return member.fullName || member.watIam || "Unnamed player";
}

interface TeamMemberListProps {
  members: AdminTeamMember[];
  /** Centered variant for narrow spaces such as podium columns. */
  compact?: boolean;
  className?: string;
}

/**
 * Staff-only roster: name, then WatIAM (mono) and email (mailto) underneath.
 * Used by the Winners podium; the Teams table's expanded rows use the same
 * typography so a member reads identically in both places.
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
    <ul className={cn(compact ? "space-y-2 text-center" : "space-y-1.5", className)}>
      {members.map((member) => {
        const name = memberDisplayName(member);
        return (
          <li key={member.userId} className="min-w-0 leading-tight">
            <p className="truncate text-sm font-medium" title={name}>
              {name}
            </p>
            {member.watIam && member.watIam !== name && (
              <p className="truncate font-mono text-xs text-muted-foreground">
                {member.watIam}
              </p>
            )}
            {member.email && <MemberEmail email={member.email} className="block" />}
          </li>
        );
      })}
    </ul>
  );
}

export function MemberEmail({ email, className }: { email: string; className?: string }) {
  return (
    <a
      href={`mailto:${email}`}
      title={email}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "truncate text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline",
        className
      )}
    >
      {email}
    </a>
  );
}
