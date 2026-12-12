import type { AdminTeamMember, AdminTeamRow, Team } from "@estimathon/types";
import type { ProfileCache, ProfileFields } from "../../plugins/profile-cache";
import { HttpError } from "../events/events.service";
import { EventsRepository } from "../events/events.repository";
import { QuestionsRepository } from "../questions/questions.repository";
import { compareTeamScores, computeTeamScore } from "../../utils/scoring";
import type { EventHub } from "../realtime/event-hub";
import { SubmissionsRepository } from "../submissions/submissions.repository";
import { TeamsRepository } from "./teams.repository";
import type { CreateTeamInput, MemberIdentity, TeamMemberRow } from "./teams.types";

const CODE_MIN = 10_000;
const CODE_MAX = 99_999;
const CODE_ATTEMPTS = 25;

function generateCode(): string {
  return String(Math.floor(Math.random() * (CODE_MAX - CODE_MIN + 1)) + CODE_MIN);
}

function hasSnapshot(row: TeamMemberRow): boolean {
  return row.full_name !== null || row.wat_iam !== null || row.email !== null;
}

function joinName(first: string | null, last: string | null): string | null {
  return [first, last].filter(Boolean).join(" ").trim() || null;
}

function toAdminMember(row: TeamMemberRow, profile?: ProfileFields): AdminTeamMember {
  if (hasSnapshot(row) || !profile) {
    return {
      userId: row.user_id,
      joinedAt: row.joined_at,
      fullName: row.full_name,
      watIam: row.wat_iam,
      email: row.email,
    };
  }
  return {
    userId: row.user_id,
    joinedAt: row.joined_at,
    fullName: joinName(profile.firstName, profile.lastName),
    watIam: profile.watIam,
    email: null,
  };
}

async function assertTeamOperationsAllowed(events: EventsRepository, eventId: string) {
  const event = await events.findById(eventId);
  if (!event) throw new HttpError(404, "Event not found");
  if (event.status !== "active") {
    throw new HttpError(400, "Event isn't open");
  }
  return event;
}

export class TeamsService {
  constructor(
    private readonly repository: TeamsRepository,
    private readonly events: EventsRepository,
    private readonly submissions?: SubmissionsRepository,
    private readonly questions?: QuestionsRepository,
    private readonly hub?: EventHub,
    private readonly profiles?: ProfileCache
  ) {}

  /** Recompute and broadcast live join/progress counters after a roster change. */
  private async publishStats(eventId: string) {
    if (!this.hub) return;
    const stats = await this.events.stats(eventId);
    this.hub.publish(eventId, { type: "event_stats", eventId, data: stats });
  }

  async create(eventId: string, member: MemberIdentity, input: CreateTeamInput): Promise<Team> {
    const event = await assertTeamOperationsAllowed(this.events, eventId);
    const userId = member.userId;

    const existingMembership = await this.repository.getMembershipForUser(userId, eventId);
    if (existingMembership) {
      throw new HttpError(409, "You're already on a team for this event");
    }

    // Generate a unique 5-digit code with retry on collision
    let code: string | null = null;
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
      const candidate = generateCode();
      const exists = await this.repository.codeExists(event.id, candidate);
      if (!exists) {
        code = candidate;
        break;
      }
    }
    if (!code) throw new HttpError(500, "Could not generate a unique team code");

    const team = await this.repository.createWithCreator({
      eventId: event.id,
      code,
      name: input.name?.trim() || null,
      creator: member,
    });
    await this.publishStats(event.id);
    return team;
  }

  async joinByCode(eventId: string, code: string, member: MemberIdentity): Promise<Team> {
    const event = await assertTeamOperationsAllowed(this.events, eventId);
    const userId = member.userId;

    const team = await this.repository.findByCode(event.id, code);
    if (!team) throw new HttpError(404, "No team with that code");

    const existingMembership = await this.repository.getMembershipForUser(userId, event.id);
    if (existingMembership) {
      if (existingMembership.team_id === team.id) return team;
      throw new HttpError(409, "You're already on another team for this event");
    }

    const size = await this.repository.countMembers(team.id);
    if (size >= event.teamSizeCap) {
      throw new HttpError(409, "Team is full");
    }

    await this.repository.addMember({
      teamId: team.id,
      eventId: event.id,
      member,
    });
    await this.publishStats(event.id);
    return team;
  }

  async leave(teamId: string, userId: string): Promise<void> {
    const team = await this.repository.findById(teamId);
    if (!team) throw new HttpError(404, "Team not found");
    const event = await this.events.findById(team.eventId);
    if (event && (event.status === "active" || event.status === "ended"))
      throw new HttpError(400, "Can't leave during or after the game");

    await this.repository.removeMember(teamId, userId);
    await this.repository.deleteIfEmpty(teamId);
    await this.publishStats(team.eventId);
  }

  async getDetail(
    teamId: string
  ): Promise<{ team: Team; members: { userId: string; joinedAt: string }[] }> {
    const team = await this.repository.findById(teamId);
    if (!team) throw new HttpError(404, "Team not found");
    const rows = await this.repository.listMembers(teamId);
    return {
      team,
      members: rows.map((r) => ({ userId: r.user_id, joinedAt: r.joined_at })),
    };
  }

  async listForEventAdmin(eventId: string, accessToken: string): Promise<AdminTeamRow[]> {
    if (!this.submissions || !this.questions) {
      throw new HttpError(500, "Admin teams not configured");
    }
    const event = await this.events.findById(eventId);
    if (!event) throw new HttpError(404, "Event not found");

    const teams = await this.repository.listForEvent(eventId);
    const allQuestions = await this.questions.listForEvent(eventId, {
      includeAnswer: true,
    });
    const questionInputs = allQuestions.map((q) => ({
      id: q.id,
      answer: q.answer ?? 0,
    }));

    const rows = await Promise.all(
      teams.map(async (team) => {
        const [memberRows, subs] = await Promise.all([
          this.repository.listMembers(team.id),
          this.submissions!.listForTeam(team.id),
        ]);
        const scored = computeTeamScore(
          subs.map((s) => ({
            questionId: s.questionId,
            minValue: s.minValue,
            maxValue: s.maxValue,
            submittedAt: s.submittedAt,
          })),
          questionInputs,
          event.questionCount
        );
        return { team, memberRows, score: { teamId: team.id, ...scored } };
      })
    );

    // Rosters come from the identity snapshot in team_members. Members who
    // joined before that existed have no snapshot; for those only, fall back
    // to one batched read of the club `profiles` table (names + WatIAM, no email).
    const legacyIds = rows.flatMap((r) =>
      r.memberRows.filter((m) => !hasSnapshot(m)).map((m) => m.user_id)
    );
    const profiles =
      this.profiles && legacyIds.length > 0
        ? await this.profiles.getMany(legacyIds, accessToken)
        : new Map<string, ProfileFields>();

    return rows
      .map(({ team, memberRows, score }) => ({
        team,
        members: memberRows.map((m) => toAdminMember(m, profiles.get(m.user_id))),
        score,
      }))
      .sort((a, b) => compareTeamScores(a.score, b.score));
  }
}
