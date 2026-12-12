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

/** Team member as seen by staff: identity fields from the club `profiles` table. */
export interface AdminTeamMember extends Pick<Profile, "firstName" | "lastName" | "watIam"> {
  userId: string;
  joinedAt: string;
}

/** One row of `GET /admin/events/:id/teams` (staff only). */
export interface AdminTeamRow {
  team: Team;
  members: AdminTeamMember[];
  score: TeamScore;
}
