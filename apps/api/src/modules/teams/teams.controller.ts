import type { FastifyReply, FastifyRequest } from "fastify";
import { TeamsService } from "./teams.service";
import { handle } from "../../utils/http";
import type { CreateTeamInput, MemberIdentity } from "./teams.types";

/** Identity snapshot for team_members, from the caller's verified session. */
function memberFromRequest(request: FastifyRequest): MemberIdentity {
  const user = request.user!;
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return {
    userId: user.id,
    fullName: fullName || null,
    watIam: user.watIam,
    email: user.email,
  };
}

export class TeamsController {
  constructor(private readonly service: TeamsService) {
    this.create = this.create.bind(this);
    this.join = this.join.bind(this);
    this.leave = this.leave.bind(this);
    this.getDetail = this.getDetail.bind(this);
    this.listForEventAdmin = this.listForEventAdmin.bind(this);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const { id: eventId } = request.params as { id: string };
    const body = (request.body ?? {}) as CreateTeamInput;
    const member = memberFromRequest(request);
    return handle(reply, () => this.service.create(eventId, member, body), 201);
  }

  async join(request: FastifyRequest, reply: FastifyReply) {
    const { eventId, code } = request.params as {
      eventId: string;
      code: string;
    };
    const member = memberFromRequest(request);
    return handle(reply, () => this.service.joinByCode(eventId, code, member));
  }

  async leave(request: FastifyRequest, reply: FastifyReply) {
    const { id: teamId } = request.params as { id: string };
    const user = request.user!;
    return handle(reply, async () => {
      await this.service.leave(teamId, user.id);
      return { ok: true };
    });
  }

  async getDetail(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    return handle(reply, () => this.service.getDetail(id));
  }

  async listForEventAdmin(request: FastifyRequest, reply: FastifyReply) {
    const { id: eventId } = request.params as { id: string };
    return handle(reply, async () => {
      const teams = await this.service.listForEventAdmin(eventId, request.accessToken!);
      return { teams };
    });
  }
}
