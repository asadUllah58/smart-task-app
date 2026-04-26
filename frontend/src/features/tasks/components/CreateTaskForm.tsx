import { useForm, FormProvider } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useCreateTask } from "../hooks/useTasks";
import { useTaskUIStore } from "../store/useTaskUIStore";
import { TaskPriority } from "@/graphql/types";
import { Input, Textarea, Select } from "@/components/FormFields";

const schema = yup.object({
  title: yup
    .string()
    .required("Title is required")
    .min(2, "Title must be at least 2 characters")
    .max(100, "Title must be under 100 characters"),
  description: yup
    .string()
    .max(500, "Description must be under 500 characters")
    .optional()
    .default(""),
  priority: yup
    .string()
    .oneOf(Object.values(TaskPriority))
    .required()
    .default(TaskPriority.MEDIUM),
});

type FormValues = yup.InferType<typeof schema>;

const priorityOptions = Object.values(TaskPriority).map((p) => ({
  value: p,
  label: p.charAt(0) + p.slice(1).toLowerCase(),
}));

export function CreateTaskForm() {
  const isOpen = useTaskUIStore((s) => s.isCreateDialogOpen);
  const close = useTaskUIStore((s) => s.closeCreateDialog);
  const [createTask, { loading }] = useCreateTask();

  const methods = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      priority: TaskPriority.MEDIUM,
    },
  });

  if (!isOpen) return null;

  const onSubmit = async (values: FormValues) => {
    await createTask({
      variables: {
        input: {
          title: values.title,
          description: values.description || null,
          priority: values.priority as TaskPriority,
        },
      },
    });
    methods.reset();
    close();
  };

  const handleClose = () => {
    methods.reset();
    close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg border bg-card p-6 shadow-lg">
        <h2 className="text-lg font-semibold">Create Task</h2>

        <FormProvider {...methods}>
          <form
            onSubmit={methods.handleSubmit(onSubmit)}
            className="mt-4 space-y-4"
          >
            <Input
              name="title"
              label="Title"
              placeholder="What needs to be done?"
            />

            <Textarea
              name="description"
              label="Description"
              optional
              rows={3}
              placeholder="Add details..."
            />

            <Select
              name="priority"
              label="Priority"
              options={priorityOptions}
            />

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-md px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {loading ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
}
