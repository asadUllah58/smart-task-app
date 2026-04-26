import { create } from "zustand";

interface TaskUIState {
  /** ID of task currently being edited (null = none) */
  editingTaskId: string | null;
  setEditingTaskId: (id: string | null) => void;

  /** Controls the create-task dialog */
  isCreateDialogOpen: boolean;
  openCreateDialog: () => void;
  closeCreateDialog: () => void;
}

export const useTaskUIStore = create<TaskUIState>((set) => ({
  editingTaskId: null,
  setEditingTaskId: (id) => set({ editingTaskId: id }),

  isCreateDialogOpen: false,
  openCreateDialog: () => set({ isCreateDialogOpen: true }),
  closeCreateDialog: () => set({ isCreateDialogOpen: false, editingTaskId: null }),
}));
