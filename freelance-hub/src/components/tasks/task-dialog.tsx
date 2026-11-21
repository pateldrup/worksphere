"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createTaskSchema } from "@/validators/task";

interface TaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: any) => void;
  projectId: string;
  taskToEdit?: any | null;
  defaultStatus?: "To Do" | "In Progress" | "Completed";
}

export function TaskDialog({
  isOpen,
  onClose,
  onSuccess,
  projectId,
  taskToEdit,
  defaultStatus = "To Do",
}: TaskDialogProps) {
  const isEditing = Boolean(taskToEdit);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "Task",
    priority: "Medium",
    status: defaultStatus,
    deadline: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (taskToEdit) {
      setFormData({
        title: taskToEdit.title || "",
        description: taskToEdit.description || "",
        type: taskToEdit.type || "Task",
        priority: taskToEdit.priority || "Medium",
        status: taskToEdit.status || "To Do",
        deadline: taskToEdit.deadline
          ? new Date(taskToEdit.deadline).toISOString().split("T")[0]
          : "",
      });
    } else {
      setFormData({
        title: "",
        description: "",
        type: "Task",
        priority: "Medium",
        status: defaultStatus,
        deadline: "",
      });
    }
    setErrors({});
  }, [taskToEdit, defaultStatus, isOpen]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const payload: any = {
      project: projectId,
      title: formData.title.trim(),
      description: formData.description.trim(),
      type: formData.type,
      priority: formData.priority,
      status: formData.status,
    };

    if (formData.deadline) {
      payload.deadline = new Date(formData.deadline);
    }

    // Client-side validation
    const validationResult = createTaskSchema.safeParse(payload);
    if (!validationResult.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of validationResult.error.issues) {
        fieldErrors[String(issue.path[0])] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    try {
      setSubmitting(true);
      const url = isEditing
        ? `/api/tasks/${taskToEdit._id}`
        : `/api/projects/${projectId}/tasks`;
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.details) {
          if (Array.isArray(data.details)) {
            const apiErrors: Record<string, string> = {};
            data.details.forEach((item: any) => {
              if (item.path) apiErrors[item.path[0]] = item.message;
            });
            setErrors(apiErrors);
          } else if (typeof data.details === "object") {
            setErrors(data.details);
          }
        }
        throw new Error(data.error || "Failed to save task");
      }

      toast.success(
        isEditing
          ? "Task updated successfully!"
          : `${formData.type === "Milestone" ? "Milestone" : "Task"} added successfully!`
      );
      onSuccess(data.data);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Work Item" : "Add Task or Milestone"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update details, progress, priority, or deadline."
              : "Create a task or milestone to track deliverables and project progress."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-sm font-medium">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              name="title"
              placeholder="e.g. Wireframe User Authentication Flow"
              value={formData.title}
              onChange={handleChange}
              disabled={submitting}
              className={errors.title ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {errors.title && (
              <p className="text-xs text-destructive font-medium">{errors.title}</p>
            )}
          </div>

          {/* Type & Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="type" className="text-sm font-medium">
                Item Type
              </Label>
              <Select
                value={formData.type}
                onValueChange={(val) => handleSelectChange("type", val || "Task")}
                disabled={submitting}
              >
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Task">Task</SelectItem>
                  <SelectItem value="Milestone">Milestone 🎯</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="priority" className="text-sm font-medium">
                Priority
              </Label>
              <Select
                value={formData.priority}
                onValueChange={(val) => handleSelectChange("priority", val || "Medium")}
                disabled={submitting}
              >
                <SelectTrigger id="priority">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Urgent">Urgent 🔥</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Status & Deadline */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-sm font-medium">
                Status
              </Label>
              <Select
                value={formData.status}
                onValueChange={(val) => handleSelectChange("status", val || "To Do")}
                disabled={submitting}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="To Do">To Do</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deadline" className="text-sm font-medium">
                Deadline
              </Label>
              <Input
                id="deadline"
                name="deadline"
                type="date"
                value={formData.deadline}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-sm font-medium">
              Description / Acceptance Criteria
            </Label>
            <Textarea
              id="description"
              name="description"
              rows={3}
              placeholder="Key specifications, dependencies, or links..."
              value={formData.description}
              onChange={handleChange}
              disabled={submitting}
            />
            {errors.description && (
              <p className="text-xs text-destructive font-medium">
                {errors.description}
              </p>
            )}
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : isEditing
                ? "Save Changes"
                : "Create Work Item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
