const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface SetupIntentResponse {
  clientSecret: string;
}

export interface SubscribeResponse {
  subscription: {
    id: string;
    status: string;
    trialEnd: string | null;
  };
  status: string;
}

export interface SubscriptionResponse {
  subscription: {
    id: string;
    status: string;
    currentPeriodEnd: string;
    trialEnd: string | null;
    cancelAt: string | null;
  } | null;
  status: string;
}

export interface PortalUrlResponse {
  url: string;
}

export async function createSetupIntent(): Promise<SetupIntentResponse> {
  const res = await fetch("/api/billing/setup-intent", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function subscribe(): Promise<SubscribeResponse> {
  const res = await fetch("/api/billing/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getSubscription(): Promise<SubscriptionResponse> {
  const res = await fetch("/api/billing/subscription", {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getPortalUrl(): Promise<PortalUrlResponse> {
  const res = await fetch("/api/billing/portal-url", {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
