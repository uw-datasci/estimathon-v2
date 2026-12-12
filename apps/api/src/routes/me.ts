import type { FastifyPluginAsync } from "fastify";

import { MeController } from "../modules/me/me.controller";
import { MeRepository } from "../modules/me/me.repository";
import { meSchema } from "../modules/me/me.schema";
import { MeService } from "../modules/me/me.service";

const meRoutes: FastifyPluginAsync = async (fastify) => {
  const repository = new MeRepository();
  const service = new MeService(repository, fastify.eventCache);
  const controller = new MeController(service);

  fastify.get("/me", { schema: meSchema.get, preHandler: fastify.requireAuth }, controller.get);
  fastify.get(
    "/me/play",
    { schema: meSchema.getPlayState, preHandler: fastify.requireAuth },
    controller.getPlayState
  );
};

export default meRoutes;
