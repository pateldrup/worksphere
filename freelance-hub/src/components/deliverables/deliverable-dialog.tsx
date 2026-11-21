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
import { Plus, Trash2, Link as LinkIcon } from "lucide-react";
import { createDeliverableSchema } from "@/validators/deliverable";

interface DeliverableDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (deliverable: any) => void;
  projectId: string;
  deliverableToEdit?: any | null;
}

export function DeliverableDialog({
  isOpen,
  onClose,
  onSuccess,
  projectId,
  deliverableToEdit,
}: DeliverableDialogProps) {
  const isEditing = Boolean(deliverableToEdit);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Pending");
  const [submissionDate, setSubmissionDate] = useState("");
  const [links, setLinks] = useState<Array<{ label: string; url: string }>>([
    { label: "Google Drive Assets", url: "" },
  ]);
  const [initialNote, setInitialNote] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (deliverableToEdit) {
      setTitle(deliverableToEdit.title || "");
      setDescription(deliverableToEdit.description || "");
      setStatus(deliverableToEdit.status || "Pending");
      setSubmissionDate(
        deliverableToEdit.submissionDate
          ? new Date(deliverableToEdit.submissionDate).toISOString().split("T")[0]
          : ""
      );
      setLinks(
        deliverableToEdit.links?.length > 0
          ? deliverableToEdit.links.map((l: any) => ({
              label: l.label || "",
              url: l.url || "",
            }))
          : [{ label: "", url: "" }]
      );
      setInitialNote("");
    } else {
      setTitle("");
      setDescription("");
      setStatus("Pending");
      setSubmissionDate("");
      setLinks([{ label: "Figma Prototype", url: "" }]);
      setInitialNote("");
    }
    setErrors({});
  }, [deliverableToEdit, isOpen]);

  const handleLinkChange = (
    index: number,
    field: "label" | "url",
    value: string
  ) => {
    setLinks((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });

    // Clear error for that link field if present
    const errKey = `links.${index}.${field}`;
    if (errors[errKey]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[errKey];
        return next;
      });
    }
  };

  const handleAddLink = () => {
    if (links.length >= 10) {
      toast.error("Maximum of 10 links allowed");
      return;
    }
    setLinks((prev) => [...prev, { label: "", url: "" }]);
  };

  const handleRemoveLink = (index: number) => {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Filter out completely empty link rows
    const cleanedLinks = links
      .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
      .filter((l) => l.label !== "" || l.url !== "");

    const payload: any = {
      project: projectId,
      title: title.trim(),
      description: description.trim(),
      status,
      links: cleanedLinks,
    };

    if (submissionDate) {
      payload.submissionDate = new Date(submissionDate);
    } else if (status === "Submitted") {
      payload.submissionDate = new Date();
    }
    if (initialNote.trim()) {
      payload.note = initialNote.trim();
    }

    // Client-side Zod validation
    const validationResult = createDeliverableSchema.safeParse(payload);
    if (!validationResult.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of validationResult.error.issues) {
        const path = issue.path.join(".");
        fieldErrors[path] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    try {
      setSubmitting(true);
      const url = isEditing
        ? `/api/deliverables/${deliverableToEdit._id}`
        : `/api/projects/${projectId}/deliverables`;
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
              if (item.path) apiErrors[item.path.join(".")] = item.message;
            });
            setErrors(apiErrors);
          } else if (typeof data.details === "object") {
            setErrors(data.details);
          }
        }
        throw new Error(data.error || "Failed to save deliverable");
      }

      toast.success(
        isEditing
          ? "Deliverable updated successfully!"
          : "Deliverable created successfully!"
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
            {isEditing ? "Edit Deliverable" : "Add Deliverable"}
          </DialogTitle>
          <DialogDescription>
            Share work assets with external links (Figma, GitHub, Google Drive). Files are attached as links only.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="del-title" className="text-sm font-medium">
              Deliverable Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="del-title"
              placeholder="e.g. High-Fidelity UI Mockups & Design System"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) {
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.title;
                    return next;
                  });
                }
              }}
              disabled={submitting}
              className={errors.title ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {errors.title && (
              <p className="text-xs text-destructive font-medium">{errors.title}</p>
            )}
          </div>

          {/* Status & Submission Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="del-status" className="text-sm font-medium">
                Status
              </Label>
              <Select
                value={status}
                onValueChange={(val) => {
                  const newStatus = val || "Pending";
                  setStatus(newStatus);
                  if (newStatus === "Submitted" && !submissionDate) {
                    setSubmissionDate(new Date().toISOString().split("T")[0]);
                  }
                }}
                disabled={submitting}
              >
                <SelectTrigger id="del-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pending">Pending (Draft)</SelectItem>
                  <SelectItem value="Submitted">Submitted for Review</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Revision Required">Revision Required</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="del-date" className="text-sm font-medium">
                Submission Date
              </Label>
              <Input
                id="del-date"
                type="date"
                value={submissionDate}
                onChange={(e) => setSubmissionDate(e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>

          {/* External Links Section */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium flex items-center gap-1.5">
                <LinkIcon className="h-3.5 w-3.5 text-primary" />
                Attached Links <span className="text-xs text-muted-foreground">(Drive / GitHub / Figma)</span>
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleAddLink}
                disabled={submitting || links.length >= 10}
                className="h-7 text-xs text-primary gap-1"
              >
                <Plus className="h-3 w-3" /> Add Link {links.length > 0 && `(${links.length}/10)`}
              </Button>
            </div>

            {links.length === 0 ? (
              <div className="text-center py-4 border border-dashed rounded-lg border-border text-xs text-muted-foreground">
                No external links attached. Click &ldquo;Add Link&rdquo; to attach Figma, GitHub, or Drive URLs.
              </div>
            ) : (
              <div className="space-y-2.5">
                {links.map((link, idx) => {
                  const labelErr = errors[`links.${idx}.label`];
                  const urlErr = errors[`links.${idx}.url`];

                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-muted/30 border border-border space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="Label (e.g. Figma Prototype)"
                          value={link.label}
                          onChange={(e) =>
                            handleLinkChange(idx, "label", e.target.value)
                          }
                          disabled={submitting}
                          className={`h-8 text-xs flex-1 ${
                            labelErr ? "border-destructive" : ""
                          }`}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveLink(idx)}
                          disabled={submitting}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      {labelErr && (
                        <p className="text-[11px] text-destructive font-medium">
                          {labelErr}
                        </p>
                      )}

                      <Input
                        placeholder="https://..."
                        type="url"
                        value={link.url}
                        onChange={(e) =>
                          handleLinkChange(idx, "url", e.target.value)
                        }
                        disabled={submitting}
                        className={`h-8 text-xs ${
                          urlErr ? "border-destructive" : ""
                        }`}
                      />
                      {urlErr && (
                        <p className="text-[11px] text-destructive font-medium">
                          {urlErr}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="del-desc" className="text-sm font-medium">
              Description / Notes for Client
            </Label>
            <Textarea
              id="del-desc"
              rows={3}
              placeholder="Summary of deliverables included in this submission..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={submitting}
            />
          </div>

          {/* Optional Initial History Note */}
          {!isEditing && (
            <div className="space-y-1.5">
              <Label htmlFor="del-note" className="text-xs text-muted-foreground font-medium">
                Initial Log Note <span className="font-normal">(optional)</span>
              </Label>
              <Input
                id="del-note"
                placeholder="e.g. Initial draft submitted for client review"
                value={initialNote}
                onChange={(e) => setInitialNote(e.target.value)}
                disabled={submitting}
                className="h-8 text-xs"
              />
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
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
                : "Create Deliverable"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
