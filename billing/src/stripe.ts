import Stripe from "stripe";
import { updateStripeCustomerId } from "./db.js";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-04-30.basil",
});

export async function createStripeCustomer(
  userId: number,
  email: string,
  name: string
): Promise<string> {
  const customer = await stripe.customers.create({
    email,
    name,
    metadata: { userId: String(userId) },
  });
  await updateStripeCustomerId(userId, customer.id);
  return customer.id;
}

export async function createSetupIntent(
  customerId: string
): Promise<string> {
  const setupIntent = await stripe.setupIntents.create({
    customer: customerId,
    usage: "off_session",
  });
  return setupIntent.client_secret!;
}

export async function createSubscriptionWithTrial(
  customerId: string,
  priceId: string
): Promise<Stripe.Subscription> {
  const subscription = await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    trial_period_days: 14,
    payment_behavior: "default_incomplete",
    expand: ["latest_invoice.payment_intent"],
  });
  return subscription;
}

export async function createBillingPortalSession(
  customerId: string,
  returnUrl: string
): Promise<string> {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
  return session.url;
}
