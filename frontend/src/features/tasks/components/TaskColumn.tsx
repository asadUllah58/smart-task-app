import { Droppable } from "@hello-pangea/dnd";
import type { Task } from "@/graphql/types";
import { cn } from "@/lib/utils";
import { TaskCard } from "./TaskCard";

interface TaskColumnProps {
  droppableId: string;
  title: string;
  tasks: Task[];
  accentClass: string;
}

export function TaskColumn({
  droppableId,
  title,
  tasks,
  accentClass,
}: TaskColumnProps) {
  return (
    <div className="flex flex-col rounded-lg bg-secondary/40 p-3">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${accentClass}`}
        >
          {tasks.length}
        </span>
      </div>

      <Droppable droppableId={droppableId}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={cn(
              "flex min-h-[60px] flex-1 flex-col gap-3 overflow-y-auto rounded-md transition-colors",
              snapshot.isDraggingOver && "bg-accent/40"
            )}
          >
            {tasks.length === 0 && !snapshot.isDraggingOver ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No tasks
              </p>
            ) : (
              tasks.map((task, index) => (
                <TaskCard key={task.id} task={task} index={index} />
              ))
            )}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}
