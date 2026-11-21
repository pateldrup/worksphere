"use client";

import { useState } from "react";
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
import { AlertTriangle } from "lucide-react";

interface DeleteClientDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  client: { _id: string; name: string } | null;
}

export function DeleteClientDialog({
  isOpen,
  onClose,
  onSuccess,
  client,
}: DeleteClientDialogProps) {
  const [deleting, setDeleting] = useState(false);

  if (!client) return null;

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await fetch(`/api/clients/${client._id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete client");
      }

      toast.success(`Client "${client.name}" and all associated data deleted.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete client");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive mb-1">
            <AlertTriangle className="h-5 w-5" />
            <DialogTitle className="text-destructive">
              Delete Client & Cascade Data
            </DialogTitle>
          </div>
          <DialogDescription className="text-left space-y-2 pt-1 text-sm text-foreground/90">
            <p>
              Are you sure you want to delete{" "}
              <strong className="text-foreground">{client.name}</strong>?
            </p>
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive space-y-1">
              <p className="font-semibold">⚠️ Cascade Deletion Warning:</p>
              <p>
                Deleting this client will <strong>permanently remove</strong> all
                associated projects, milestones, tasks, deliverables, and payment
                records. This action cannot be reversed.
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting Everything..." : "Yes, Delete Everything"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
