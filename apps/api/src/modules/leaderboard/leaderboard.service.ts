import type { FastifyBaseLogger } from "fastify";
import type { LeaderboardEntry, Submission } from "@estimathon/types";
import { HttpError } from "../events/events.service";
import type { EventCache } from "../events/event.cache";
import { EventsRepository } from "../events/events.repository";
import { SubmissionsRepository } from "../submissions/submissions.repository";
import { TeamsRepository } from "../teams/teams.repository";
import { CoalescingCache } from "../../utils/coalescing.cache";
import { compareTeamScores, computeTeamScore } from "../../utils/scoring";
import type { EventHub } from "../realtime/event-hub";
import type { TeamMemberRow } from "../teams/teams.types";

/** How long a computed leaderboard is reused. Submissions invalidate it early. */
const CACHE_TTL_MS = 2_000;
/** Minimum gap between leaderboard broadcasts for one event. */
const PUBLISH_DEBOUNCE_MS = 1_000;

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const group = groups.get(k);
    if (group) group.push(item);
    else groups.set(k, [item]);
  }
  return groups;
}

/**
 * Builds the leaderboard with a fixed number of queries (three, plus the
 * cached event and questions), and shares one computation per event across
 * concurrent requests. One instance per process: see plugins/services.ts.
 */
export class LeaderboardService {
  private readonly cache = new CoalescingCache<LeaderboardEntry[]>();
  private readonly publishTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private readonly eventCache: EventCache,
    private readonly hub: EventHub,
    private readonly log: FastifyBaseLogger,
    private readonly teams = new TeamsRepository(),
    private readonly submissions = new SubmissionsRepository(),
    private readonly events = new EventsRepository()
  ) {}

  getLeaderboard(eventId: string): Promise<LeaderboardEntry[]> {
    return this.cache.get(eventId, () => this.compute(eventId), CACHE_TTL_MS);
  }

  private async compute(eventId: string): Promise<LeaderboardEntry[]> {
    const event = await this.eventCache.getEvent(eventId);
    if (!event) throw new HttpError(404, "Event not found");

    const [teamList, allQuestions, allSubmissions, allMembers] = await Promise.all([
      this.teams.listForEvent(eventId),
      this.eventCache.getQuestions(eventId),
      this.submissions.listForEvent(eventId),
      this.teams.listMembersForEvent(eventId),
    ]);

    const questionInputs = allQuestions.map((q) => ({ id: q.id, answer: q.answer ?? 0 }));
    const submissionsByTeam = groupBy<Submission>(allSubmissions, (s) => s.teamId);
    const membersByTeam = groupBy<TeamMemberRow>(allMembers, (m) => m.team_id);

    const entries: LeaderboardEntry[] = teamList.map((team) => {
      const scored = computeTeamScore(
        submissionsByTeam.get(team.id) ?? [],
        questionInputs,
        event.questionCount
      );
      return {
        teamId: team.id,
        code: team.code,
        name: team.name,
        score: scored.score,
        goodIntervals: scored.goodIntervals,
        submissionCount: scored.submissionCount,
        members: (membersByTeam.get(team.id) ?? []).map((m) => ({
          id: m.user_id,
          firstName: null,
          lastName: null,
        })),
      };
    });

    return entries.sort(compareTeamScores);
  }

  /**
   * Recompute and broadcast the leaderboard and event stats, at most once per
   * PUBLISH_DEBOUNCE_MS per event. Fire-and-forget: callers don't wait, and
   * failures are logged rather than thrown.
   */
  schedulePublish(eventId: string): void {
    if (this.publishTimers.has(eventId)) return;
    const timer = setTimeout(() => {
      this.publishTimers.delete(eventId);
      this.publishNow(eventId).catch((err: unknown) => {
        this.log.error({ err, eventId }, "leaderboard: background publish failed");
      });
    }, PUBLISH_DEBOUNCE_MS);
    timer.unref?.();
    this.publishTimers.set(eventId, timer);
  }

  private async publishNow(eventId: string): Promise<void> {
    this.cache.invalidate(eventId);
    const [data, stats] = await Promise.all([
      this.getLeaderboard(eventId),
      this.events.stats(eventId),
    ]);
    this.hub.publish(eventId, { type: "leaderboard", eventId, data });
    this.hub.publish(eventId, { type: "event_stats", eventId, data: stats });
  }

  dispose(): void {
    for (const timer of this.publishTimers.values()) clearTimeout(timer);
    this.publishTimers.clear();
  }
}
