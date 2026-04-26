import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function initDb(): Promise<void> {
  // Users table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id          SERIAL PRIMARY KEY,
      email       TEXT NOT NULL UNIQUE,
      password    TEXT NOT NULL,
      name        TEXT NOT NULL,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Tasks table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id          SERIAL PRIMARY KEY,
      title       TEXT NOT NULL,
      description TEXT,
      status      TEXT NOT NULL DEFAULT 'TODO',
      priority    TEXT NOT NULL DEFAULT 'MEDIUM',
      user_id     INTEGER REFERENCES users(id),
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Migration: add user_id column if it doesn't exist (for existing DBs)
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'tasks' AND column_name = 'user_id'
      ) THEN
        ALTER TABLE tasks ADD COLUMN user_id INTEGER REFERENCES users(id);
      END IF;
    END $$;
  `);

  // Migration: add position column for drag-and-drop ordering, backfill by created_at
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'tasks' AND column_name = 'position'
      ) THEN
        ALTER TABLE tasks ADD COLUMN position INTEGER NOT NULL DEFAULT 0;

        UPDATE tasks t
        SET position = sub.rn - 1
        FROM (
          SELECT id,
                 ROW_NUMBER() OVER (
                   PARTITION BY user_id, status
                   ORDER BY created_at ASC, id ASC
                 ) AS rn
          FROM tasks
        ) sub
        WHERE t.id = sub.id;
      END IF;
    END $$;
  `);

  // Migration: add Stripe/billing columns to users table
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'stripe_customer_id'
      ) THEN
        ALTER TABLE users ADD COLUMN stripe_customer_id TEXT UNIQUE;
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'subscription_status'
      ) THEN
        ALTER TABLE users ADD COLUMN subscription_status TEXT NOT NULL DEFAULT 'incomplete';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'trial_ends_at'
      ) THEN
        ALTER TABLE users ADD COLUMN trial_ends_at TIMESTAMPTZ;
      END IF;
    END $$;
  `);

  // Subscriptions table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id                      SERIAL PRIMARY KEY,
      user_id                 INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      stripe_subscription_id  TEXT NOT NULL UNIQUE,
      stripe_price_id         TEXT NOT NULL,
      status                  TEXT NOT NULL DEFAULT 'trialing',
      current_period_start    TIMESTAMPTZ,
      current_period_end      TIMESTAMPTZ,
      trial_end               TIMESTAMPTZ,
      cancel_at               TIMESTAMPTZ,
      canceled_at             TIMESTAMPTZ,
      created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export { pool };
