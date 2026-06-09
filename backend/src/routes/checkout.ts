import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { quoteShipping } from "../integrations/melhor-envio.js";
import { getEnv } from "../lib/env.js";
import { getStripe } from "../lib/stripe.js";
import { getSupabaseAdmin } from "../lib/supabase.js";

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1),
  customer: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().optional(),
  }),
  shippingAddress: z.object({
    zipcode: z.string().min(8),
    street: z.string().optional().default(""),
    number: z.string().optional().default(""),
    complement: z.string().optional().default(""),
    district: z.string().optional().default(""),
    city: z.string().optional().default(""),
    state: z.string().optional().default(""),
  }),
});

type ProductRow = {
  id: string;
  name: string;
  price_number: number;
  active: boolean;
};

export async function checkoutRoutes(app: FastifyInstance) {
  app.post("/checkout/session", async (request, reply) => {
    const input = checkoutSchema.parse(request.body);
    const env = getEnv();
    const supabase = getSupabaseAdmin();

    const productIds = input.items.map((item) => item.productId);
    const { data: products, error } = await supabase
      .from("products")
      .select("id,name,price_number,active")
      .in("id", productIds)
      .eq("active", true);

    if (error) {
      request.log.error(error);
      return reply.code(500).send({ message: "Erro ao carregar produtos." });
    }

    const productMap = new Map((products as ProductRow[]).map((product) => [product.id, product]));
    const missingProduct = productIds.find((id) => !productMap.has(id));
    if (missingProduct) {
      return reply.code(400).send({ message: `Produto indisponivel: ${missingProduct}` });
    }

    const subtotalCents = input.items.reduce((sum, item) => {
      const product = productMap.get(item.productId)!;
      return sum + Math.round(product.price_number * 100) * item.quantity;
    }, 0);

    const [shipping] = await quoteShipping({
      zipcode: input.shippingAddress.zipcode,
      totalAmountCents: subtotalCents,
      itemsCount: input.items.reduce((sum, item) => sum + item.quantity, 0),
    });
    const totalCents = subtotalCents + shipping.priceCents;

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        status: "pending_payment",
        payment_status: "pending",
        customer_name: input.customer.name,
        customer_email: input.customer.email,
        customer_phone: input.customer.phone ?? null,
        shipping_address: input.shippingAddress,
        shipping_provider: shipping.provider,
        shipping_service: shipping.service,
        shipping_amount: shipping.priceCents,
        subtotal_amount: subtotalCents,
        total_amount: totalCents,
      })
      .select("id")
      .single();

    if (orderError || !order) {
      request.log.error(orderError);
      return reply.code(500).send({ message: "Erro ao criar pedido." });
    }

    const orderItems = input.items.map((item) => {
      const product = productMap.get(item.productId)!;
      return {
        order_id: order.id,
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        unit_amount: Math.round(product.price_number * 100),
        total_amount: Math.round(product.price_number * 100) * item.quantity,
      };
    });

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
    if (itemsError) {
      request.log.error(itemsError);
      return reply.code(500).send({ message: "Erro ao salvar itens do pedido." });
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: input.customer.email,
      success_url: `${env.FRONTEND_URL}/checkout/success?order=${order.id}`,
      cancel_url: `${env.FRONTEND_URL}/checkout/cancel?order=${order.id}`,
      metadata: { order_id: order.id },
      line_items: [
        ...input.items.map((item) => {
          const product = productMap.get(item.productId)!;
          return {
            quantity: item.quantity,
            price_data: {
              currency: "brl",
              unit_amount: Math.round(product.price_number * 100),
              product_data: {
                name: product.name,
                metadata: { product_id: product.id },
              },
            },
          };
        }),
        {
          quantity: 1,
          price_data: {
            currency: "brl",
            unit_amount: shipping.priceCents,
            product_data: { name: shipping.service },
          },
        },
      ],
    });

    await supabase
      .from("orders")
      .update({ payment_provider: "stripe", payment_reference: session.id })
      .eq("id", order.id);

    return reply.send({ orderId: order.id, checkoutUrl: session.url });
  });
}
