import { useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { createSetupIntent } from "@/lib/billing-api";
import { PaymentForm } from "./PaymentForm";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

export function SetupBillingPage() {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    createSetupIntent()
      .then((data) => setClientSecret(data.clientSecret))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to initialize payment setup."),
      );
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-lg border bg-card p-6 shadow-lg">
        <h1 className="text-2xl font-bold tracking-tight">
          Start your free trial
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add a payment method to begin your 14-day free trial. You won't be
          charged until the trial ends.
        </p>

        {error && (
          <div className="mt-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="mt-6">
          {clientSecret ? (
            <Elements
              stripe={stripePromise}
              options={{ clientSecret, appearance: { theme: "stripe" } }}
            >
              <PaymentForm />
            </Elements>
          ) : !error ? (
            <p className="text-sm text-muted-foreground">Loading payment form...</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
