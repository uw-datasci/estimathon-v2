import type { Profile } from "../auth/user.js";
import type { TeamScore } from "./scoring.js";

export interface Team {
  id: string;
  eventId: string;
  code: string;
  name: string | null;
  createdAt: string;
}

export interface TeamMember {
  userId: string;
  teamId: string;
  eventId: string;
  joinedAt: string;
}

export interface TeamWithMembers extends Team {
  members: Array<TeamMember & { profile: Profile | null }>;
}

/**
 * Team member as seen by staff. Identity is snapshotted into `team_members`
 * from the player's own session when they create/join a team.
 */
export interface AdminTeamMember {
  userId: string;
  joinedAt: string;
  fullName: string | null;
  watIam: string | null;
  email: string | null;
}

/** One row of `GET /admin/events/:id/teams` (staff only). */
export interface AdminTeamRow {
  team: Team;
  members: AdminTeamMember[];
  score: TeamScore;
}
