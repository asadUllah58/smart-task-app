import { useQuery, useMutation } from "@apollo/client";
import {
  GET_TASKS,
  CREATE_TASK,
  UPDATE_TASK,
  DELETE_TASK,
  REORDER_TASKS,
} from "@/graphql/operations/tasks";
import type {
  GetTasksData,
  GetTasksVars,
  CreateTaskData,
  CreateTaskVars,
  UpdateTaskData,
  UpdateTaskVars,
  DeleteTaskData,
  DeleteTaskVars,
  ReorderTasksData,
  ReorderTasksVars,
  TaskStatus,
} from "@/graphql/types";

export function useTasks(status?: TaskStatus | null) {
  return useQuery<GetTasksData, GetTasksVars>(GET_TASKS, {
    variables: { status: status ?? undefined },
  });
}

export function useCreateTask() {
  return useMutation<CreateTaskData, CreateTaskVars>(CREATE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });
}

export function useUpdateTask() {
  return useMutation<UpdateTaskData, UpdateTaskVars>(UPDATE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });
}

export function useDeleteTask() {
  return useMutation<DeleteTaskData, DeleteTaskVars>(DELETE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });
}

export function useReorderTasks() {
  return useMutation<ReorderTasksData, ReorderTasksVars>(REORDER_TASKS);
}
