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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

const statusConfig: Record<string, { label: string; class: string }> = {
  Pending: { label: "Pending", class: "bg-slate-500/10 text-slate-600 border-slate-500/20" },
  Submitted: { label: "Submitted", class: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  Approved: { label: "Approved", class: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  "Revision Required": { label: "Revision Required", class: "bg-rose-500/10 text-rose-600 border-rose-500/20" },
};

interface ChangeStatusDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedDeliverable: any) => void;
  deliverable: any | null;
}

export function ChangeStatusDialog({
  isOpen,
  onClose,
  onSuccess,
  deliverable,
}: ChangeStatusDialogProps) {
  const [selectedStatus, setSelectedStatus] = useState<string>(
    deliverable?.status || "Pending"
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (deliverable) {
      setSelectedStatus(deliverable.status || "Pending");
      setNote("");
    }
  }, [deliverable, isOpen]);

  if (!deliverable) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      const res = await fetch(`/api/deliverables/${deliverable._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: selectedStatus,
          note: note.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      toast.success(`Status updated to "${selectedStatus}"`);
      onSuccess(data.data);
      onClose();
      setNote("");
    } catch (err: any) {
      toast.error(err.message || "Failed to update deliverable status");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>Update Deliverable Status</DialogTitle>
          <DialogDescription>
            Change review status for &ldquo;<span className="font-semibold text-foreground">{deliverable.title}</span>&rdquo; and optionally log feedback.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Current Status Display */}
          <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-muted/50 border border-border">
            <span className="text-muted-foreground font-medium">Current Status:</span>
            <Badge
              variant="outline"
              className={`text-xs ${
                statusConfig[deliverable.status]?.class || ""
              }`}
            >
              {deliverable.status}
            </Badge>
          </div>

          {/* New Status Select */}
          <div className="space-y-1.5">
            <Label htmlFor="status" className="text-sm font-medium">
              New Status
            </Label>
            <Select
              value={selectedStatus}
              onValueChange={(val) => setSelectedStatus(val || deliverable.status)}
              disabled={submitting}
            >
              <SelectTrigger id="status">
                <SelectValue placeholder="Select new status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Pending">Pending (Draft / In Work)</SelectItem>
                <SelectItem value="Submitted">Submitted (Under Client Review)</SelectItem>
                <SelectItem value="Approved">Approved (Accepted by Client) 🎉</SelectItem>
                <SelectItem value="Revision Required">Revision Required (Changes Requested) ⚠️</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Status Note / Reason */}
          <div className="space-y-1.5">
            <Label htmlFor="note" className="text-sm font-medium">
              Note / Client Feedback <span className="text-xs text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea
              id="note"
              rows={3}
              placeholder="e.g. Client requested updates to the hero section copy and color scheme..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={submitting}
            />
          </div>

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
              {submitting ? "Updating..." : "Update Status"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
