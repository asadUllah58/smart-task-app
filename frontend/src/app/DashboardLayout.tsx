import { Link, useNavigate } from "react-router-dom";
import { TaskBoard } from "@/features/tasks/components/TaskBoard";
import { CreateTaskForm } from "@/features/tasks/components/CreateTaskForm";
import { useTaskUIStore } from "@/features/tasks/store/useTaskUIStore";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { TrialBanner } from "@/features/billing/components/TrialBanner";

export function DashboardLayout() {
  const navigate = useNavigate();
  const openCreateDialog = useTaskUIStore((s) => s.openCreateDialog);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <TrialBanner />
      {/* Nav bar */}
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <span className="text-sm font-medium text-foreground">
            Smart Task App
          </span>
          <div className="flex items-center gap-3">
            <span data-testid="user-display-name" className="text-sm text-muted-foreground">
              {user?.name}
            </span>
            <Link
              to="/billing"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-secondary"
            >
              Billing
            </Link>
            <button
              onClick={handleLogout}
              data-testid="logout-button"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-secondary"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Your Tasks
            </h1>
            <p className="mt-1 text-muted-foreground">
              Manage your tasks with ease.
            </p>
          </div>
          <button
            onClick={openCreateDialog}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            + New Task
          </button>
        </div>

        <div className="mt-8">
          <TaskBoard />
        </div>

        <CreateTaskForm />
      </div>
    </main>
  );
}
