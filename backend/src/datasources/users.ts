import { pool } from "./db.js";

export interface UserRow {
  id: number;
  email: string;
  password: string;
  name: string;
  created_at: Date;
}

function toGraphQL(row: UserRow) {
  return {
    id: String(row.id),
    email: row.email,
    name: row.name,
    createdAt: row.created_at.toISOString(),
  };
}

export async function findUserByEmail(email: string) {
  const { rows } = await pool.query<UserRow>(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );
  return rows[0] ?? null;
}

export async function findUserById(id: number) {
  const { rows } = await pool.query<UserRow>(
    "SELECT * FROM users WHERE id = $1",
    [id]
  );
  return rows[0] ? toGraphQL(rows[0]) : null;
}

export async function createUser(
  email: string,
  hashedPassword: string,
  name: string
) {
  const { rows } = await pool.query<UserRow>(
    `INSERT INTO users (email, password, name) VALUES ($1, $2, $3) RETURNING *`,
    [email, hashedPassword, name]
  );
  return { row: rows[0], graphql: toGraphQL(rows[0]) };
}
