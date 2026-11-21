"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  ArrowLeft,
  Building,
  Calendar,
  Layers,
  FileText,
  FolderArchive,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KanbanBoard } from "@/components/tasks/kanban-board";
import { DeliverablesTab } from "@/components/deliverables/deliverables-tab";
import { PaymentsTab } from "@/components/payments/payments-tab";
import { ActivityFeed } from "@/components/projects/activity-feed";
import { CommentsSection } from "@/components/projects/comments-section";
import { formatCurrencyINR } from "@/lib/currency";

const statusBadgeStyles: Record<string, string> = {
  Planning: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "In Progress": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "On Hold": "bg-purple-500/10 text-purple-600 border-purple-500/20",
  Completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  Cancelled: "bg-rose-500/10 text-rose-600 border-rose-500/20",
};

export default function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [projectData, setProjectData] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [deliverables, setDeliverables] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [financials, setFinancials] = useState<any>({
    agreedAmount: 0,
    paidAmount: 0,
    outstanding: 0,
    paymentStatus: "Unpaid",
    paymentProgress: 0,
  });
  const [progress, setProgress] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [projRes, tasksRes, delivRes, payRes] = await Promise.all([
        fetch(`/api/projects/${id}`),
        fetch(`/api/projects/${id}/tasks`),
        fetch(`/api/projects/${id}/deliverables`),
        fetch(`/api/projects/${id}/payments`),
      ]);

      const projJson = await projRes.json();
      const tasksJson = await tasksRes.json();
      const delivJson = await delivRes.json();
      const payJson = await payRes.json();

      if (!projRes.ok) throw new Error(projJson.error || "Failed to load project");
      if (!tasksRes.ok) throw new Error(tasksJson.error || "Failed to load tasks");
      if (!delivRes.ok) throw new Error(delivJson.error || "Failed to load deliverables");
      if (!payRes.ok) throw new Error(payJson.error || "Failed to load payments");

      setProjectData(projJson.data);
      setTasks(tasksJson.data.tasks || []);
      setDeliverables(delivJson.data.deliverables || []);
      setPayments(payJson.data.payments || []);
      setFinancials(payJson.data.stats || projJson.data.financials);
      setProgress(projJson.data.project.progress || 0);
    } catch (err: any) {
      const msg = err.message || "Failed to load project workspace";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchWorkspace();
  }, [fetchWorkspace]);

  useEffect(() => {
    if (projectData?.project?.title) {
      document.title = `${projectData.project.title} | FreelanceHub`;
    } else {
      document.title = "Project Workspace | FreelanceHub";
    }
  }, [projectData]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-36" />
        <div className="space-y-3">
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (!projectData?.project) {
    return (
      <div className="py-16 text-center space-y-4">
        <h2 className="text-xl font-bold">{error ? "Error Loading Project" : "Project Not Found"}</h2>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          {error || "The requested project workspace could not be located."}
        </p>
        <div className="flex justify-center gap-3">
          {error && (
            <Button variant="default" onClick={fetchWorkspace}>
              Retry
            </Button>
          )}
          <Link href="/projects">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Projects
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const { project } = projectData;
  const statusClass = statusBadgeStyles[project.status] || "bg-muted text-muted-foreground";

  return (
    <div className="space-y-6">
      {/* Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href={`/clients/${project.client?._id || ""}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Client Profile ({project.client?.name || "Client"})
        </Link>
      </div>

      {/* Project Title & Primary Meta */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-border">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {project.title}
            </h1>
            <Badge variant="outline" className={`text-xs ${statusClass}`}>
              {project.status}
            </Badge>
            <Badge variant="secondary" className="text-xs">
              {project.priority} Priority
            </Badge>
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
            {project.client && (
              <Link
                href={`/clients/${project.client._id}`}
                className="flex items-center gap-1 text-foreground hover:text-primary transition-colors font-medium"
              >
                <Building className="h-3.5 w-3.5 text-muted-foreground" />
                <span>
                  {project.client.name}
                  {project.client.companyName ? ` (${project.client.companyName})` : ""}
                </span>
              </Link>
            )}

            {project.deadline && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Due {format(new Date(project.deadline), "MMMM d, yyyy")}</span>
              </span>
            )}
          </div>
        </div>

        {/* Financial KPI in INR */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Agreed Value</div>
            <div className="text-xl font-bold">
              {formatCurrencyINR(financials.agreedAmount || project.agreedAmount || project.budget || 0)}
            </div>
            <div className="text-xs font-semibold text-emerald-600">
              Paid: {formatCurrencyINR(financials.paidAmount || 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Workspace Tabs */}
      <Tabs defaultValue="tasks" className="w-full">
        <TabsList className="grid w-full max-w-lg grid-cols-4">
          <TabsTrigger value="tasks" className="gap-1.5 text-xs">
            <Layers className="h-3.5 w-3.5" />
            Tasks
          </TabsTrigger>
          <TabsTrigger value="deliverables" className="gap-1.5 text-xs">
            <FolderArchive className="h-3.5 w-3.5" />
            Deliverables
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-1.5 text-xs">
            <CreditCard className="h-3.5 w-3.5" />
            Payments
          </TabsTrigger>
          <TabsTrigger value="overview" className="gap-1.5 text-xs">
            <FileText className="h-3.5 w-3.5" />
            Details
          </TabsTrigger>
        </TabsList>

        {/* Tasks Tab with Kanban Board */}
        <TabsContent value="tasks" className="mt-6">
          <KanbanBoard
            projectId={id}
            initialTasks={tasks}
            initialProgress={progress}
            onProgressChange={(newProgress) => setProgress(newProgress)}
          />
        </TabsContent>

        {/* Deliverables Tab */}
        <TabsContent value="deliverables" className="mt-6">
          <DeliverablesTab
            projectId={id}
            initialDeliverables={deliverables}
          />
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="mt-6">
          <PaymentsTab
            projectId={id}
            initialPayments={payments}
            initialFinancials={financials}
            onFinancialsChange={(newStats) => setFinancials(newStats)}
          />
        </TabsContent>

        {/* Project Details Tab */}
        <TabsContent value="overview" className="mt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            {/* Description & Scope */}
            <Card className="md:col-span-2 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Scope of Work</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">
                {project.description || "No project description provided."}
              </CardContent>
            </Card>

            {/* Financial Overview Card */}
            <Card className="shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Financial Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-border">
                  <span className="text-muted-foreground">Initial Budget</span>
                  <span className="font-semibold">{formatCurrencyINR(project.budget)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-border">
                  <span className="text-muted-foreground">Agreed Payment</span>
                  <span className="font-semibold text-primary">
                    {formatCurrencyINR(financials.agreedAmount || project.agreedAmount || project.budget)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-border">
                  <span className="text-muted-foreground">Total Received</span>
                  <span className="font-semibold text-emerald-600">
                    {formatCurrencyINR(financials.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 pt-2">
                  <span className="font-medium text-muted-foreground">Balance Outstanding</span>
                  <span className="font-bold text-amber-600 text-sm">
                    {formatCurrencyINR(financials.outstanding)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Activity Feed & Project Comments Section */}
          <div className="grid gap-6 lg:grid-cols-2">
            <CommentsSection projectId={id} />
            <ActivityFeed projectId={id} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
