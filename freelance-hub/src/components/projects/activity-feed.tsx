"use client";

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import {
  Briefcase,
  CheckSquare,
  FolderArchive,
  CreditCard,
  MessageSquare,
  Activity as ActivityIcon,
  RotateCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface ActivityItem {
  _id: string;
  project: string;
  type: "project" | "task" | "deliverable" | "payment" | "comment";
  message: string;
  createdAt: string;
}

interface ActivityFeedProps {
  projectId: string;
}

const typeConfig: Record<
  string,
  { icon: typeof ActivityIcon; colorClass: string; bgClass: string; label: string }
> = {
  project: {
    icon: Briefcase,
    colorClass: "text-blue-500 dark:text-blue-400",
    bgClass: "bg-blue-500/10 border-blue-500/20",
    label: "Project",
  },
  task: {
    icon: CheckSquare,
    colorClass: "text-purple-500 dark:text-purple-400",
    bgClass: "bg-purple-500/10 border-purple-500/20",
    label: "Task",
  },
  deliverable: {
    icon: FolderArchive,
    colorClass: "text-amber-500 dark:text-amber-400",
    bgClass: "bg-amber-500/10 border-amber-500/20",
    label: "Deliverable",
  },
  payment: {
    icon: CreditCard,
    colorClass: "text-emerald-500 dark:text-emerald-400",
    bgClass: "bg-emerald-500/10 border-emerald-500/20",
    label: "Payment",
  },
  comment: {
    icon: MessageSquare,
    colorClass: "text-rose-500 dark:text-rose-400",
    bgClass: "bg-rose-500/10 border-rose-500/20",
    label: "Comment",
  },
};

export function ActivityFeed({ projectId }: ActivityFeedProps) {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchActivities = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      else setRefreshing(true);

      const res = await fetch(`/api/projects/${projectId}/activities`);
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to load activity logs");
      }

      setActivities(json.data.activities || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load activity logs");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  return (
    <Card className="shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <ActivityIcon className="h-4 w-4 text-primary" />
            Project Activity Feed
          </CardTitle>
          <CardDescription className="text-xs">
            Audit trail of milestone events, task progressions, and financials
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => fetchActivities(true)}
          disabled={loading || refreshing}
        >
          <RotateCw className={`h-3.5 w-3.5 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-4 py-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex gap-3 items-start">
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <div className="h-10 w-10 mx-auto rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
              <ActivityIcon className="h-5 w-5 opacity-60" />
            </div>
            <p className="text-sm font-medium">No activity logged yet</p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              Actions such as creating tasks, updating deliverables, or recording payments will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[2px] before:bg-border">
            {activities.map((item) => {
              const conf = typeConfig[item.type] || typeConfig.project;
              const Icon = conf.icon;
              return (
                <div key={item._id} className="relative group">
                  {/* Timeline Node Icon */}
                  <div
                    className={`absolute -left-[30px] top-0.5 h-6 w-6 rounded-full border flex items-center justify-center bg-background shadow-2xs ${conf.bgClass}`}
                  >
                    <Icon className={`h-3 w-3 ${conf.colorClass}`} />
                  </div>

                  {/* Activity Details */}
                  <div className="space-y-0.5">
                    <p className="text-xs sm:text-sm font-medium text-foreground leading-snug">
                      {item.message}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="capitalize font-semibold text-foreground/70">
                        {conf.label}
                      </span>
                      <span>•</span>
                      <span>
                        {format(new Date(item.createdAt), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
