import { GraphQLError } from "graphql";
import type { AppContext } from "./index.js";

export function requireAuth(context: AppContext): number {
  if (!context.userId) {
    throw new GraphQLError("Not authenticated", {
      extensions: { code: "UNAUTHENTICATED" },
    });
  }
  return context.userId;
}
