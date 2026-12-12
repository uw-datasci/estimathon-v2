import type { FastifyPluginAsync } from "fastify";

import { SubmissionsController } from "../modules/submissions/submissions.controller";
import { SubmissionsRepository } from "../modules/submissions/submissions.repository";
import { submissionsSchema } from "../modules/submissions/submissions.schema";
import { SubmissionsService } from "../modules/submissions/submissions.service";
import { TeamsRepository } from "../modules/teams/teams.repository";

const submissionsRoutes: FastifyPluginAsync = async (fastify) => {
  const service = new SubmissionsService(
    new SubmissionsRepository(),
    new TeamsRepository(),
    fastify.eventCache,
    { hub: fastify.eventHub, leaderboard: fastify.leaderboard }
  );
  const controller = new SubmissionsController(service);

  fastify.post(
    "/submissions",
    { schema: submissionsSchema.submit, preHandler: fastify.requireAuth },
    controller.submit
  );
  fastify.get(
    "/teams/:id/submissions",
    { schema: submissionsSchema.listForTeam, preHandler: fastify.requireAuth },
    controller.listForTeam
  );
  fastify.get(
    "/teams/:id/score",
    { schema: submissionsSchema.score, preHandler: fastify.requireAuth },
    controller.score
  );
};

export default submissionsRoutes;
