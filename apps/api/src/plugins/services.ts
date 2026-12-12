import type { FastifyInstance } from "fastify";
import { EventCache } from "../modules/events/event.cache";
import { LeaderboardService } from "../modules/leaderboard/leaderboard.service";

/**
 * Process-wide caches shared by every route plugin. Routes used to build
 * their own LeaderboardService, so nothing could be shared between, say, the
 * leaderboard route and the submissions route.
 */
export async function registerServices(fastify: FastifyInstance) {
  const eventCache = new EventCache();
  const leaderboard = new LeaderboardService(eventCache, fastify.eventHub, fastify.log);
  fastify.decorate("eventCache", eventCache);
  fastify.decorate("leaderboard", leaderboard);
  fastify.addHook("onClose", async () => leaderboard.dispose());
}
