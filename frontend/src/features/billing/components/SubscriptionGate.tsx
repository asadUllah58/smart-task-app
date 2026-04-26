import { Navigate } from "react-router-dom";
import { useBillingStore, SubscriptionStatus } from "../store/useBillingStore";
import { getPortalUrl } from "@/lib/billing-api";
import { useState } from "react";

const ALLOWED_STATUSES = [SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE];

export function SubscriptionGate({ children }: { children: React.ReactNode }) {
  const status = useBillingStore((s) => s.subscriptionStatus);
  const isLoading = useBillingStore((s) => s.isLoading);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (status === SubscriptionStatus.INCOMPLETE) {
    return <Navigate to="/setup-billing" replace />;
  }

  if (!ALLOWED_STATUSES.includes(status)) {
    return <ResubscribePrompt status={status} />;
  }

  return <>{children}</>;
}

function ResubscribePrompt({ status }: { status: SubscriptionStatus }) {
  const [loading, setLoading] = useState(false);

  const handleManageBilling = async () => {
    setLoading(true);
    try {
      const { url } = await getPortalUrl();
      window.open(url, "_blank");
    } catch {
      // fallback — stay on page
    } finally {
      setLoading(false);
    }
  };

  const statusLabels: Record<string, string> = {
    [SubscriptionStatus.PAST_DUE]: "Your payment has failed.",
    [SubscriptionStatus.CANCELED]: "Your subscription has been canceled.",
    [SubscriptionStatus.UNPAID]: "Your subscription is unpaid.",
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 text-center shadow-lg">
        <h2 className="text-xl font-bold tracking-tight">
          Subscription inactive
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {statusLabels[status] || "Your subscription is not active."}{" "}
          Please update your billing to continue using the app.
        </p>
        <button
          onClick={handleManageBilling}
          disabled={loading}
          className="mt-6 w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? "Opening..." : "Manage Billing"}
        </button>
      </div>
    </div>
  );
}
