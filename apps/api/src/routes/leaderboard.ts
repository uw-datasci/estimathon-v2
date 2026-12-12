import type { FastifyPluginAsync } from "fastify";

import { LeaderboardController } from "../modules/leaderboard/leaderboard.controller";
import { leaderboardSchema } from "../modules/leaderboard/leaderboard.schema";

const leaderboardRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new LeaderboardController(fastify.leaderboard);

  fastify.get(
    "/events/:id/leaderboard",
    {
      schema: leaderboardSchema.getForEvent,
      preHandler: fastify.requireAuth,
    },
    controller.getForEvent
  );
};

export default leaderboardRoutes;
