import express from "express";
import cors from "cors";
import { authMiddleware } from "./middleware/auth.js";
import { billingRouter } from "./routes/billing.js";
import { stripeWebhookHandler } from "./routes/webhook.js";

const app = express();

// Stripe webhook route — MUST use raw body for signature verification
// Mount BEFORE any json() middleware
app.post(
  "/webhooks/stripe",
  express.raw({ type: "application/json" }),
  stripeWebhookHandler
);

// General middleware for all other routes
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Billing API routes — all require JWT auth
app.use("/api/billing", authMiddleware, billingRouter);

const port = Number(process.env.PORT) || 4001;

app.listen(port, () => {
  console.log(`Billing service ready at http://localhost:${port}`);
});
