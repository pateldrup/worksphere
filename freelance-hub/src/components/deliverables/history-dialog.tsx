"use client";

import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { History, Clock, MessageSquareQuote } from "lucide-react";

const statusConfig: Record<string, { label: string; class: string }> = {
  Pending: { label: "Pending", class: "bg-slate-500/10 text-slate-600 border-slate-500/20" },
  Submitted: { label: "Submitted", class: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  Approved: { label: "Approved", class: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-semibold" },
  "Revision Required": { label: "Revision Required", class: "bg-rose-500/10 text-rose-600 border-rose-500/20 font-semibold" },
};

interface HistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  deliverable: any | null;
}

export function HistoryDialog({
  isOpen,
  onClose,
  deliverable,
}: HistoryDialogProps) {
  if (!deliverable) return null;

  const history = deliverable.history || [];
  // Sort reverse chronological (newest first)
  const sortedHistory = [...history].sort((a: any, b: any) => {
    const timeA = a.changedAt ? new Date(a.changedAt).getTime() : 0;
    const timeB = b.changedAt ? new Date(b.changedAt).getTime() : 0;
    return timeB - timeA;
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            <DialogTitle>Status Revision History</DialogTitle>
          </div>
          <DialogDescription>
            Audit log of reviews and status changes for &ldquo;<span className="font-semibold text-foreground">{deliverable.title}</span>&rdquo;.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {sortedHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No status history recorded yet.
            </p>
          ) : (
            <div className="relative border-l-2 border-border ml-3.5 space-y-6 pl-5">
              {sortedHistory.map((entry: any, index: number) => {
                const config = statusConfig[entry.status] || {
                  label: entry.status,
                  class: "bg-muted text-muted-foreground",
                };

                return (
                  <div key={index} className="relative group">
                    {/* Timeline bullet */}
                    <div className="absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full border-2 border-background bg-primary ring-4 ring-background" />

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className={`text-xs ${config.class}`}
                        >
                          {entry.status}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {entry.changedAt
                            ? format(new Date(entry.changedAt), "MMM d, yyyy 'at' h:mm a")
                            : "—"}
                        </span>
                      </div>

                      {entry.note ? (
                        <div className="p-2.5 rounded-lg bg-muted/40 border border-border/80 text-xs text-foreground/90 flex items-start gap-2">
                          <MessageSquareQuote className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {entry.note}
                          </p>
                        </div>
                      ) : (
                        <p className="text-[11px] text-muted-foreground italic">
                          No note attached with this change.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
