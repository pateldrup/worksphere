"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Plus,
  Calendar,
  ExternalLink,
  History,
  MoreVertical,
  Pencil,
  Trash2,
  FolderArchive,
  RefreshCw,
  FileCheck2,
  CheckCircle,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { DeliverableDialog } from "@/components/deliverables/deliverable-dialog";
import { ChangeStatusDialog } from "@/components/deliverables/change-status-dialog";
import { HistoryDialog } from "@/components/deliverables/history-dialog";

const statusConfig: Record<
  string,
  { label: string; class: string; icon: any }
> = {
  Pending: {
    label: "Pending",
    class: "bg-slate-500/10 text-slate-600 border-slate-500/20",
    icon: Clock,
  },
  Submitted: {
    label: "Submitted",
    class: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    icon: FileCheck2,
  },
  Approved: {
    label: "Approved",
    class: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-semibold",
    icon: CheckCircle,
  },
  "Revision Required": {
    label: "Revision Required",
    class: "bg-rose-500/10 text-rose-600 border-rose-500/20 font-semibold",
    icon: AlertCircle,
  },
};

interface DeliverablesTabProps {
  projectId: string;
  initialDeliverables: any[];
  isLoading?: boolean;
}

export function DeliverablesTab({
  projectId,
  initialDeliverables,
  isLoading = false,
}: DeliverablesTabProps) {
  const [deliverables, setDeliverables] = useState<any[]>(initialDeliverables);

  useEffect(() => {
    setDeliverables(initialDeliverables);
  }, [initialDeliverables]);

  // Dialog states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingDeliverable, setEditingDeliverable] = useState<any | null>(null);
  const [statusTarget, setStatusTarget] = useState<any | null>(null);
  const [historyTarget, setHistoryTarget] = useState<any | null>(null);
  const [deletingDeliverable, setDeletingDeliverable] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleCreatedOrUpdated = (updatedDeliverable: any) => {
    setDeliverables((prev) => {
      const exists = prev.some((d) => d._id === updatedDeliverable._id);
      if (exists) {
        return prev.map((d) =>
          d._id === updatedDeliverable._id ? updatedDeliverable : d
        );
      }
      return [updatedDeliverable, ...prev];
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingDeliverable) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/deliverables/${deletingDeliverable._id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete deliverable");

      setDeliverables((prev) =>
        prev.filter((d) => d._id !== deletingDeliverable._id)
      );
      toast.success("Deliverable deleted successfully");
      setDeletingDeliverable(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete deliverable");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold tracking-tight">Project Deliverables</h3>
            <Badge variant="secondary" className="text-xs">
              {deliverables.length} {deliverables.length === 1 ? "Item" : "Items"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Share client-facing files via Google Drive, GitHub, or Figma links with revision tracking.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => setIsCreateOpen(true)}
          className="gap-1.5 shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Deliverable
        </Button>
      </div>

      {/* Deliverable Cards */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-4 space-y-3">
              <div className="flex justify-between items-center">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-6 w-6 rounded-md" />
              </div>
              <Skeleton className="h-6 w-3/4 rounded-md" />
              <Skeleton className="h-4 w-1/2 rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
              <div className="pt-2 border-t flex justify-between">
                <Skeleton className="h-7 w-24 rounded-md" />
                <Skeleton className="h-7 w-20 rounded-md" />
              </div>
            </Card>
          ))}
        </div>
      ) : deliverables.length === 0 ? (
        <Card className="text-center py-16 px-4 border-dashed bg-muted/20">
          <FolderArchive className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-50" />
          <h4 className="text-sm font-semibold">No deliverables yet</h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Attach your review files, prototypes, or repository links to submit them to the client.
          </p>
          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="mt-4 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Add Deliverable
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {deliverables.map((item) => {
            const config =
              statusConfig[item.status] || statusConfig.Pending;
            const StatusIcon = config.icon;
            const historyCount = item.history?.length || 0;

            return (
              <Card
                key={item._id}
                className="shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <CardHeader className="p-4 pb-2 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className={`text-xs gap-1.5 py-0.5 ${config.class}`}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {config.label}
                    </Badge>

                    {/* Actions Menu */}
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        aria-label="Deliverable actions menu"
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                        <span className="sr-only">Deliverable actions</span>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem
                          onClick={() => setEditingDeliverable(item)}
                          className="gap-2 text-xs cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setStatusTarget(item)}
                          className="gap-2 text-xs cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Change Status
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeletingDeliverable(item)}
                          className="gap-2 text-destructive focus:text-destructive text-xs cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <CardTitle className="text-base font-bold leading-snug">
                    {item.title}
                  </CardTitle>

                  {item.submissionDate && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        Target: {format(new Date(item.submissionDate), "MMM d, yyyy")}
                      </span>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="p-4 pt-1 space-y-3.5">
                  {item.description && (
                    <p className="text-xs text-muted-foreground line-clamp-3">
                      {item.description}
                    </p>
                  )}

                  {/* Attached Links (External URLs only) */}
                  {item.links && item.links.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-semibold text-muted-foreground block">
                        Attached Links ({item.links.length}):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.links.map((link: any, idx: number) => (
                          <a
                            key={idx}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs font-medium text-foreground transition-colors border border-border group"
                          >
                            <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-primary transition-colors" />
                            <span className="max-w-[170px] truncate">
                              {link.label || "External Link"}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Card Bottom: Status transition & History buttons */}
                  <div className="pt-2 border-t border-border flex items-center justify-between gap-2 text-xs">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStatusTarget(item)}
                      className="h-7 text-xs gap-1.5"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Change Status
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setHistoryTarget(item)}
                      className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <History className="h-3 w-3" />
                      <span>History ({historyCount})</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Deliverable Dialog */}
      <DeliverableDialog
        isOpen={isCreateOpen || Boolean(editingDeliverable)}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingDeliverable(null);
        }}
        onSuccess={handleCreatedOrUpdated}
        projectId={projectId}
        deliverableToEdit={editingDeliverable}
      />

      {/* Change Status Dialog */}
      <ChangeStatusDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onSuccess={handleCreatedOrUpdated}
        deliverable={statusTarget}
      />

      {/* Timeline History Dialog */}
      <HistoryDialog
        isOpen={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        deliverable={historyTarget}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingDeliverable)}
        onOpenChange={(open) => !open && !isDeleting && setDeletingDeliverable(null)}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Deliverable</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;
              <span className="font-semibold text-foreground">
                {deletingDeliverable?.title}
              </span>
              &rdquo;? This action cannot be undone and will permanently remove all attached links and review history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingDeliverable(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete Deliverable"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
