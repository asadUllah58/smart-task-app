# Smart Task App

A full-stack task management application with user authentication. Built with Apollo Server, React, PostgreSQL, and Docker.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Node.js 22+](https://nodejs.org/) (only needed for local development without Docker)
- [Make](https://www.gnu.org/software/make/) (optional, for shortcut commands)

## Quick Start

### 1. Clone the repository

```bash
git clone <repo-url>
cd smart-task-app
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

The defaults work out of the box for local development. For production, update `JWT_SECRET` to a strong random value.

### 3. Start the app

```bash
make dev
```

Or without Make:

```bash
docker compose up --build
```

This starts three services:

| Service | URL | Description |
|---------|-----|-------------|
| Frontend | http://localhost:3000 | React app |
| Backend | http://localhost:4000 | GraphQL API |
| PostgreSQL | localhost:5432 | Database |

### 4. Use the app

1. Open http://localhost:3000
2. You'll be redirected to the login page
3. Click "Sign up" to create an account
4. Start creating and managing your tasks

## Development

### Running in the background

```bash
make dev-d        # Start detached
make logs         # Follow all service logs
make logs-be      # Follow backend logs only
make logs-fe      # Follow frontend logs only
```

### Hot reload

Source code is volume-mounted into containers via `docker-compose.override.yml`. Changes to files in `backend/src/` and `frontend/src/` are picked up automatically — no restart needed.

### Shell access

```bash
make shell-be     # Shell into the backend container
make shell-fe     # Shell into the frontend container
```

### Stopping the app

```bash
make stop         # Stop containers (preserves data)
make clean        # Stop containers and delete database volume
```

### Running without Docker

If you prefer running services directly:

**Terminal 1 — Database:**

Start a PostgreSQL instance on port 5432 (or use an existing one).

**Terminal 2 — Backend:**

```bash
cd backend
npm install
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/smart_tasks \
JWT_SECRET=dev-secret \
npm run dev
```

**Terminal 3 — Frontend:**

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on http://localhost:5173 and proxies `/graphql` requests to the backend at `http://localhost:4000` via Vite's dev server proxy. When running without Docker, update the proxy target in `frontend/vite.config.ts` from `http://backend:4000` to `http://localhost:4000`.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `POSTGRES_USER` | `postgres` | Database user |
| `POSTGRES_PASSWORD` | `postgres` | Database password |
| `POSTGRES_DB` | `smart_tasks` | Database name |
| `DATABASE_URL` | `postgresql://postgres:postgres@db:5432/smart_tasks` | Full connection string |
| `PORT` | `4000` | Backend server port |
| `JWT_SECRET` | `dev-secret-change-in-production` | Secret for signing JWT tokens |
| `VITE_GRAPHQL_URL` | _(empty)_ | GraphQL endpoint. Leave empty in dev (uses Vite proxy) |

## Available Make Commands

| Command | Description |
|---------|-------------|
| `make dev` | Start all services with build |
| `make dev-d` | Start all services detached |
| `make stop` | Stop running containers |
| `make clean` | Stop containers and remove volumes |
| `make ps` | List running services |
| `make logs` | Follow logs for all services |
| `make logs-fe` | Follow frontend logs |
| `make logs-be` | Follow backend logs |
| `make shell-fe` | Open shell in frontend container |
| `make shell-be` | Open shell in backend container |
| `make build` | Build production images |
| `make prod` | Start production containers |

## Project Structure

```
smart-task-app/
├── backend/                # Apollo Server GraphQL API
│   └── src/
│       ├── index.ts            # Server entry point
│       ├── context/            # Auth context (JWT extraction)
│       ├── datasources/        # Database queries (users, tasks)
│       ├── resolvers/          # GraphQL resolvers (auth, tasks)
│       └── schema/             # GraphQL schema files (.graphql)
│
├── frontend/               # React + Vite SPA
│   └── src/
│       ├── app/                # App root, routing, layout
│       ├── features/
│       │   ├── auth/           # Login, signup, auth state
│       │   └── tasks/          # Task list, card, create form
│       ├── components/         # Shared form field components
│       ├── graphql/            # Operations and TypeScript types
│       └── lib/                # Apollo client, utilities
│
├── shared/                 # Shared config (GraphQL codegen)
├── docker-compose.yml      # Service definitions
├── docker-compose.override.yml  # Dev volume mounts
├── Makefile                # Shortcut commands
└── .env.example            # Environment template
```

## GraphQL API

The API is available at http://localhost:4000 with Apollo's built-in sandbox.

### Public operations

- `mutation signup(input: SignupInput!): AuthPayload!`
- `mutation login(input: LoginInput!): AuthPayload!`

### Authenticated operations (require `Authorization: Bearer <token>` header)

- `query me: User`
- `query tasks(status: TaskStatus): [Task!]!`
- `query task(id: ID!): Task`
- `mutation createTask(input: CreateTaskInput!): Task!`
- `mutation updateTask(id: ID!, input: UpdateTaskInput!): Task!`
- `mutation deleteTask(id: ID!): Boolean!`
