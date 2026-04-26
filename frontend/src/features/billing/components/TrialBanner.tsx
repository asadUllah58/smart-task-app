import { Link } from "react-router-dom";
import { useBillingStore, SubscriptionStatus } from "../store/useBillingStore";

export function TrialBanner() {
  const status = useBillingStore((s) => s.subscriptionStatus);
  const trialEndsAt = useBillingStore((s) => s.trialEndsAt);

  if (status !== SubscriptionStatus.TRIALING || !trialEndsAt) return null;

  const daysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    ),
  );

  return (
    <div className="border-b bg-primary/5 px-4 py-2 text-center text-sm text-primary">
      {daysLeft === 0
        ? "Your free trial ends today."
        : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left in your free trial.`}{" "}
      <Link to="/billing" className="font-medium underline hover:no-underline">
        Manage billing
      </Link>
    </div>
  );
}
