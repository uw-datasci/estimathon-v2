import type { Team } from "@estimathon/types";
import { TeamsRepository } from "../teams/teams.repository";

export class MeRepository {
  constructor(private readonly teams = new TeamsRepository()) {}

  async getTeamForUser(userId: string, eventId: string): Promise<Team | null> {
    return this.teams.getTeamForUser(userId, eventId);
  }
}
