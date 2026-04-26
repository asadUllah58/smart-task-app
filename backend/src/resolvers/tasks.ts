import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  reorderTasks,
  type TaskOrderInput,
} from "../datasources/tasks.js";
import { requireAuth } from "../context/requireAuth.js";
import { requireActiveSubscription } from "../context/requireActiveSubscription.js";
import type { AppContext } from "../context/index.js";

export const taskResolvers = {
  Query: {
    tasks: async (_: unknown, args: { status?: string }, context: AppContext) => {
      const userId = requireAuth(context);
      await requireActiveSubscription(userId);
      return getTasks(args.status, userId);
    },
    task: async (_: unknown, args: { id: string }, context: AppContext) => {
      const userId = requireAuth(context);
      await requireActiveSubscription(userId);
      return getTaskById(args.id, userId);
    },
  },

  Mutation: {
    createTask: async (
      _: unknown,
      args: {
        input: {
          title: string;
          description?: string | null;
          status?: string;
          priority?: string;
        };
      },
      context: AppContext
    ) => {
      const userId = requireAuth(context);
      await requireActiveSubscription(userId);
      return createTask(args.input, userId);
    },

    updateTask: async (
      _: unknown,
      args: {
        id: string;
        input: {
          title?: string | null;
          description?: string | null;
          status?: string | null;
          priority?: string | null;
        };
      },
      context: AppContext
    ) => {
      const userId = requireAuth(context);
      await requireActiveSubscription(userId);
      return updateTask(args.id, args.input, userId);
    },

    deleteTask: async (_: unknown, args: { id: string }, context: AppContext) => {
      const userId = requireAuth(context);
      await requireActiveSubscription(userId);
      return deleteTask(args.id, userId);
    },

    reorderTasks: async (
      _: unknown,
      args: { input: TaskOrderInput[] },
      context: AppContext
    ) => {
      const userId = requireAuth(context);
      await requireActiveSubscription(userId);
      return reorderTasks(args.input, userId);
    },
  },
};
