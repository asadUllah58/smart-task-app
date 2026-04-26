import { pool } from "./db.js";

export interface TaskRow {
  id: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  position: number;
  user_id: number;
  created_at: Date;
  updated_at: Date;
}

function toGraphQL(row: TaskRow) {
  return {
    id: String(row.id),
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    position: row.position,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function getTasks(status: string | undefined, userId: number) {
  const { rows } = status
    ? await pool.query<TaskRow>(
        "SELECT * FROM tasks WHERE status = $1 AND user_id = $2 ORDER BY position ASC, created_at ASC",
        [status, userId]
      )
    : await pool.query<TaskRow>(
        "SELECT * FROM tasks WHERE user_id = $1 ORDER BY position ASC, created_at ASC",
        [userId]
      );

  return rows.map(toGraphQL);
}

export async function getTaskById(id: string, userId: number) {
  const { rows } = await pool.query<TaskRow>(
    "SELECT * FROM tasks WHERE id = $1 AND user_id = $2",
    [id, userId]
  );
  return rows[0] ? toGraphQL(rows[0]) : null;
}

export async function createTask(
  input: {
    title: string;
    description?: string | null;
    status?: string;
    priority?: string;
  },
  userId: number
) {
  const status = input.status ?? "TODO";

  const { rows } = await pool.query<TaskRow>(
    `INSERT INTO tasks (title, description, status, priority, user_id, position)
     VALUES (
       $1, $2, $3, $4, $5,
       COALESCE((SELECT MAX(position) + 1 FROM tasks WHERE user_id = $5 AND status = $3), 0)
     )
     RETURNING *`,
    [
      input.title,
      input.description ?? null,
      status,
      input.priority ?? "MEDIUM",
      userId,
    ]
  );
  return toGraphQL(rows[0]);
}

export async function updateTask(
  id: string,
  input: {
    title?: string | null;
    description?: string | null;
    status?: string | null;
    priority?: string | null;
  },
  userId: number
) {
  // Build SET clause dynamically from provided fields
  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (input.title != null) {
    fields.push(`title = $${idx++}`);
    values.push(input.title);
  }
  if (input.description !== undefined) {
    fields.push(`description = $${idx++}`);
    values.push(input.description);
  }
  if (input.status != null) {
    fields.push(`status = $${idx++}`);
    values.push(input.status);
  }
  if (input.priority != null) {
    fields.push(`priority = $${idx++}`);
    values.push(input.priority);
  }

  if (fields.length === 0) {
    return getTaskById(id, userId);
  }

  fields.push(`updated_at = NOW()`);
  values.push(id, userId);

  const { rows } = await pool.query<TaskRow>(
    `UPDATE tasks SET ${fields.join(", ")} WHERE id = $${idx++} AND user_id = $${idx} RETURNING *`,
    values
  );
  return rows[0] ? toGraphQL(rows[0]) : null;
}

export async function deleteTask(id: string, userId: number): Promise<boolean> {
  const { rowCount } = await pool.query(
    "DELETE FROM tasks WHERE id = $1 AND user_id = $2",
    [id, userId]
  );
  return (rowCount ?? 0) > 0;
}

export interface TaskOrderInput {
  id: string;
  status: string;
  position: number;
}

export async function reorderTasks(
  items: TaskOrderInput[],
  userId: number
) {
  if (items.length === 0) return [];

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const item of items) {
      await client.query(
        `UPDATE tasks
         SET status = $1, position = $2, updated_at = NOW()
         WHERE id = $3 AND user_id = $4`,
        [item.status, item.position, item.id, userId]
      );
    }

    const ids = items.map((i) => i.id);
    const { rows } = await client.query<TaskRow>(
      `SELECT * FROM tasks WHERE id = ANY($1::int[]) AND user_id = $2`,
      [ids, userId]
    );

    await client.query("COMMIT");
    return rows.map(toGraphQL);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
