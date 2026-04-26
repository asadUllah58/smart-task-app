import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { GraphQLError } from "graphql";
import {
  findUserByEmail,
  findUserById,
  createUser,
} from "../datasources/users.js";
import type { AppContext } from "../context/index.js";
import { JWT_SECRET } from "../context/index.js";

function signToken(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
}

export const authResolvers = {
  Query: {
    me: (_: unknown, __: unknown, context: AppContext) => {
      if (!context.userId) return null;
      return findUserById(context.userId);
    },
  },

  Mutation: {
    signup: async (
      _: unknown,
      args: { input: { email: string; password: string; name: string } }
    ) => {
      const { email, password, name } = args.input;

      const existing = await findUserByEmail(email);
      if (existing) {
        throw new GraphQLError("Email already in use", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const { row, graphql: user } = await createUser(
        email,
        hashedPassword,
        name
      );

      const token = signToken(row.id);
      return { token, user };
    },

    login: async (
      _: unknown,
      args: { input: { email: string; password: string } }
    ) => {
      const { email, password } = args.input;

      const user = await findUserByEmail(email);
      if (!user) {
        throw new GraphQLError("Invalid email or password", {
          extensions: { code: "UNAUTHENTICATED" },
        });
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        throw new GraphQLError("Invalid email or password", {
          extensions: { code: "UNAUTHENTICATED" },
        });
      }

      const token = signToken(user.id);
      return {
        token,
        user: {
          id: String(user.id),
          email: user.email,
          name: user.name,
          createdAt: user.created_at.toISOString(),
        },
      };
    },
  },
};
