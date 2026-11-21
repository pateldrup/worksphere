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
import { createProjectSchema } from "@/validators/project";

interface ProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (project: any) => void;
  clients: Array<{ _id: string; name: string; companyName?: string }>;
  defaultClientId?: string;
  projectToEdit?: any | null;
}

export function ProjectDialog({
  isOpen,
  onClose,
  onSuccess,
  clients,
  defaultClientId = "",
  projectToEdit,
}: ProjectDialogProps) {
  const isEditing = Boolean(projectToEdit);

  const [formData, setFormData] = useState({
    client: defaultClientId,
    title: "",
    description: "",
    budget: "",
    agreedAmount: "",
    status: "Planning",
    priority: "Medium",
    startDate: "",
    deadline: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (projectToEdit) {
      setFormData({
        client: projectToEdit.client?._id || projectToEdit.client || defaultClientId,
        title: projectToEdit.title || "",
        description: projectToEdit.description || "",
        budget: projectToEdit.budget?.toString() || "",
        agreedAmount: projectToEdit.agreedAmount?.toString() || "",
        status: projectToEdit.status || "Planning",
        priority: projectToEdit.priority || "Medium",
        startDate: projectToEdit.startDate
          ? new Date(projectToEdit.startDate).toISOString().split("T")[0]
          : "",
        deadline: projectToEdit.deadline
          ? new Date(projectToEdit.deadline).toISOString().split("T")[0]
          : "",
      });
    } else {
      setFormData({
        client: defaultClientId || (clients[0]?._id || ""),
        title: "",
        description: "",
        budget: "",
        agreedAmount: "",
        status: "Planning",
        priority: "Medium",
        startDate: "",
        deadline: "",
      });
    }
    setErrors({});
  }, [projectToEdit, defaultClientId, clients, isOpen]);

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

    const budgetNum = parseFloat(formData.budget) || 0;
    const agreedNum = formData.agreedAmount ? parseFloat(formData.agreedAmount) : budgetNum;

    const payload: any = {
      client: formData.client,
      title: formData.title.trim(),
      description: formData.description.trim(),
      budget: budgetNum,
      agreedAmount: agreedNum,
      status: formData.status,
      priority: formData.priority,
    };

    if (formData.startDate) payload.startDate = new Date(formData.startDate);
    if (formData.deadline) payload.deadline = new Date(formData.deadline);

    const validationResult = createProjectSchema.safeParse(payload);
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
        ? `/api/projects/${projectToEdit._id}`
        : "/api/projects";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save project");
      }

      toast.success(
        isEditing
          ? "Project updated successfully!"
          : "Project created successfully!"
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
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Project" : "Create New Project"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update project budget, status, or milestones."
              : "Set up a new client project to track work items and milestones."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Client Selection */}
          <div className="space-y-1.5">
            <Label htmlFor="client" className="text-sm font-medium">
              Client <span className="text-destructive">*</span>
            </Label>
            <Select
              value={formData.client}
              onValueChange={(val) => handleSelectChange("client", val || "")}
              disabled={submitting}
            >
              <SelectTrigger id="client">
                <SelectValue placeholder="Select a client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.name} {c.companyName ? `(${c.companyName})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.client && (
              <p className="text-xs text-destructive font-medium">{errors.client}</p>
            )}
          </div>

          {/* Project Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-sm font-medium">
              Project Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              name="title"
              placeholder="e.g. Website Redesign & E-Commerce Integration"
              value={formData.title}
              onChange={handleChange}
              disabled={submitting}
              className={errors.title ? "border-destructive" : ""}
            />
            {errors.title && (
              <p className="text-xs text-destructive font-medium">{errors.title}</p>
            )}
          </div>

          {/* Budget & Agreed Amount */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="budget" className="text-sm font-medium">
                Initial Budget ($)
              </Label>
              <Input
                id="budget"
                name="budget"
                type="number"
                min="0"
                step="any"
                placeholder="5000"
                value={formData.budget}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="agreedAmount" className="text-sm font-medium">
                Agreed Amount ($)
              </Label>
              <Input
                id="agreedAmount"
                name="agreedAmount"
                type="number"
                min="0"
                step="any"
                placeholder="Default = budget"
                value={formData.agreedAmount}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
          </div>

          {/* Status & Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-sm font-medium">
                Status
              </Label>
              <Select
                value={formData.status}
                onValueChange={(val) => handleSelectChange("status", val || "Planning")}
                disabled={submitting}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Planning">Planning</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="On Hold">On Hold</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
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

          {/* Start Date & Deadline */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="startDate" className="text-sm font-medium">
                Start Date
              </Label>
              <Input
                id="startDate"
                name="startDate"
                type="date"
                value={formData.startDate}
                onChange={handleChange}
                disabled={submitting}
              />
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
              Description / Scope of Work
            </Label>
            <Textarea
              id="description"
              name="description"
              rows={3}
              placeholder="Scope details, deliverables, key contact..."
              value={formData.description}
              onChange={handleChange}
              disabled={submitting}
            />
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
                : "Create Project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
