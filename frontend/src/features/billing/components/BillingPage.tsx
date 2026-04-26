import { useState } from "react";
import { useBillingStore, SubscriptionStatus } from "../store/useBillingStore";
import { getPortalUrl } from "@/lib/billing-api";
import { Link } from "react-router-dom";

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  [SubscriptionStatus.INCOMPLETE]: "Incomplete",
  [SubscriptionStatus.TRIALING]: "Free Trial",
  [SubscriptionStatus.ACTIVE]: "Active",
  [SubscriptionStatus.PAST_DUE]: "Past Due",
  [SubscriptionStatus.CANCELED]: "Canceled",
  [SubscriptionStatus.UNPAID]: "Unpaid",
};

export function BillingPage() {
  const status = useBillingStore((s) => s.subscriptionStatus);
  const trialEndsAt = useBillingStore((s) => s.trialEndsAt);
  const [loading, setLoading] = useState(false);

  const handleManageBilling = async () => {
    setLoading(true);
    try {
      const { url } = await getPortalUrl();
      window.open(url, "_blank");
    } catch {
      // stay on page
    } finally {
      setLoading(false);
    }
  };

  const daysLeft =
    status === SubscriptionStatus.TRIALING && trialEndsAt
      ? Math.max(
          0,
          Math.ceil(
            (new Date(trialEndsAt).getTime() - Date.now()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-lg">
        <h1 className="text-2xl font-bold tracking-tight">Billing</h1>

        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Status</span>
            <span className="text-sm font-medium">
              {STATUS_LABELS[status]}
            </span>
          </div>

          {daysLeft !== null && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Trial ends</span>
              <span className="text-sm font-medium">
                {daysLeft === 0
                  ? "Today"
                  : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`}
              </span>
            </div>
          )}
        </div>

        <button
          onClick={handleManageBilling}
          disabled={loading}
          className="mt-6 w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? "Opening..." : "Manage Billing"}
        </button>

        <Link
          to="/"
          className="mt-3 block text-center text-sm font-medium text-muted-foreground hover:underline"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
