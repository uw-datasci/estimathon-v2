import type { Team, Profile } from "@estimathon/types";

export interface CreateTeamInput {
  name?: string | null;
}

export interface TeamDetail {
  team: Team;
  members: Array<{
    userId: string;
    joinedAt: string;
    profile: Profile | null;
  }>;
}

export interface TeamRow {
  id: string;
  event_id: string;
  code: string;
  name: string | null;
  created_at: string;
}

export interface TeamMemberRow {
  team_id: string;
  event_id: string;
  user_id: string;
  joined_at: string;
}
