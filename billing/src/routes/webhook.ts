import type { Request, Response } from "express";
import Stripe from "stripe";
import { stripe } from "../stripe.js";
import {
  getUserIdByStripeCustomerId,
  upsertSubscription,
  updateUserSubscriptionStatus,
} from "../db.js";

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

async function handleSubscriptionEvent(
  subscription: Stripe.Subscription
): Promise<void> {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  const userId = await getUserIdByStripeCustomerId(customerId);
  if (!userId) {
    console.warn(`No user found for Stripe customer ${customerId}`);
    return;
  }

  const trialEnd = subscription.trial_end
    ? new Date(subscription.trial_end * 1000)
    : null;
  const cancelAt = subscription.cancel_at
    ? new Date(subscription.cancel_at * 1000)
    : null;
  const canceledAt = subscription.canceled_at
    ? new Date(subscription.canceled_at * 1000)
    : null;

  const item = subscription.items.data[0] as
    | { price: { id: string }; current_period_start?: number; current_period_end?: number }
    | undefined;
  const priceId = item?.price.id ?? "";
  const currentPeriodStart = item?.current_period_start
    ? new Date(item.current_period_start * 1000)
    : null;
  const currentPeriodEnd = item?.current_period_end
    ? new Date(item.current_period_end * 1000)
    : null;

  await upsertSubscription({
    userId,
    stripeSubscriptionId: subscription.id,
    stripePriceId: priceId,
    status: subscription.status,
    currentPeriodStart,
    currentPeriodEnd,
    trialEnd,
    cancelAt,
    canceledAt,
  });

  await updateUserSubscriptionStatus(userId, subscription.status, trialEnd);
}

export async function stripeWebhookHandler(
  req: Request,
  res: Response
): Promise<void> {
  const sig = req.headers["stripe-signature"];

  if (!sig) {
    res.status(400).json({ error: "Missing stripe-signature header" });
    return;
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    res.status(400).json({ error: "Webhook signature verification failed" });
    return;
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionEvent(subscription);
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId =
          typeof invoice.customer === "string"
            ? invoice.customer
            : invoice.customer?.id;
        if (customerId) {
          const userId = await getUserIdByStripeCustomerId(customerId);
          if (userId) {
            await updateUserSubscriptionStatus(userId, "active");
          }
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId =
          typeof invoice.customer === "string"
            ? invoice.customer
            : invoice.customer?.id;
        if (customerId) {
          const userId = await getUserIdByStripeCustomerId(customerId);
          if (userId) {
            await updateUserSubscriptionStatus(userId, "past_due");
          }
        }
        break;
      }
    }
  } catch (err) {
    console.error(`Error processing webhook event ${event.type}:`, err);
    // Still return 200 so Stripe doesn't retry
  }

  res.json({ received: true });
}
