import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

export { pool };

// ── User queries ──────────────────────────────────────────────────────────────

interface UserRow {
  id: number;
  email: string;
  name: string;
  stripe_customer_id: string | null;
  subscription_status: string;
  trial_ends_at: Date | null;
}

export async function getUser(userId: number): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>(
    "SELECT id, email, name, stripe_customer_id, subscription_status, trial_ends_at FROM users WHERE id = $1",
    [userId]
  );
  return rows[0] ?? null;
}

export async function updateStripeCustomerId(
  userId: number,
  customerId: string
): Promise<void> {
  await pool.query(
    "UPDATE users SET stripe_customer_id = $1 WHERE id = $2",
    [customerId, userId]
  );
}

export async function updateUserSubscriptionStatus(
  userId: number,
  status: string,
  trialEndsAt?: Date | null
): Promise<void> {
  if (trialEndsAt !== undefined) {
    await pool.query(
      "UPDATE users SET subscription_status = $1, trial_ends_at = $2 WHERE id = $3",
      [status, trialEndsAt, userId]
    );
  } else {
    await pool.query(
      "UPDATE users SET subscription_status = $1 WHERE id = $2",
      [status, userId]
    );
  }
}

// ── Subscription queries ──────────────────────────────────────────────────────

interface SubscriptionRow {
  id: number;
  user_id: number;
  stripe_subscription_id: string;
  stripe_price_id: string;
  status: string;
  current_period_start: Date | null;
  current_period_end: Date | null;
  trial_end: Date | null;
  cancel_at: Date | null;
  canceled_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

function toSubscription(row: SubscriptionRow) {
  return {
    id: String(row.id),
    stripeSubscriptionId: row.stripe_subscription_id,
    stripePriceId: row.stripe_price_id,
    status: row.status,
    currentPeriodStart: row.current_period_start?.toISOString() ?? null,
    currentPeriodEnd: row.current_period_end?.toISOString() ?? null,
    trialEnd: row.trial_end?.toISOString() ?? null,
    cancelAt: row.cancel_at?.toISOString() ?? null,
    canceledAt: row.canceled_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function getSubscriptionByUserId(userId: number) {
  const { rows } = await pool.query<SubscriptionRow>(
    "SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1",
    [userId]
  );
  return rows[0] ? toSubscription(rows[0]) : null;
}

export async function getUserIdByStripeCustomerId(
  customerId: string
): Promise<number | null> {
  const { rows } = await pool.query<{ id: number }>(
    "SELECT id FROM users WHERE stripe_customer_id = $1",
    [customerId]
  );
  return rows[0]?.id ?? null;
}

export async function upsertSubscription(data: {
  userId: number;
  stripeSubscriptionId: string;
  stripePriceId: string;
  status: string;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  trialEnd: Date | null;
  cancelAt: Date | null;
  canceledAt: Date | null;
}): Promise<void> {
  await pool.query(
    `INSERT INTO subscriptions (
      user_id, stripe_subscription_id, stripe_price_id, status,
      current_period_start, current_period_end, trial_end,
      cancel_at, canceled_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
    ON CONFLICT (stripe_subscription_id) DO UPDATE SET
      status = EXCLUDED.status,
      current_period_start = EXCLUDED.current_period_start,
      current_period_end = EXCLUDED.current_period_end,
      trial_end = EXCLUDED.trial_end,
      cancel_at = EXCLUDED.cancel_at,
      canceled_at = EXCLUDED.canceled_at,
      updated_at = NOW()`,
    [
      data.userId,
      data.stripeSubscriptionId,
      data.stripePriceId,
      data.status,
      data.currentPeriodStart,
      data.currentPeriodEnd,
      data.trialEnd,
      data.cancelAt,
      data.canceledAt,
    ]
  );
}
