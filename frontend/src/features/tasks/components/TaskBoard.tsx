import { useMemo } from "react";
import { DragDropContext, type DropResult } from "@hello-pangea/dnd";
import { useTasks, useReorderTasks } from "../hooks/useTasks";
import { TaskColumn } from "./TaskColumn";
import { TaskStatus, type Task, type TaskOrderInput } from "@/graphql/types";

const columns = [
  {
    status: TaskStatus.TODO,
    title: "To Do",
    accentClass: "bg-secondary text-secondary-foreground",
  },
  {
    status: TaskStatus.IN_PROGRESS,
    title: "In Progress",
    accentClass: "bg-primary text-primary-foreground",
  },
  {
    status: TaskStatus.DONE,
    title: "Done",
    accentClass: "bg-muted text-muted-foreground",
  },
] as const;

export function TaskBoard() {
  const { data, loading, error } = useTasks();
  const [reorderTasks] = useReorderTasks();

  const grouped = useMemo(() => {
    const tasks = data?.tasks ?? [];
    const byStatus: Record<TaskStatus, Task[]> = {
      [TaskStatus.TODO]: [],
      [TaskStatus.IN_PROGRESS]: [],
      [TaskStatus.DONE]: [],
    };

    for (const task of tasks) {
      byStatus[task.status].push(task);
    }

    for (const key of Object.keys(byStatus) as TaskStatus[]) {
      byStatus[key].sort((a, b) => {
        if (a.position !== b.position) return a.position - b.position;
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });
    }

    return byStatus;
  }, [data]);

  const handleDragEnd = (result: DropResult) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    ) {
      return;
    }

    const sourceStatus = source.droppableId as TaskStatus;
    const destStatus = destination.droppableId as TaskStatus;

    const sourceList = [...grouped[sourceStatus]];
    const [moved] = sourceList.splice(source.index, 1);
    if (!moved) return;

    const destList =
      sourceStatus === destStatus
        ? sourceList
        : [...grouped[destStatus]];
    destList.splice(destination.index, 0, moved);

    const affected: { list: Task[]; status: TaskStatus }[] =
      sourceStatus === destStatus
        ? [{ list: destList, status: destStatus }]
        : [
            { list: sourceList, status: sourceStatus },
            { list: destList, status: destStatus },
          ];

    const input: TaskOrderInput[] = [];
    const optimisticTasks: Task[] = [];
    for (const { list, status } of affected) {
      list.forEach((task, index) => {
        if (task.position !== index || task.status !== status) {
          input.push({ id: task.id, status, position: index });
        }
        optimisticTasks.push({ ...task, status, position: index });
      });
    }

    if (input.length === 0) return;

    void reorderTasks({
      variables: { input },
      optimisticResponse: {
        reorderTasks: optimisticTasks.map((t) => ({
          __typename: "Task",
          id: t.id,
          status: t.status,
          position: t.position,
          updatedAt: new Date().toISOString(),
        })) as unknown as Task[],
      },
    }).catch((err) => {
      console.error("Failed to reorder tasks:", err);
    });

    // Draggable id kept for potential debugging hooks
    void draggableId;
  };

  if (loading && !data) {
    return (
      <p className="text-sm text-muted-foreground">Loading tasks...</p>
    );
  }

  if (error) {
    return (
      <p className="text-sm text-destructive">
        Failed to load tasks: {error.message}
      </p>
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-3 gap-4">
        {columns.map((col) => (
          <TaskColumn
            key={col.status}
            droppableId={col.status}
            title={col.title}
            tasks={grouped[col.status]}
            accentClass={col.accentClass}
          />
        ))}
      </div>
    </DragDropContext>
  );
}
