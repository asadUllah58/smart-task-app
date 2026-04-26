import { create } from "zustand";
import { getSubscription } from "@/lib/billing-api";

export enum SubscriptionStatus {
  INCOMPLETE = "incomplete",
  TRIALING = "trialing",
  ACTIVE = "active",
  PAST_DUE = "past_due",
  CANCELED = "canceled",
  UNPAID = "unpaid",
}

interface BillingState {
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: string | null;
  isLoading: boolean;

  fetchSubscription: () => Promise<void>;
  setStatus: (status: SubscriptionStatus, trialEndsAt?: string | null) => void;
  reset: () => void;
}

export const useBillingStore = create<BillingState>((set) => ({
  subscriptionStatus: SubscriptionStatus.INCOMPLETE,
  trialEndsAt: null,
  isLoading: false,

  fetchSubscription: async () => {
    set({ isLoading: true });
    try {
      const data = await getSubscription();
      set({
        subscriptionStatus:
          (data.status as SubscriptionStatus) || SubscriptionStatus.INCOMPLETE,
        trialEndsAt: data.subscription?.trialEnd ?? null,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  setStatus: (status, trialEndsAt) => {
    set({
      subscriptionStatus: status,
      ...(trialEndsAt !== undefined ? { trialEndsAt } : {}),
    });
  },

  reset: () => {
    set({
      subscriptionStatus: SubscriptionStatus.INCOMPLETE,
      trialEndsAt: null,
      isLoading: false,
    });
  },
}));
