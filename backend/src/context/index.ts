import jwt from "jsonwebtoken";
import type { IncomingMessage } from "http";

export interface AppContext {
  userId: number | null;
}

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

export { JWT_SECRET };

export async function buildContext({
  req,
}: {
  req: IncomingMessage;
}): Promise<AppContext> {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) return { userId: null };

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number };
    return { userId: payload.userId };
  } catch {
    return { userId: null };
  }
}
