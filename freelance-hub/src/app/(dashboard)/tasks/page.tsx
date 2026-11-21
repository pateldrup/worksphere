"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  CheckSquare,
  Search,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Flag,
  Briefcase,
  Building,
  MoreVertical,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

const priorityConfig: Record<string, { label: string; class: string }> = {
  Low: { label: "Low", class: "bg-slate-500/10 text-slate-600 border-slate-500/20" },
  Medium: { label: "Medium", class: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  High: { label: "High", class: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  Urgent: { label: "Urgent", class: "bg-rose-500/10 text-rose-600 border-rose-500/20 font-semibold" },
};

export default function GlobalTasksPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"all" | "upcoming" | "overdue">("all");
  const [tasks, setTasks] = useState<any[]>([]);
  const [counts, setCounts] = useState({ all: 0, upcoming: 0, overdue: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deletingTask, setDeletingTask] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTasks = useCallback(async (tab: string, status: string, query: string) => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      params.set("filter", tab);
      if (status && status !== "all") params.set("status", status);
      if (query) params.set("search", query);

      const res = await fetch(`/api/tasks?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to load tasks");

      setTasks(data.data.tasks || []);
      setCounts(data.data.counts || { all: 0, upcoming: 0, overdue: 0, completed: 0 });
    } catch (err: any) {
      const msg = err.message || "Failed to fetch tasks";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Tasks & Milestones | FreelanceHub";
    const timer = setTimeout(() => {
      fetchTasks(activeTab, statusFilter, search);
    }, 300);

    return () => clearTimeout(timer);
  }, [activeTab, statusFilter, search, fetchTasks]);

  const handleUpdateStatus = async (taskId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      toast.success(`Task status updated to "${newStatus}"`);
      fetchTasks(activeTab, statusFilter, search);
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    }
  };

  const confirmDeleteTask = async () => {
    if (!deletingTask) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/tasks/${deletingTask._id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete task");

      toast.success("Task deleted successfully");
      setDeletingTask(null);
      fetchTasks(activeTab, statusFilter, search);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete task");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tasks & Milestones</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor your cross-project deliverable queue, upcoming deadlines, and overdue milestones.
        </p>
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(val: any) => setActiveTab(val)}
          className="w-full md:w-auto"
        >
          <TabsList className="grid grid-cols-3 w-full md:w-[380px]">
            <TabsTrigger value="all" className="gap-1.5 text-xs">
              All Tasks
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {counts.all}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="upcoming" className="gap-1.5 text-xs">
              Upcoming
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {counts.upcoming}
              </Badge>
            </TabsTrigger>
            <TabsTrigger
              value="overdue"
              className="gap-1.5 text-xs text-destructive data-[state=active]:text-destructive"
            >
              Overdue
              {counts.overdue > 0 && (
                <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                  {counts.overdue}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Filter Controls */}
        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks or descriptions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs bg-background"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val || "all")}
          >
            <SelectTrigger className="w-[140px] h-9 text-xs">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="To Do">To Do</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tasks Table */}
      <Card className="shadow-xs overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between space-x-4">
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-16 px-4 space-y-3">
              <CheckSquare className="h-10 w-10 text-rose-500 mx-auto mb-2 opacity-80" />
              <h3 className="text-base font-semibold text-rose-600">Failed to load tasks</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchTasks(activeTab, statusFilter, search)}
              >
                Retry
              </Button>
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-16 px-4">
              <CheckSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
              <h3 className="text-base font-semibold">
                {activeTab === "overdue"
                  ? "No overdue tasks"
                  : activeTab === "upcoming"
                  ? "No tasks due in the next 7 days"
                  : "No tasks found"}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                {activeTab === "overdue"
                  ? "All milestones and tasks are currently on track!"
                  : "Go to any active project workspace to add tasks or milestones."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[260px]">Task / Milestone</TableHead>
                    <TableHead className="min-w-[200px]">Project & Client</TableHead>
                    <TableHead className="min-w-[140px]">Deadline</TableHead>
                    <TableHead className="min-w-[100px]">Priority</TableHead>
                    <TableHead className="min-w-[130px]">Status</TableHead>
                    <TableHead className="text-right w-[90px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.map((task) => {
                    const isMilestone = task.type === "Milestone";
                    const priorityInfo =
                      priorityConfig[task.priority] || priorityConfig.Medium;
                    const deadlineDate = task.deadline ? new Date(task.deadline) : null;
                    const isOverdue = Boolean(task.isOverdue);

                    return (
                      <TableRow key={task._id} className="hover:bg-muted/30">
                        {/* Task Title & Details */}
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              {isMilestone ? (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] gap-1 border-purple-500/30 text-purple-600 bg-purple-500/10 font-semibold"
                                >
                                  <Flag className="h-3 w-3" />
                                  Milestone
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-[10px]">
                                  Task
                                </Badge>
                              )}
                              <span className="font-semibold text-sm text-foreground">
                                {task.title}
                              </span>
                            </div>
                            {task.description && (
                              <p className="text-xs text-muted-foreground line-clamp-1 max-w-md">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </TableCell>

                        {/* Project & Client */}
                        <TableCell>
                          <div className="space-y-0.5 text-xs">
                            {task.project ? (
                              <Link
                                href={`/projects/${task.project._id}`}
                                className="font-medium text-foreground hover:text-primary transition-colors hover:underline flex items-center gap-1"
                              >
                                <Briefcase className="h-3 w-3 text-muted-foreground shrink-0" />
                                <span className="truncate max-w-[180px]">
                                  {task.project.title}
                                </span>
                              </Link>
                            ) : (
                              <span className="text-muted-foreground italic">No Project</span>
                            )}
                            {task.project?.client && (
                              <div className="flex items-center gap-1 text-muted-foreground text-[11px]">
                                <Building className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  {task.project.client.name}
                                  {task.project.client.companyName
                                    ? ` (${task.project.client.companyName})`
                                    : ""}
                                </span>
                              </div>
                            )}
                          </div>
                        </TableCell>

                        {/* Deadline */}
                        <TableCell className="whitespace-nowrap text-xs">
                          {deadlineDate ? (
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
                              <span>{format(deadlineDate, "MMM d, yyyy")}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground/60">—</span>
                          )}
                          {task.completedAt && (
                            <div className="flex items-center gap-1 text-[11px] text-emerald-600 mt-0.5">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Completed</span>
                            </div>
                          )}
                        </TableCell>

                        {/* Priority */}
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`text-[10px] py-0 px-1.5 ${priorityInfo.class}`}
                          >
                            {priorityInfo.label}
                          </Badge>
                        </TableCell>

                        {/* Status with Quick Toggle Dropdown */}
                        <TableCell>
                          <Select
                            value={task.status}
                            onValueChange={(val) => handleUpdateStatus(task._id, val)}
                          >
                            <SelectTrigger className="h-7 text-xs w-[115px] bg-background">
                              <SelectValue>
                                <span className="text-xs">{task.status}</span>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="To Do">To Do</SelectItem>
                              <SelectItem value="In Progress">In Progress</SelectItem>
                              <SelectItem value="Completed">Completed</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              aria-label="Task options menu"
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" />
                              <span className="sr-only">Task actions</span>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuLabel className="text-[10px] uppercase font-semibold text-muted-foreground px-2 py-1">
                                Change Status
                              </DropdownMenuLabel>
                              {task.status !== "To Do" && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(task._id, "To Do")}
                                  className="text-xs cursor-pointer"
                                >
                                  Mark To Do
                                </DropdownMenuItem>
                              )}
                              {task.status !== "In Progress" && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(task._id, "In Progress")}
                                  className="text-xs cursor-pointer text-amber-600"
                                >
                                  Mark In Progress
                                </DropdownMenuItem>
                              )}
                              {task.status !== "Completed" && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(task._id, "Completed")}
                                  className="text-xs cursor-pointer text-emerald-600"
                                >
                                  Mark Completed
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              {task.project && (
                                <DropdownMenuItem
                                  onClick={() => router.push(`/projects/${task.project._id}`)}
                                  className="text-xs cursor-pointer gap-2"
                                >
                                  <ArrowRight className="h-3.5 w-3.5" />
                                  Go to Workspace
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeletingTask(task)}
                                className="text-xs cursor-pointer text-destructive focus:text-destructive gap-2"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete Task
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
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
              <strong>&quot;{deletingTask?.title}&quot;</strong>? This will permanently remove the work item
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
              onClick={confirmDeleteTask}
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
