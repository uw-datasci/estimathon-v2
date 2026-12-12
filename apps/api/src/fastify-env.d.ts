import "fastify";
import type { AuthenticatedUser } from "@estimathon/types";
import type { EventHub } from "./modules/realtime/event-hub";
import type { EditingPresenceStore } from "./modules/realtime/editing-presence";
import type { EventCache } from "./modules/events/event.cache";
import type { LeaderboardService } from "./modules/leaderboard/leaderboard.service";

declare module "fastify" {
  interface FastifyInstance {
    eventHub: EventHub;
    editingPresence: EditingPresenceStore;
    eventCache: EventCache;
    leaderboard: LeaderboardService;
    config: {
      NODE_ENV: string;
      PORT: string;
      HOST: string;
      CORS_ORIGIN: string;
      SUPABASE_URL: string;
      SUPABASE_PUBLISHABLE_KEY: string;
    };
    requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireAdmin: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }

  interface FastifyRequest {
    user?: AuthenticatedUser;
  }
}
