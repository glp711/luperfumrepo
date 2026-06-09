import Stripe from "stripe";

import { getEnv } from "./env.js";

let stripe: Stripe | null = null;

export function getStripe() {
  if (!stripe) {
    stripe = new Stripe(getEnv().STRIPE_SECRET_KEY);
  }

  return stripe;
}
