import { Router } from "express";
import {
  getUser,
  getSubscriptionByUserId,
  upsertSubscription,
  updateUserSubscriptionStatus,
} from "../db.js";
import {
  createStripeCustomer,
  createSetupIntent,
  createSubscriptionWithTrial,
  createBillingPortalSession,
} from "../stripe.js";

export const billingRouter = Router();

// POST /api/billing/setup-intent
billingRouter.post("/setup-intent", async (req, res) => {
  try {
    const user = await getUser(req.userId!);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Create Stripe customer if not already created
    let customerId = user.stripe_customer_id;
    if (!customerId) {
      customerId = await createStripeCustomer(user.id, user.email, user.name);
    }

    const clientSecret = await createSetupIntent(customerId);
    res.json({ clientSecret });
  } catch (err) {
    console.error("setup-intent error:", err);
    res.status(500).json({ error: "Failed to create setup intent" });
  }
});

// POST /api/billing/subscribe
billingRouter.post("/subscribe", async (req, res) => {
  try {
    const user = await getUser(req.userId!);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!user.stripe_customer_id) {
      res.status(400).json({ error: "No payment method on file. Create a setup intent first." });
      return;
    }

    const priceId = process.env.STRIPE_PRICE_ID;
    if (!priceId) {
      res.status(500).json({ error: "Stripe price not configured" });
      return;
    }

    const stripeSub = await createSubscriptionWithTrial(
      user.stripe_customer_id,
      priceId
    );

    const trialEnd = stripeSub.trial_end
      ? new Date(stripeSub.trial_end * 1000)
      : null;

    const item = stripeSub.items.data[0] as
      | { current_period_start?: number; current_period_end?: number }
      | undefined;
    const currentPeriodStart = item?.current_period_start
      ? new Date(item.current_period_start * 1000)
      : null;
    const currentPeriodEnd = item?.current_period_end
      ? new Date(item.current_period_end * 1000)
      : null;

    await upsertSubscription({
      userId: user.id,
      stripeSubscriptionId: stripeSub.id,
      stripePriceId: priceId,
      status: stripeSub.status,
      currentPeriodStart,
      currentPeriodEnd,
      trialEnd,
      cancelAt: null,
      canceledAt: null,
    });

    await updateUserSubscriptionStatus(user.id, stripeSub.status, trialEnd);

    const subscription = await getSubscriptionByUserId(user.id);
    res.json({ subscription, status: stripeSub.status });
  } catch (err) {
    console.error("subscribe error:", err);
    res.status(500).json({ error: "Failed to create subscription" });
  }
});

// GET /api/billing/subscription
billingRouter.get("/subscription", async (req, res) => {
  try {
    const user = await getUser(req.userId!);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const subscription = await getSubscriptionByUserId(user.id);
    res.json({
      subscription,
      status: user.subscription_status,
    });
  } catch (err) {
    console.error("subscription error:", err);
    res.status(500).json({ error: "Failed to fetch subscription" });
  }
});

// GET /api/billing/portal-url
billingRouter.get("/portal-url", async (req, res) => {
  try {
    const user = await getUser(req.userId!);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!user.stripe_customer_id) {
      res.status(400).json({ error: "No Stripe customer found" });
      return;
    }

    const returnUrl = req.query.returnUrl as string || req.headers.origin || "http://localhost:3000";
    const url = await createBillingPortalSession(user.stripe_customer_id, returnUrl);
    res.json({ url });
  } catch (err) {
    console.error("portal-url error:", err);
    res.status(500).json({ error: "Failed to create billing portal session" });
  }
});
