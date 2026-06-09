import type { FastifyInstance } from "fastify";

import { getEnv } from "../lib/env.js";
import { getStripe } from "../lib/stripe.js";
import { getSupabaseAdmin } from "../lib/supabase.js";

export async function webhookRoutes(app: FastifyInstance) {
  app.post("/webhooks/stripe", { config: { rawBody: true } }, async (request, reply) => {
    const signature = request.headers["stripe-signature"];
    if (!signature || Array.isArray(signature)) {
      return reply.code(400).send({ message: "Missing Stripe signature." });
    }

    const rawBody = (request as typeof request & { rawBody?: Buffer }).rawBody;
    if (!rawBody) {
      return reply.code(400).send({ message: "Missing raw body." });
    }

    const stripe = getStripe();
    const env = getEnv();
    let event;

    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (error) {
      request.log.warn(error);
      return reply.code(400).send({ message: "Invalid webhook signature." });
    }

    await getSupabaseAdmin().from("payment_events").upsert({
      id: event.id,
      provider: "stripe",
      event_type: event.type,
      payload: event,
    });

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const orderId = session.metadata?.order_id;
      if (orderId) {
        await getSupabaseAdmin()
          .from("orders")
          .update({
            status: "paid",
            payment_status: "paid",
            payment_reference: session.id,
            paid_at: new Date().toISOString(),
          })
          .eq("id", orderId);
      }
    }

    if (event.type === "checkout.session.expired") {
      const session = event.data.object;
      const orderId = session.metadata?.order_id;
      if (orderId) {
        await getSupabaseAdmin()
          .from("orders")
          .update({ status: "expired", payment_status: "expired" })
          .eq("id", orderId);
      }
    }

    return reply.send({ received: true });
  });
}
