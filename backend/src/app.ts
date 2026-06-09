import cors from "@fastify/cors";
import rawBody from "fastify-raw-body";
import Fastify from "fastify";
import { ZodError } from "zod";

import { adminRoutes } from "./routes/admin.js";
import { checkoutRoutes } from "./routes/checkout.js";
import { shippingRoutes } from "./routes/shipping.js";
import { webhookRoutes } from "./routes/webhooks.js";

export function buildApp() {
  const app = Fastify({ logger: true });

  app.register(cors, { origin: true });
  app.register(rawBody, {
    field: "rawBody",
    global: false,
    encoding: false,
    runFirst: true,
  });

  app.get("/health", async () => ({ ok: true }));
  app.register(checkoutRoutes);
  app.register(shippingRoutes);
  app.register(webhookRoutes);
  app.register(adminRoutes);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({ message: "Payload invalido.", issues: error.issues });
    }

    const typedError = error as Error & { statusCode?: number };
    const statusCode = typedError.statusCode ?? 500;
    return reply.code(statusCode).send({ message: typedError.message ?? "Erro interno." });
  });

  return app;
}
