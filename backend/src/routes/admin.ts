import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { requireAdmin } from "../lib/auth.js";
import { getSupabaseAdmin } from "../lib/supabase.js";

export async function adminRoutes(app: FastifyInstance) {
  app.get("/admin/orders", async (request) => {
    await requireAdmin(request);
    const { data, error } = await getSupabaseAdmin()
      .from("orders")
      .select("id,status,payment_status,total_amount,customer_email,created_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      throw error;
    }

    return { orders: data };
  });

  app.patch("/admin/orders/:id/status", async (request) => {
    await requireAdmin(request);
    const params = z.object({ id: z.string().uuid() }).parse(request.params);
    const body = z
      .object({
        status: z.enum(["pending_payment", "paid", "preparing", "shipped", "delivered", "cancelled"]),
        tracking_code: z.string().optional(),
      })
      .parse(request.body);

    const { data, error } = await getSupabaseAdmin()
      .from("orders")
      .update(body)
      .eq("id", params.id)
      .select("id,status,tracking_code")
      .single();

    if (error) {
      throw error;
    }

    return { order: data };
  });

  app.post("/admin/products", async (request) => {
    await requireAdmin(request);
    const body = z
      .object({
        id: z.string().min(1),
        name: z.string().min(2),
        price_number: z.number().positive(),
        image: z.string().url().optional(),
        type: z.string().default("Perfumaria"),
        aroma: z.string().default("Assinatura"),
        size: z.string().default("Outro"),
        active: z.boolean().default(true),
      })
      .parse(request.body);

    const { data, error } = await getSupabaseAdmin()
      .from("products")
      .upsert({
        ...body,
        price: new Intl.NumberFormat("pt-BR", {
          style: "currency",
          currency: "BRL",
        }).format(body.price_number),
      })
      .select("id,name")
      .single();

    if (error) {
      throw error;
    }

    return { product: data };
  });
}
