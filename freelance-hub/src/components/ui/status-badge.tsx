import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const projectStatusStyles: Record<string, string> = {
  Planning: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "In Progress": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "On Hold": "bg-purple-500/10 text-purple-600 border-purple-500/20",
  Completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  Cancelled: "bg-rose-500/10 text-rose-600 border-rose-500/20",
};

export const paymentStatusStyles: Record<string, string> = {
  "Fully Paid": "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-semibold",
  "Partially Paid": "bg-amber-500/10 text-amber-600 border-amber-500/20 font-semibold",
  Unpaid: "bg-rose-500/10 text-rose-600 border-rose-500/20 font-semibold",
};

export const taskStatusStyles: Record<string, string> = {
  "To Do": "bg-slate-500/10 text-slate-600 border-slate-500/20",
  "In Progress": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  Completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
};

export const deliverableStatusStyles: Record<string, string> = {
  Pending: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  Submitted: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  Approved: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-semibold",
  "Revision Required": "bg-rose-500/10 text-rose-600 border-rose-500/20 font-semibold",
};

export const priorityStyles: Record<string, string> = {
  Low: "bg-slate-500/10 text-slate-600 border-slate-500/20",
  Medium: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  High: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  Urgent: "bg-rose-500/10 text-rose-600 border-rose-500/20 font-semibold",
};

interface StatusBadgeProps {
  status: string;
  type?: "project" | "payment" | "task" | "deliverable" | "priority";
  className?: string;
  children?: React.ReactNode;
}

export function StatusBadge({
  status,
  type = "project",
  className,
  children,
}: StatusBadgeProps) {
  let styleMap: Record<string, string>;

  switch (type) {
    case "payment":
      styleMap = paymentStatusStyles;
      break;
    case "task":
      styleMap = taskStatusStyles;
      break;
    case "deliverable":
      styleMap = deliverableStatusStyles;
      break;
    case "priority":
      styleMap = priorityStyles;
      break;
    case "project":
    default:
      styleMap = projectStatusStyles;
      break;
  }

  const badgeClass = styleMap[status] || "bg-muted text-muted-foreground border-border";

  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-medium px-2 py-0.5", badgeClass, className)}
    >
      {children || status}
    </Badge>
  );
}
