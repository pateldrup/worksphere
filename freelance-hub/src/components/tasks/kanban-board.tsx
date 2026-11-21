"use client";

import { useState } from "react";
import { toast } from "sonner";
import { format, isPast, isToday } from "date-fns";
import {
  Plus,
  Calendar,
  CheckCircle2,
  ArrowLeft,
  MoreVertical,
  Pencil,
  Trash2,
  Flag,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { TaskDialog } from "@/components/tasks/task-dialog";

const priorityConfig: Record<string, { label: string; class: string }> = {
  Low: { label: "Low", class: "bg-slate-500/10 text-slate-600 border-slate-500/20" },
  Medium: { label: "Medium", class: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  High: { label: "High", class: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  Urgent: { label: "Urgent", class: "bg-rose-500/10 text-rose-600 border-rose-500/20 font-semibold" },
};

interface KanbanBoardProps {
  projectId: string;
  initialTasks: any[];
  initialProgress?: number;
  onProgressChange?: (newProgress: number) => void;
}

export function KanbanBoard({
  projectId,
  initialTasks,
  initialProgress = 0,
  onProgressChange,
}: KanbanBoardProps) {
  const [tasks, setTasks] = useState<any[]>(initialTasks);
  const [progress, setProgress] = useState<number>(initialProgress);

  // Dialog state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [defaultAddStatus, setDefaultAddStatus] = useState<"To Do" | "In Progress" | "Completed">("To Do");
  const [editingTask, setEditingTask] = useState<any | null>(null);
  const [deletingTask, setDeletingTask] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const columns = [
    {
      id: "To Do",
      title: "To Do",
      color: "border-slate-300 dark:border-slate-700",
      accent: "bg-slate-500/10 text-slate-700 dark:text-slate-300",
    },
    {
      id: "In Progress",
      title: "In Progress",
      color: "border-amber-300 dark:border-amber-700",
      accent: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    },
    {
      id: "Completed",
      title: "Completed",
      color: "border-emerald-300 dark:border-emerald-700",
      accent: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    },
  ];

  // Move task to another status
  const handleMoveStatus = async (task: any, newStatus: string) => {
    if (task.status === newStatus) return;

    try {
      const res = await fetch(`/api/tasks/${task._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      setTasks((prev) =>
        prev.map((t) => (t._id === task._id ? data.data.task : t))
      );

      const newProg = data.data.projectProgress;
      setProgress(newProg);
      if (onProgressChange) onProgressChange(newProg);

      toast.success(`Moved to "${newStatus}"`);
    } catch (err: any) {
      toast.error(err.message || "Failed to move task");
    }
  };

  // Delete task after confirmation
  const confirmDelete = async () => {
    if (!deletingTask) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/tasks/${deletingTask._id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete task");

      setTasks((prev) => prev.filter((t) => t._id !== deletingTask._id));
      const newProg = data.data.projectProgress;
      setProgress(newProg);
      if (onProgressChange) onProgressChange(newProg);

      toast.success("Task deleted successfully");
      setDeletingTask(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete task");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleTaskSaved = (resData: any) => {
    const updatedTask = resData.task || resData;
    const newProg = resData.projectProgress;

    setTasks((prev) => {
      const exists = prev.some((t) => t._id === updatedTask._id);
      if (exists) {
        return prev.map((t) => (t._id === updatedTask._id ? updatedTask : t));
      }
      return [updatedTask, ...prev];
    });

    if (typeof newProg === "number") {
      setProgress(newProg);
      if (onProgressChange) onProgressChange(newProg);
    }
  };

  const completedCount = tasks.filter((t) => t.status === "Completed").length;

  return (
    <div className="space-y-6">
      {/* Progress Bar & Summary Header */}
      <Card className="shadow-xs bg-card/60">
        <CardContent className="p-4 sm:p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-base">Project Completion</span>
                <Badge variant="secondary" className="font-bold text-xs">
                  {progress}%
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {completedCount} of {tasks.length} {tasks.length === 1 ? "work item" : "work items"} completed
              </p>
            </div>

            <Button
              onClick={() => {
                setDefaultAddStatus("To Do");
                setIsAddOpen(true);
              }}
              size="sm"
              className="gap-1.5 shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add Task or Milestone
            </Button>
          </div>

          <Progress value={progress} className="h-2.5 w-full" />
        </CardContent>
      </Card>

      {/* 3-Column Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-start">
        {columns.map((column) => {
          const colTasks = tasks.filter((t) => t.status === column.id);

          return (
            <div
              key={column.id}
              className="flex flex-col rounded-xl bg-muted/30 border border-border p-3.5 space-y-3 min-h-[450px]"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm tracking-tight">
                    {column.title}
                  </span>
                  <Badge variant="secondary" className="text-xs px-2 py-0.5">
                    {colTasks.length}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setDefaultAddStatus(column.id as any);
                    setIsAddOpen(true);
                  }}
                  title={`Add ${column.title} task`}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {/* Task Cards List */}
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[70vh] pr-0.5">
                {colTasks.length === 0 ? (
                  <div className="text-center py-10 px-3 border border-dashed rounded-lg border-border/80">
                    <p className="text-xs text-muted-foreground">
                      No items in {column.title}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDefaultAddStatus(column.id as any);
                        setIsAddOpen(true);
                      }}
                      className="text-xs mt-2 text-primary gap-1"
                    >
                      <Plus className="h-3 w-3" /> Add item
                    </Button>
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const isMilestone = task.type === "Milestone";
                    const priorityInfo =
                      priorityConfig[task.priority] || priorityConfig.Medium;

                    const deadlineDate = task.deadline
                      ? new Date(task.deadline)
                      : null;
                    const isOverdue =
                      deadlineDate &&
                      isPast(deadlineDate) &&
                      !isToday(deadlineDate) &&
                      task.status !== "Completed";

                    return (
                      <Card
                        key={task._id}
                        className="shadow-xs hover:shadow-md transition-shadow bg-card border-border/80"
                      >
                        <CardHeader className="p-3.5 pb-2 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isMilestone ? (
                                <Badge
                                  variant="outline"
                                  className="text-[11px] gap-1 border-purple-500/30 text-purple-600 bg-purple-500/10 font-semibold"
                                >
                                  <Flag className="h-3 w-3" />
                                  Milestone
                                </Badge>
                              ) : (
                                <Badge
                                  variant="secondary"
                                  className="text-[11px] font-normal"
                                >
                                  Task
                                </Badge>
                              )}

                              <Badge
                                variant="outline"
                                className={`text-[10px] py-0 px-1.5 ${priorityInfo.class}`}
                              >
                                {priorityInfo.label}
                              </Badge>
                            </div>

                            {/* Card Menu */}
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                aria-label="Task actions menu"
                                className="h-6 w-6 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                                <span className="sr-only">Task actions</span>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-40">
                                <DropdownMenuItem
                                  onClick={() => setEditingTask(task)}
                                  className="gap-2 cursor-pointer text-xs"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit Item
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuLabel className="text-[10px] text-muted-foreground uppercase font-semibold px-2 py-1">
                                  Move Status
                                </DropdownMenuLabel>
                                {column.id !== "To Do" && (
                                  <DropdownMenuItem
                                    onClick={() => handleMoveStatus(task, "To Do")}
                                    className="gap-2 cursor-pointer text-xs"
                                  >
                                    To Do
                                  </DropdownMenuItem>
                                )}
                                {column.id !== "In Progress" && (
                                  <DropdownMenuItem
                                    onClick={() => handleMoveStatus(task, "In Progress")}
                                    className="gap-2 cursor-pointer text-xs text-amber-600"
                                  >
                                    In Progress
                                  </DropdownMenuItem>
                                )}
                                {column.id !== "Completed" && (
                                  <DropdownMenuItem
                                    onClick={() => handleMoveStatus(task, "Completed")}
                                    className="gap-2 cursor-pointer text-xs text-emerald-600"
                                  >
                                    Completed
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setDeletingTask(task)}
                                  className="gap-2 text-destructive focus:text-destructive cursor-pointer text-xs"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          <CardTitle className="text-sm font-semibold leading-tight">
                            {task.title}
                          </CardTitle>
                        </CardHeader>

                        <CardContent className="p-3.5 pt-0 space-y-3">
                          {task.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {task.description}
                            </p>
                          )}

                          {/* Dates & Status indicators */}
                          <div className="flex flex-col gap-1 text-[11px]">
                            {deadlineDate && (
                              <div
                                className={`flex items-center gap-1.5 ${
                                  isOverdue
                                    ? "text-destructive font-semibold"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {isOverdue ? (
                                  <AlertCircle className="h-3.5 w-3.5 text-destructive shrink-0" />
                                ) : (
                                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                                )}
                                <span>
                                  {isOverdue ? "Overdue: " : "Due: "}
                                  {format(deadlineDate, "MMM d, yyyy")}
                                </span>
                              </div>
                            )}

                            {task.completedAt && (
                              <div className="flex items-center gap-1.5 text-emerald-600 font-medium">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                  Done {format(new Date(task.completedAt), "MMM d")}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Quick Move Action Buttons */}
                          <div className="pt-2 border-t border-border flex items-center justify-between gap-1 text-xs">
                            <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                              Move:
                            </span>
                            <div className="flex items-center gap-1">
                              {column.id !== "To Do" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-1.5 text-[11px] gap-0.5"
                                  onClick={() => handleMoveStatus(task, "To Do")}
                                  title="Move to To Do"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                  To Do
                                </Button>
                              )}
                              {column.id !== "In Progress" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-1.5 text-[11px] text-amber-600 hover:text-amber-700"
                                  onClick={() => handleMoveStatus(task, "In Progress")}
                                  title="Move to In Progress"
                                >
                                  Doing
                                </Button>
                              )}
                              {column.id !== "Completed" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-1.5 text-[11px] text-emerald-600 hover:text-emerald-700 gap-0.5"
                                  onClick={() => handleMoveStatus(task, "Completed")}
                                  title="Mark Completed"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Done
                                </Button>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Task Dialog */}
      <TaskDialog
        isOpen={isAddOpen || Boolean(editingTask)}
        onClose={() => {
          setIsAddOpen(false);
          setEditingTask(null);
        }}
        onSuccess={handleTaskSaved}
        projectId={projectId}
        taskToEdit={editingTask}
        defaultStatus={defaultAddStatus}
      />

      {/* Delete Task Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingTask)}
        onOpenChange={(open) => !open && setDeletingTask(null)}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Delete {deletingTask?.type || "Task"}
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>&quot;{deletingTask?.title}&quot;</strong>? This will remove the work item
              and automatically recalculate the project progress.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletingTask(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete Item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
