# Smart Task App

Full-stack task management application with JWT authentication, per-user task scoping, and Stripe-based trial/subscription billing.

## Tech Stack

- **Backend:** Apollo Server 4 (standalone) + TypeScript + PostgreSQL (`pg`)
- **Billing:** Express + Stripe SDK — separate microservice sharing the same DB
- **Frontend:** React 18 + Vite + TypeScript + Apollo Client + Tailwind CSS
- **Auth:** JWT (jsonwebtoken) + bcryptjs — shared between backend and billing service
- **Payments:** Stripe (subscriptions with 14-day free trial)
- **State:** Zustand (UI state + auth state)
- **Drag & Drop:** `@hello-pangea/dnd` (kanban card reordering and cross-column moves)
- **Forms:** react-hook-form + yup validation
- **Infra:** Docker Compose (postgres:16, backend, billing, frontend)

## Architecture

```
Frontend (:3000 → Vite :5173)
  ├── /graphql          → Vite proxy → Backend Apollo (:4000)
  └── /api/billing/*    → Vite proxy → Billing Service (:4001)
      /webhooks/stripe  → Vite proxy → Billing Service (:4001)

Stripe Webhooks → Billing Service (:4001/webhooks/stripe)

Backend (:4000) and Billing (:4001) share:
  - Same PostgreSQL database (:5432)
  - Same JWT_SECRET (tokens issued by backend are valid in billing)
```

The billing service is a **separate microservice** — it does NOT modify the Apollo backend. The only change to the backend is a subscription guard (`requireActiveSubscription`) added to task resolvers. This design means:
- Backend stays a pure Apollo standalone server (no Express migration needed)
- Billing has its own Express app with REST endpoints + Stripe webhook handler
- Both services read/write the same `users` and `subscriptions` tables

## Project Structure

```
smart-task-app/
├── backend/src/
│   ├── index.ts                    # Server entry — loads schemas, merges resolvers, wires context
│   ├── context/
│   │   ├── index.ts                # AppContext type, buildContext() — JWT extraction from headers
│   │   ├── requireAuth.ts          # Auth guard — throws UNAUTHENTICATED if no userId
│   │   └── requireActiveSubscription.ts  # Subscription guard — throws PAYMENT_REQUIRED if not trialing/active
│   ├── datasources/
│   │   ├── db.ts                   # pg.Pool, initDb() — creates users + tasks + subscriptions tables
│   │   ├── users.ts                # findUserByEmail, findUserById, createUser
│   │   └── tasks.ts                # CRUD — all queries scoped by user_id
│   ├── resolvers/
│   │   ├── auth.ts                 # signup (hash+insert), login (compare+sign), me query
│   │   └── tasks.ts                # All resolvers call requireAuth + requireActiveSubscription
│   └── schema/
│       ├── auth.graphql            # User, AuthPayload, LoginInput, SignupInput, me/login/signup
│       └── tasks.graphql           # Task (includes position), enums, CreateTaskInput, UpdateTaskInput, TaskOrderInput, CRUD ops + reorderTasks
│
├── billing/src/                    # Separate microservice (Express + Stripe)
│   ├── index.ts                    # Express app — mounts webhook (raw body) then JSON routes
│   ├── middleware/
│   │   └── auth.ts                 # JWT verification — reads Bearer token, sets req.userId
│   ├── db.ts                       # pg.Pool queries — users lookup, subscription upsert
│   ├── stripe.ts                   # Stripe SDK helpers — customer, setupIntent, subscription, portal
│   └── routes/
│       ├── billing.ts              # REST endpoints: setup-intent, subscribe, subscription, portal-url
│       └── webhook.ts              # POST /webhooks/stripe — signature verification + event handling
│
├── frontend/src/
│   ├── main.tsx                    # ReactDOM entry
│   ├── app/
│   │   ├── App.tsx                 # ApolloProvider + BrowserRouter + AuthCheck + Routes
│   │   ├── DashboardLayout.tsx     # Nav bar (user name + logout) + kanban board + create form
│   │   └── globals.css             # Tailwind + CSS custom properties (light/dark)
│   ├── features/
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   │   ├── LoginPage.tsx       # Email/password form, links to signup
│   │   │   │   ├── SignupPage.tsx      # Name/email/password/confirm form, links to login
│   │   │   │   └── ProtectedRoute.tsx  # Redirects to /login if no token
│   │   │   ├── hooks/useAuth.ts        # useLogin, useSignup, useMe
│   │   │   └── store/useAuthStore.ts   # Zustand — token + user in localStorage
│   │   └── tasks/
│   │       ├── components/
│   │       │   ├── TaskBoard.tsx        # Kanban board — DragDropContext wrapper, groups tasks by status, handles onDragEnd (reorderTasks mutation with optimistic response)
│   │       │   ├── TaskColumn.tsx       # Droppable column — header with count + droppable card stack
│   │       │   ├── TaskCard.tsx         # Draggable card with status dropdown, delete, priority badge
│   │       │   └── CreateTaskForm.tsx   # Modal form (title, description, priority)
│   │       ├── hooks/useTasks.ts        # useTasks, useCreateTask, useUpdateTask, useDeleteTask, useReorderTasks
│   │       └── store/useTaskUIStore.ts  # Zustand — editingTaskId, createDialog
│   ├── components/FormFields/          # Reusable Input, Textarea, Select (react-hook-form)
│   ├── graphql/
│   │   ├── operations/
│   │   │   ├── auth.ts                 # LOGIN, SIGNUP, ME gql operations
│   │   │   └── tasks.ts               # GET_TASKS, GET_TASK, CREATE/UPDATE/DELETE_TASK, REORDER_TASKS (all task selection sets include `position`)
│   │   └── types.ts                    # Hand-written TS types mirroring GraphQL schema (Task.position, TaskOrderInput, ReorderTasks{Data,Vars})
│   └── lib/
│       ├── apollo.ts                   # ApolloClient with authLink (Bearer token) + httpLink
│       └── utils.ts                    # cn() — clsx + tailwind-merge
│
├── shared/codegen.yml              # GraphQL codegen config (not yet activated)
├── docker-compose.yml              # db (postgres:16), backend (:4000), billing (:4001), frontend (:3000→5173)
├── docker-compose.override.yml     # Dev volume mounts for hot-reload (backend, billing, frontend)
├── Makefile                        # dev, build, prod, stop, clean, logs, shell, stripe-listen commands
├── .env                            # POSTGRES_*, DATABASE_URL, PORT, JWT_SECRET, STRIPE_*, VITE_*
└── .env.example
```

