import { GraphQLError } from "graphql";
import { pool } from "../datasources/db.js";

export async function requireActiveSubscription(
  userId: number
): Promise<void> {
  const { rows } = await pool.query<{ subscription_status: string }>(
    "SELECT subscription_status FROM users WHERE id = $1",
    [userId]
  );

  const status = rows[0]?.subscription_status;
  if (status !== "trialing" && status !== "active") {
    throw new GraphQLError("Active subscription required", {
      extensions: { code: "PAYMENT_REQUIRED", subscriptionStatus: status },
    });
  }
}
