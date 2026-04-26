// ──────────────────────────────────────────────────────────────────────────────
// Hand-written types that mirror the GraphQL schema.
// Once codegen is wired, replace this file with the generated output.
// ──────────────────────────────────────────────────────────────────────────────

export enum TaskStatus {
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  DONE = "DONE",
}

export enum TaskPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskOrderInput {
  id: string;
  status: TaskStatus;
  position: number;
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export interface UpdateTaskInput {
  title?: string | null;
  description?: string | null;
  status?: TaskStatus | null;
  priority?: TaskPriority | null;
}

// ── Auth types ──────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface AuthPayload {
  token: string;
  user: User;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface SignupInput {
  email: string;
  password: string;
  name: string;
}

export interface LoginData {
  login: AuthPayload;
}

export interface LoginVars {
  input: LoginInput;
}

export interface SignupData {
  signup: AuthPayload;
}

export interface SignupVars {
  input: SignupInput;
}

export interface MeData {
  me: User | null;
}

// ── Query / Mutation response shapes ─────────────────────────────────────────

export interface GetTasksData {
  tasks: Task[];
}

export interface GetTasksVars {
  status?: TaskStatus | null;
}

export interface GetTaskData {
  task: Task | null;
}

export interface GetTaskVars {
  id: string;
}

export interface CreateTaskData {
  createTask: Task;
}

export interface CreateTaskVars {
  input: CreateTaskInput;
}

export interface UpdateTaskData {
  updateTask: Task;
}

export interface UpdateTaskVars {
  id: string;
  input: UpdateTaskInput;
}

export interface DeleteTaskData {
  deleteTask: boolean;
}

export interface DeleteTaskVars {
  id: string;
}

export interface ReorderTasksData {
  reorderTasks: Task[];
}

export interface ReorderTasksVars {
  input: TaskOrderInput[];
}
