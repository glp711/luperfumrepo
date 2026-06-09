import { getEnv } from "../lib/env.js";

export type ShippingQuoteInput = {
  zipcode: string;
  totalAmountCents: number;
  itemsCount: number;
};

export type ShippingQuote = {
  provider: "melhor_envio" | "fallback";
  service: string;
  priceCents: number;
  deadlineDays: number;
};

export async function quoteShipping(input: ShippingQuoteInput): Promise<ShippingQuote[]> {
  const env = getEnv();

  if (!env.MELHOR_ENVIO_TOKEN) {
    return fallbackQuote(input);
  }

  const baseUrl = env.MELHOR_ENVIO_SANDBOX
    ? "https://sandbox.melhorenvio.com.br/api/v2"
    : "https://www.melhorenvio.com.br/api/v2";

  const response = await fetch(`${baseUrl}/me/shipment/calculate`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.MELHOR_ENVIO_TOKEN}`,
      "User-Agent": "luperfumes-ecommerce",
    },
    body: JSON.stringify({
      from: { postal_code: "01001000" },
      to: { postal_code: input.zipcode },
      products: [
        {
          id: "cart",
          width: 16,
          height: 12,
          length: 22,
          weight: Math.max(0.3, input.itemsCount * 0.18),
          insurance_value: input.totalAmountCents / 100,
          quantity: 1,
        },
      ],
      options: {
        receipt: false,
        own_hand: false,
      },
    }),
  });

  if (!response.ok) {
    return fallbackQuote(input);
  }

  const payload = (await response.json()) as Array<{
    name?: string;
    price?: string;
    delivery_time?: number;
    error?: string;
  }>;

  const quotes = payload
    .filter((service) => !service.error && service.price)
    .map((service) => ({
      provider: "melhor_envio" as const,
      service: service.name ?? "Entrega",
      priceCents: Math.round(Number(service.price) * 100),
      deadlineDays: Number(service.delivery_time ?? 7),
    }));

  return quotes.length ? quotes : fallbackQuote(input);
}

function fallbackQuote(input: ShippingQuoteInput): ShippingQuote[] {
  const base = input.totalAmountCents >= 29900 ? 0 : 2490;
  return [
    {
      provider: "fallback",
      service: base === 0 ? "Frete gratis" : "Entrega padrao",
      priceCents: base,
      deadlineDays: 7,
    },
  ];
}
