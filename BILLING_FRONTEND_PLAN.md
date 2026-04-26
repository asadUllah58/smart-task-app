# Frontend Billing & Subscription Implementation Plan

## Phase 1: Foundation

### 1. Install Stripe packages
```bash
npm install @stripe/stripe-js @stripe/react-stripe-js
```
in the frontend directory.

### 2. Create billing API client
A simple `fetch` wrapper in `frontend/src/lib/billing-api.ts` for the 4 REST endpoints:
- `POST /api/billing/setup-intent` → returns `{ clientSecret }`
- `POST /api/billing/subscribe` → returns `{ subscription, status }`
- `GET /api/billing/subscription` → returns `{ subscription, status }`
- `GET /api/billing/portal-url` → returns `{ url }`

Each call attaches the JWT from the auth store as `Authorization: Bearer <token>`.

### 3. Create billing Zustand store
`frontend/src/features/billing/store/useBillingStore.ts` — tracks:
- `subscriptionStatus` (`incomplete | trialing | active | past_due | canceled | unpaid`)
- `trialEndsAt` (date string or null)
- `isLoading` flag
- Actions: `fetchSubscription()`, `setStatus()`, `reset()`

---

## Phase 2: Setup Billing Page (post-signup card collection)

### 4. Create `SetupBillingPage` component
`frontend/src/features/billing/components/SetupBillingPage.tsx`
- Wraps content in Stripe's `<Elements>` provider using `loadStripe(VITE_STRIPE_PUBLISHABLE_KEY)`
- Contains a `<PaymentForm>` child component

### 5. Create `PaymentForm` component
`frontend/src/features/billing/components/PaymentForm.tsx`
- Renders `<PaymentElement>` from `@stripe/react-stripe-js`
- On mount: calls `POST /api/billing/setup-intent` to get `clientSecret`, passes it to `<Elements>`
- On submit:
  1. Calls `stripe.confirmSetup()` with the clientSecret
  2. On success, calls `POST /api/billing/subscribe` to start the 14-day trial
  3. Updates billing store with `trialing` status
  4. Redirects to `/` (dashboard)

### 6. Wire up the route
Add `/setup-billing` route in `frontend/src/app/App.tsx` — protected, renders `SetupBillingPage`.

---

## Phase 3: Signup Flow Update

### 7. Modify signup redirect
In the signup hook/page, after successful signup → redirect to `/setup-billing` instead of `/` (dashboard). This forces new users through card collection before they can use the app.

---

## Phase 4: Subscription Gating

### 8. Update `AuthCheck` to fetch billing status
After the `ME` query succeeds in `frontend/src/app/App.tsx`, also call `GET /api/billing/subscription` and populate the billing store. This runs on every app load.

### 9. Create subscription gate component
`frontend/src/features/billing/components/SubscriptionGate.tsx`
- Wraps the dashboard route
- If `subscriptionStatus` is `incomplete` → redirect to `/setup-billing`
- If `subscriptionStatus` is `past_due | canceled | unpaid` → show a "resubscribe" prompt with link to billing portal
- If `trialing | active` → render children (dashboard)

### 10. Handle `PAYMENT_REQUIRED` GraphQL errors
Add an Apollo Link (or error handler in the existing setup) that catches errors with code `PAYMENT_REQUIRED` and redirects to `/setup-billing` or shows the resubscribe prompt.

---

## Phase 5: Trial Banner

### 11. Add trial banner to dashboard
In `frontend/src/app/DashboardLayout.tsx`:
- Read `subscriptionStatus` and `trialEndsAt` from billing store
- If `trialing`, show a banner: **"X days left in your free trial"** with a link to `/billing`
- Calculate days remaining from `trialEndsAt`

---

## Phase 6: Billing Management Page

### 12. Create `BillingPage` component
`frontend/src/features/billing/components/BillingPage.tsx`
- Shows current subscription status (trialing/active/etc.)
- If trialing: shows trial end date
- "Manage Billing" button → calls `GET /api/billing/portal-url` → opens the returned Stripe Customer Portal URL in a new tab
- Wire up as `/billing` route in `App.tsx`

### 13. Add billing link to nav
In `frontend/src/app/DashboardLayout.tsx`, add a "Billing" link in the nav bar next to logout.

---

## Phase 7: Cleanup & Edge Cases

### 14. Handle logout
Reset billing store on logout (alongside auth store reset).

### 15. Handle expired trial during session
If a user's trial expires while they're using the app, the next GraphQL call will return `PAYMENT_REQUIRED`. The Apollo error handler from step 10 catches this and shows the resubscribe prompt.

---

## File Structure

```
frontend/src/features/billing/
├── components/
│   ├── SetupBillingPage.tsx    # Post-signup card collection
│   ├── PaymentForm.tsx         # Stripe Elements form
│   ├── BillingPage.tsx         # Subscription management
│   ├── SubscriptionGate.tsx    # Blocks dashboard if not trialing/active
│   └── TrialBanner.tsx         # "X days left" banner
├── store/
│   └── useBillingStore.ts      # Zustand store
└── hooks/
    └── useBilling.ts           # Hook wrapping billing API calls
```

---

## Implementation Order

Build in this exact order: **1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13 → 14 → 15** — each step builds on the previous. The critical path is Phases 1–4 (foundation + setup page + signup redirect + gating). Phases 5–7 are polish.