## Running the App

```bash
make dev          # Start all services with Docker (builds images)
make dev-d        # Start detached
make logs         # Follow all logs
make logs-be      # Follow backend logs only
make logs-fe      # Follow frontend logs only
make logs-billing # Follow billing service logs only
make stop         # Stop containers
make clean        # Stop + remove volumes (resets DB)
make stripe-listen  # Forward Stripe webhooks to local billing service
```

**URLs:**
- Frontend: http://localhost:3000
- Backend GraphQL: http://localhost:4000
- Billing REST API: http://localhost:4001
- Billing Health: http://localhost:4001/health
- PostgreSQL: localhost:5432

## Database Schema

### `users` table
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PK | Auto-increment |
| email | TEXT UNIQUE NOT NULL | Login identifier |
| password | TEXT NOT NULL | bcrypt hashed |
| name | TEXT NOT NULL | Display name |
| stripe_customer_id | TEXT UNIQUE | Stripe customer reference — set when user first enters card |
| subscription_status | TEXT DEFAULT 'incomplete' | Denormalized status: `incomplete`, `trialing`, `active`, `past_due`, `canceled`, `unpaid` |
| trial_ends_at | TIMESTAMPTZ | When the 14-day trial expires |
| created_at | TIMESTAMPTZ | Default NOW() |

### `tasks` table
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PK | Auto-increment |
| title | TEXT NOT NULL | |
| description | TEXT | Nullable |
| status | TEXT | Default 'TODO'. Values: TODO, IN_PROGRESS, DONE |
| priority | TEXT | Default 'MEDIUM'. Values: LOW, MEDIUM, HIGH |
| position | INTEGER NOT NULL DEFAULT 0 | Order within `(user_id, status)` bucket — lower = higher in column. Added by migration; backfilled from `created_at` per (user_id, status) via `ROW_NUMBER()` |
| user_id | INTEGER FK→users(id) | Owner — all queries scoped by this |
| created_at | TIMESTAMPTZ | Default NOW() |
| updated_at | TIMESTAMPTZ | Default NOW() |

