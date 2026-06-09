import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { getTrackingEvents } from "../integrations/correios.js";
import { quoteShipping } from "../integrations/melhor-envio.js";

const quoteSchema = z.object({
  zipcode: z.string().min(8),
  totalAmountCents: z.number().int().nonnegative(),
  itemsCount: z.number().int().min(1),
});

export async function shippingRoutes(app: FastifyInstance) {
  app.post("/shipping/quote", async (request) => {
    const input = quoteSchema.parse(request.body);
    const quotes = await quoteShipping(input);
    return { quotes };
  });

  app.get("/shipping/tracking/:code", async (request) => {
    const params = z.object({ code: z.string().min(3) }).parse(request.params);
    const events = await getTrackingEvents(params.code);
    return { events };
  });
}
