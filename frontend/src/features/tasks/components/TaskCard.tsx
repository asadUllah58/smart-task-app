import { Draggable } from "@hello-pangea/dnd";
import type { Task } from "@/graphql/types";
import { TaskStatus, TaskPriority } from "@/graphql/types";
import { useUpdateTask, useDeleteTask } from "../hooks/useTasks";
import { cn } from "@/lib/utils";

const statusColors: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: "bg-secondary text-secondary-foreground",
  [TaskStatus.IN_PROGRESS]: "bg-primary text-primary-foreground",
  [TaskStatus.DONE]: "bg-muted text-muted-foreground",
};

const priorityColors: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: "text-muted-foreground",
  [TaskPriority.MEDIUM]: "text-foreground",
  [TaskPriority.HIGH]: "text-destructive font-semibold",
};

const statusOptions: { value: TaskStatus; label: string }[] = [
  { value: TaskStatus.TODO, label: "To Do" },
  { value: TaskStatus.IN_PROGRESS, label: "In Progress" },
  { value: TaskStatus.DONE, label: "Done" },
];

interface TaskCardProps {
  task: Task;
  index: number;
}

export function TaskCard({ task, index }: TaskCardProps) {
  const [updateTask] = useUpdateTask();
  const [deleteTask, { loading: deleting }] = useDeleteTask();

  const handleStatusChange = (newStatus: TaskStatus) => {
    updateTask({
      variables: {
        id: task.id,
        input: { status: newStatus },
      },
    });
  };

  const handleDelete = () => {
    deleteTask({ variables: { id: task.id } });
  };

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={cn(
            "rounded-lg border bg-card p-4 shadow-sm transition-colors hover:bg-accent/50",
            snapshot.isDragging && "shadow-lg ring-2 ring-primary/30"
          )}
        >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-1">
          <h3
            className={cn(
              "font-medium leading-tight",
              task.status === TaskStatus.DONE && "line-through opacity-60"
            )}
          >
            {task.title}
          </h3>
          {task.description && (
            <p className="text-sm text-muted-foreground">{task.description}</p>
          )}
        </div>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          aria-label="Delete task"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <select
          value={task.status}
          onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer",
            statusColors[task.status]
          )}
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span className={cn("text-xs", priorityColors[task.priority])}>
          {task.priority}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">
          {new Date(task.createdAt).toLocaleDateString()}
        </span>
      </div>
        </div>
      )}
    </Draggable>
  );
}
