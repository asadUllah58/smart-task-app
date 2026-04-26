.PHONY: dev build stop logs clean ps shell-fe shell-be

# ── Development ───────────────────────────────────────────────────────────────
dev:
	docker compose up --build

dev-d:
	docker compose up --build -d

# ── Production ────────────────────────────────────────────────────────────────
build:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml build

prod:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# ── Lifecycle ────────────────────────────────────────────────────────────────
stop:
	docker compose down

clean:
	docker compose down -v --remove-orphans

ps:
	docker compose ps

logs:
	docker compose logs -f

logs-fe:
	docker compose logs -f frontend

logs-be:
	docker compose logs -f backend

logs-billing:
	docker compose logs -f billing

# ── Stripe ───────────────────────────────────────────────────────────────
stripe-listen:
	stripe listen --forward-to localhost:4001/webhooks/stripe

# ── E2E Tests ────────────────────────────────────────────────────────────
test-e2e:
	docker compose --profile e2e run --rm e2e

test-e2e-build:
	docker compose --profile e2e build e2e

# ── Shell access ─────────────────────────────────────────────────────────────
shell-fe:
	docker compose exec frontend sh

shell-be:
	docker compose exec backend sh

shell-billing:
	docker compose exec billing sh
