import type { CartLine, CheckoutCustomer, ShippingAddress } from "@/types/product";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export async function createCheckoutSession(input: {
  items: CartLine[];
  customer: CheckoutCustomer;
  shippingAddress: ShippingAddress;
}) {
  const response = await fetch(`${apiBaseUrl}/checkout/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.message ?? "Nao foi possivel iniciar o checkout.");
  }

  return (await response.json()) as { checkoutUrl: string; orderId: string };
}

export async function adminFetch<T>(path: string, token: string, init?: RequestInit) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`Admin request failed: ${response.status}`);
  }

  return (await response.json()) as T;
}