### `subscriptions` table
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PK | Auto-increment |
| user_id | INTEGER FK→users(id) ON DELETE CASCADE | Owner |
| stripe_subscription_id | TEXT UNIQUE NOT NULL | Stripe subscription reference |
| stripe_price_id | TEXT NOT NULL | Stripe price/plan ID |
| status | TEXT DEFAULT 'trialing' | Mirrors Stripe status |
| current_period_start | TIMESTAMPTZ | Current billing period start |
| current_period_end | TIMESTAMPTZ | Current billing period end / next charge date |
| trial_end | TIMESTAMPTZ | When trial ends (null if no trial) |
| cancel_at | TIMESTAMPTZ | Scheduled cancellation date (null if not canceling) |
| canceled_at | TIMESTAMPTZ | When user canceled (null if not canceled) |
| created_at | TIMESTAMPTZ | Default NOW() |
| updated_at | TIMESTAMPTZ | Default NOW() |

Tables are created/migrated automatically in `initDb()` on server startup (no migration framework). The billing columns on `users` and the `subscriptions` table are added via `DO $$ IF NOT EXISTS` migration blocks.

## Authentication Flow

1. **Signup:** `POST /graphql` → `signup` mutation → bcrypt hash → insert user → sign JWT (7d) → return `{ token, user }`
2. **Login:** `POST /graphql` → `login` mutation → find by email → bcrypt compare → sign JWT → return `{ token, user }`
3. **Token storage:** Frontend stores JWT + user object in `localStorage` via Zustand auth store
4. **Request auth:** Apollo `authLink` reads token from localStorage, attaches `Authorization: Bearer <token>` header
5. **Server context:** `buildContext()` extracts + verifies JWT from header, sets `context.userId`
6. **Route protection:** `ProtectedRoute` component redirects to `/login` if no token
7. **Task scoping:** All task datasource queries include `WHERE user_id = $N`
8. **Subscription gating:** All task resolvers call `requireActiveSubscription(userId)` — throws `PAYMENT_REQUIRED` (GraphQL error code) if `subscription_status` is not `trialing` or `active`
9. **Token validation:** On app load, `AuthCheck` fires `ME` query to validate stored token; clears on failure
10. **Logout:** Clears localStorage, resets Zustand store, calls `apolloClient.clearStore()`

## Billing & Subscription Flow

### How it works (backend complete, frontend not yet implemented)

1. **User signs up** via GraphQL `signup` mutation → gets JWT → `subscription_status` defaults to `incomplete`
2. **Frontend collects card** (NOT YET BUILT) → calls `POST /api/billing/setup-intent` → billing service creates a Stripe customer (if needed) and returns a `clientSecret` for Stripe Elements
3. **Frontend confirms card** via `stripe.confirmSetup()` using the clientSecret → card is saved to Stripe customer
4. **Frontend starts trial** → calls `POST /api/billing/subscribe` → billing service creates a Stripe subscription with `trial_period_days: 14` → upserts `subscriptions` row → updates `users.subscription_status` to `trialing` and sets `trial_ends_at`
5. **User uses the app** — task resolvers allow access because `subscription_status` is `trialing`
6. **Trial ends** → Stripe automatically charges the saved card → sends `customer.subscription.updated` webhook → billing service updates `subscription_status` to `active`
7. **Payment fails** → Stripe sends `invoice.payment_failed` webhook → billing service sets `subscription_status` to `past_due` → task resolvers block access with `PAYMENT_REQUIRED` error
8. **User manages billing** → frontend calls `GET /api/billing/portal-url` → redirects to Stripe Customer Portal (card updates, cancellation, invoice history)

### Billing REST API (billing service on :4001)

