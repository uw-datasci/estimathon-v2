import type { PlayStateResponse } from "@estimathon/types";
import { type EventCache, withoutAnswer } from "../events/event.cache";
import { SubmissionsRepository } from "../submissions/submissions.repository";
import { computeTeamScore } from "../../utils/scoring";
import { MeRepository } from "./me.repository";
import type { MeRecord } from "./me.types";

export class MeService {
  constructor(
    private readonly repository: MeRepository,
    private readonly cache: EventCache,
    private readonly submissions = new SubmissionsRepository()
  ) {}

  async get(userId: string): Promise<MeRecord> {
    const event = await this.cache.getCurrent();
    const team = event ? await this.repository.getTeamForUser(userId, event.id) : null;
    return { userId, team, event };
  }

  /**
   * Everything the /play page needs, in one request: the current event, the
   * caller's team, the questions (no answers), the team's submissions, and
   * its score. Event and questions come from the cache, so this costs two
   * queries (team lookup + submissions).
   */
  async getPlayState(userId: string): Promise<PlayStateResponse> {
    const { event, team } = await this.get(userId);
    if (!event || !team) {
      return { event, team, questions: [], submissions: [], score: null };
    }

    const [questions, submissions] = await Promise.all([
      this.cache.getQuestions(event.id),
      this.submissions.listForTeam(team.id),
    ]);
    const scored = computeTeamScore(
      submissions,
      questions.map((q) => ({ id: q.id, answer: q.answer ?? 0 })),
      event.questionCount
    );

    return {
      event,
      team,
      questions: questions.map(withoutAnswer),
      submissions,
      score: { teamId: team.id, ...scored },
    };
  }
}
