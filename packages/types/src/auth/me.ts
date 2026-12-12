import type { AuthenticatedUser, Profile } from "./user.js";
import type { Event } from "../event/events.js";
import type { Team } from "../event/teams.js";
import type { Question } from "../event/questions.js";
import type { Submission } from "../event/submissions.js";
import type { TeamScore } from "../event/scoring.js";

export interface MeResponse {
  user: AuthenticatedUser;
  profile: Profile | null;
  team: Team | null;
  event: Event | null;
}

/**
 * Everything `/play` needs in one response (`GET /me/play`), so a page load
 * is one API call instead of five. `questions` never include answers.
 */
export interface PlayStateResponse {
  event: Event | null;
  team: Team | null;
  questions: Question[];
  submissions: Submission[];
  score: TeamScore | null;
}