All endpoints except webhook require JWT in `Authorization: Bearer <token>` header. The billing service verifies JWTs using the same `JWT_SECRET` as the backend.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/billing/setup-intent` | JWT | Creates Stripe customer (if needed) + SetupIntent. Returns `{ clientSecret }` |
| POST | `/api/billing/subscribe` | JWT | Creates Stripe subscription with 14-day trial. Returns `{ subscription, status }` |
| GET | `/api/billing/subscription` | JWT | Returns current subscription + status. `{ subscription, status }` |
| GET | `/api/billing/portal-url` | JWT | Creates Stripe Customer Portal session. Returns `{ url }` |
| POST | `/webhooks/stripe` | Stripe signature | Receives Stripe webhook events. Uses raw body for signature verification |
| GET | `/health` | None | Health check. Returns `{ status: "ok" }` |

### Subscription statuses

| Status | Meaning | Task access |
|--------|---------|-------------|
| `incomplete` | User signed up but hasn't added card / started trial | Blocked |
| `trialing` | In 14-day free trial | Allowed |
| `active` | Trial ended, payment succeeded | Allowed |
| `past_due` | Payment failed, Stripe retrying | Blocked |
| `canceled` | User canceled subscription | Blocked |
| `unpaid` | All payment retries exhausted | Blocked |

### Webhook events handled

| Event | Action |
|-------|--------|
| `customer.subscription.created` | Upsert subscription record, update user status |
| `customer.subscription.updated` | Upsert subscription record, update user status (handles trial→active transition) |
| `customer.subscription.deleted` | Upsert subscription record, set user status to `canceled` |
| `invoice.payment_succeeded` | Set user status to `active` |
| `invoice.payment_failed` | Set user status to `past_due` |

### Stripe integration details

- **Stripe SDK:** `stripe` npm package in billing service
- **Customer creation:** On first `setup-intent` call, creates Stripe customer with `metadata: { userId }` and saves `stripe_customer_id` to users table
- **SetupIntent:** Used to collect card without charging — `usage: "off_session"` allows future automatic charges
- **Subscription:** Created with `trial_period_days: 14` and `payment_behavior: "default_incomplete"`
- **Billing Portal:** Stripe-hosted page for card management, cancellation, and invoice history — no custom UI needed
- **Webhook verification:** Uses `stripe.webhooks.constructEvent()` with raw body + signature header + `STRIPE_WEBHOOK_SECRET`
- **Webhook route ordering:** Mounted BEFORE `express.json()` middleware in `billing/src/index.ts` because Stripe requires the raw request body for signature verification

## Frontend Billing (NOT YET IMPLEMENTED)

The backend billing service is complete. The frontend still needs:

1. **Stripe Elements integration** — `@stripe/stripe-js` + `@stripe/react-stripe-js` packages
2. **Payment form** — Collects card via `<PaymentElement>`, calls setup-intent + subscribe endpoints
3. **Two-step signup flow** — After signup, redirect to `/setup-billing` page instead of dashboard
4. **Billing API client** — Simple `fetch` wrapper for the 4 REST endpoints (NOT Apollo — billing is REST, not GraphQL)
5. **Billing Zustand store** — Track `subscriptionStatus` + `trialEndsAt` in client state
6. **Trial banner** — Show "X days left in trial" on dashboard when status is `trialing`
7. **Subscription gate** — Block dashboard access when status is not `trialing`/`active`, show resubscribe prompt
8. **Billing page** — Show subscription status + "Manage Billing" button that opens Stripe Customer Portal
9. **New routes** — `/setup-billing` (post-signup card collection), `/billing` (subscription management)
10. **AuthCheck update** — After ME query succeeds, also fetch `GET /api/billing/subscription` and populate billing store

The Vite proxy is already configured:
- `/api/billing/*` → `http://billing:4001`
- `/webhooks/stripe` → `http://billing:4001`

The frontend env var is already set: `VITE_STRIPE_PUBLISHABLE_KEY=${STRIPE_PUBLISHABLE_KEY}`

## Frontend Routes

| Path | Component | Auth |
|------|-----------|------|
| `/login` | LoginPage | Public |
| `/signup` | SignupPage | Public |
| `/` | DashboardLayout (via ProtectedRoute) | Protected |
| `/setup-billing` | SetupBillingPage (NOT YET BUILT) | Protected |
| `/billing` | BillingPage (NOT YET BUILT) | Protected |
| `*` | Redirects to `/` | — |

## GraphQL API

### Queries
- `tasks(status: TaskStatus): [Task!]!` — requires auth + active subscription, scoped by user
- `task(id: ID!): Task` — requires auth + active subscription, scoped by user
- `me: User` — returns current user or null

### Mutations
- `createTask(input: CreateTaskInput!): Task!` — requires auth + active subscription. New task appended to bottom of its status column (`position = MAX(position)+1` within `(user_id, status)`)
- `updateTask(id: ID!, input: UpdateTaskInput!): Task!` — requires auth + active subscription
- `deleteTask(id: ID!): Boolean!` — requires auth + active subscription
- `reorderTasks(input: [TaskOrderInput!]!): [Task!]!` — requires auth + active subscription. Accepts an array of `{id, status, position}` and applies all updates in a single DB transaction. Used by the kanban drag-and-drop for both intra-column reordering and cross-column moves (the `status` field in each item doubles as the move target)
- `signup(input: SignupInput!): AuthPayload!` — public
- `login(input: LoginInput!): AuthPayload!` — public

**Note:** All task queries/mutations now return a `PAYMENT_REQUIRED` GraphQL error if the user's `subscription_status` is not `trialing` or `active`. The frontend should catch this error code and redirect to the billing/resubscribe page.

## Environment Variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `POSTGRES_USER` | docker-compose | DB user |
| `POSTGRES_PASSWORD` | docker-compose | DB password |
| `POSTGRES_DB` | docker-compose | DB name |
| `DATABASE_URL` | backend + billing | PostgreSQL connection string (both services share it) |
| `NODE_ENV` | backend | development/production |
| `PORT` | backend (4000), billing (4001) | Server port |
| `JWT_SECRET` | backend + billing | JWT signing/verification secret (must be the same) |
| `STRIPE_SECRET_KEY` | billing | Stripe API secret key (`sk_test_...` or `sk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | billing | Webhook signature verification (`whsec_...`) |
| `STRIPE_PRICE_ID` | billing | Stripe price/plan ID (`price_...`) |
| `STRIPE_PUBLISHABLE_KEY` | .env (used by frontend) | Stripe publishable key (`pk_test_...`) |
| `VITE_GRAPHQL_URL` | frontend | GraphQL endpoint (empty in dev — uses Vite proxy) |
| `VITE_STRIPE_PUBLISHABLE_KEY` | frontend | Passed to Stripe Elements for card collection |

## Key Patterns

- **Microservice billing:** Billing is a separate Express service, not part of the Apollo backend — avoids refactoring the existing server
- **Shared database:** Both backend and billing read/write the same PostgreSQL — `users.subscription_status` is a denormalized field updated by webhooks and read by the backend's subscription guard
- **Shared JWT:** Both services use the same `JWT_SECRET` — tokens issued by the backend's signup/login are valid in the billing service's auth middleware
- **Feature-based structure:** `features/auth/`, `features/tasks/` — each with components, hooks, store
- **Kanban board layout:** Tasks displayed in 3 columns (To Do, In Progress, Done) sorted by `position ASC, createdAt ASC`; status can be changed via the dropdown on each card OR by dragging the card to another column
- **Drag & drop (`@hello-pangea/dnd`):** `TaskBoard` wraps columns in a `DragDropContext`; each `TaskColumn` is a `Droppable` keyed by `TaskStatus`; each `TaskCard` is a `Draggable`. On drop, `onDragEnd` splices the moved card into the destination list, renumbers `position` for both affected columns (0..n-1), and fires a single `reorderTasks` mutation with an `optimisticResponse` so the UI updates instantly. Apollo normalizes by `id`, so updating each Task's `{status, position}` via the mutation response automatically re-buckets and re-sorts tasks in the `TaskBoard.grouped` memo. **Gotcha:** the moved card must be spliced into the destination list with its *original* status — the diff-against-column-status check in the loop is what flags it as needing a server update. Pre-mutating its status causes the moved task to be silently dropped from the mutation input, which makes the optimistic update roll back when the server response arrives.
- **Zustand for UI state:** Separate stores for auth and task UI concerns
- **Apollo Client `cache-and-network`:** Shows cached data immediately, refetches in background
- **Mutations auto-refetch:** `createTask`, `updateTask`, `deleteTask` use `refetchQueries: [{ query: GET_TASKS }]`. `reorderTasks` does NOT refetch — it relies on the `optimisticResponse` + the server's mutation response (both partial Task objects with `{id, status, position, updatedAt}`) merging into the normalized cache
- **Form validation:** yup schemas with react-hook-form + FormProvider pattern
- **Dynamic SQL updates:** `updateTask` builds SET clause from only the provided fields
- **Snake-to-camel mapping:** `toGraphQL()` functions in datasources convert DB rows

## Known Notes

- `tsc --noEmit` on backend shows a pre-existing `import.meta` error (works fine with `tsx` at runtime)
- `tsc --noEmit` on frontend shows a pre-existing `import.meta.env` error (missing `vite-env.d.ts` reference — Vite handles it at build time)
- GraphQL codegen (`shared/codegen.yml`) is configured but not yet activated — types are hand-written
- No refresh token mechanism — JWT expires after 7 days, user must re-login
- Frontend billing UI is not yet implemented — only the backend billing service exists
- Stripe test card for development: `4242 4242 4242 4242` (any future exp, any CVC)
- Stripe decline test card: `4000 0000 0000 0002`
- Local webhook testing requires Stripe CLI: `make stripe-listen`
