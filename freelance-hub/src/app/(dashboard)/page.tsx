"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { format, formatDistanceToNow, differenceInDays } from "date-fns";
import {
  IndianRupee,
  Clock,
  Briefcase,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ArrowRight,
  PieChart as PieIcon,
  BarChart3,
  CreditCard,
  Building,
  Flame,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { StatusDonutChart } from "@/components/dashboard/status-donut-chart";
import { MonthlyBarChart } from "@/components/dashboard/monthly-bar-chart";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load dashboard metrics");
      setData(json.data);
    } catch (err: any) {
      const msg = err.message || "Failed to load dashboard metrics";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Executive Dashboard | FreelanceHub";
    setMounted(true);
    fetchDashboard();
  }, []);

  if (loading || !mounted) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-72 mt-2" />
        </div>

        {/* 4 Stat Skeletons */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>

        {/* Charts Skeletons */}
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>

        {/* Lists Skeletons */}
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="py-16 text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold">Failed to Load Dashboard</h2>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">{error}</p>
        <Button onClick={fetchDashboard} variant="outline" className="gap-2">
          Try Again
        </Button>
      </div>
    );
  }

  const {
    activeProjectsCount = 0,
    completedProjectsCount = 0,
    totalEarnings = 0,
    totalOutstanding = 0,
    overdueTasksCount = 0,
    projectStatusDistribution = [],
    monthlyEarnings = [],
    upcomingDeadlines = [],
    recentPayments = [],
  } = data || {};

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Executive Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time business performance, revenue collection, deadlines, and project health.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link href="/projects">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs">
              <Briefcase className="h-3.5 w-3.5" />
              Projects
            </Button>
          </Link>
          <Link href="/payments">
            <Button size="sm" className="gap-1.5 text-xs">
              <CreditCard className="h-3.5 w-3.5" />
              Payments
            </Button>
          </Link>
        </div>
      </div>

      {/* 1. 4 Key Stat Cards: Total Earnings, Outstanding, Active Projects, Overdue Tasks */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Earnings */}
        <Card className="shadow-xs hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Earnings
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {formatCurrency(totalEarnings)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Lifetime received revenue
            </p>
            <Link
              href="/payments"
              className="text-xs text-primary font-medium flex items-center gap-1 mt-3 hover:underline"
            >
              View ledger <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        {/* Outstanding */}
        <Card className="shadow-xs hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Outstanding
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                totalOutstanding > 0 ? "text-amber-600" : "text-muted-foreground"
              }`}
            >
              {formatCurrency(totalOutstanding)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Unpaid on active contracts
            </p>
            <div className="text-xs text-muted-foreground font-medium mt-3">
              Remaining balance due
            </div>
          </CardContent>
        </Card>

        {/* Active Projects */}
        <Card className="shadow-xs hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Active Projects
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Briefcase className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeProjectsCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {completedProjectsCount} {completedProjectsCount === 1 ? "project" : "projects"} completed
            </p>
            <Link
              href="/projects"
              className="text-xs text-primary font-medium flex items-center gap-1 mt-3 hover:underline"
            >
              View all projects <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        {/* Overdue Tasks */}
        <Card className="shadow-xs hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Overdue Tasks
            </CardTitle>
            <div
              className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                overdueTasksCount > 0
                  ? "bg-rose-500/10 text-rose-600"
                  : "bg-emerald-500/10 text-emerald-600"
              }`}
            >
              {overdueTasksCount > 0 ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                overdueTasksCount > 0 ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              {overdueTasksCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {overdueTasksCount > 0
                ? "Items past deadline"
                : "All items currently on track"}
            </p>
            <Link
              href="/tasks"
              className="text-xs text-primary font-medium flex items-center gap-1 mt-3 hover:underline"
            >
              View tasks queue <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* 2. Visual Analytics Charts Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Project Status Donut Chart */}
        <Card className="shadow-xs flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <PieIcon className="h-4 w-4 text-primary" />
                  Project Status Distribution
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Breakdown of client projects across delivery phases.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-2 flex-1 flex flex-col justify-center">
            <StatusDonutChart distribution={projectStatusDistribution} />
          </CardContent>
        </Card>

        {/* Monthly Earnings Bar Chart */}
        <Card className="shadow-xs flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-emerald-600" />
                  Monthly Earnings (Last 6 Months)
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Historical revenue collections in Indian Rupee (₹).
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-2 flex-1 flex flex-col justify-center">
            <MonthlyBarChart data={monthlyEarnings} totalEarnings={totalEarnings} />
          </CardContent>
        </Card>
      </div>

      {/* 3. Operational Lists Grid: Upcoming Deadlines & Recent Payments */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Upcoming Deadlines List */}
        <Card className="shadow-xs">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                Upcoming Deadlines
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Next 5 milestones or deliverables due within 14 days.
              </CardDescription>
            </div>
            <Link href="/tasks">
              <Button variant="ghost" size="sm" className="h-7 text-xs">
                View All
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="pt-0">
            {upcomingDeadlines.length === 0 ? (
              <div className="text-center py-10 px-4 border border-dashed rounded-lg border-border">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-60" />
                <h4 className="text-xs font-semibold">No deadlines in the next 14 days</h4>
                <p className="text-[11px] text-muted-foreground mt-0.5 max-w-xs mx-auto">
                  All work items are either completed or scheduled beyond the two-week horizon.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {upcomingDeadlines.map((item: any) => {
                  const deadlineDate = new Date(item.deadline);
                  const daysRemaining = differenceInDays(deadlineDate, new Date());
                  const isUrgent = item.priority === "Urgent" || daysRemaining <= 2;

                  return (
                    <div
                      key={item._id}
                      className={`py-3 px-2 rounded-lg transition-colors flex items-center justify-between gap-3 text-xs ${
                        isUrgent
                          ? "bg-rose-500/5 dark:bg-rose-500/10 border-l-2 border-rose-500 pl-2.5"
                          : "hover:bg-muted/40"
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge
                            variant={item.type === "Milestone" ? "outline" : "secondary"}
                            className={`text-[10px] px-1.5 py-0 ${
                              item.type === "Milestone"
                                ? "text-purple-600 border-purple-500/30 bg-purple-500/10 font-semibold"
                                : item.type === "Project"
                                ? "text-blue-600 border-blue-500/30 bg-blue-500/10 font-medium"
                                : ""
                            }`}
                          >
                            {item.type === "Milestone" ? "🎯 Milestone" : item.type}
                          </Badge>

                          {isUrgent && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0 bg-rose-500/10 text-rose-600 border-rose-500/30 font-semibold gap-1"
                            >
                              <Flame className="h-2.5 w-2.5" /> Urgent
                            </Badge>
                          )}

                          <span className="font-semibold text-foreground truncate">
                            {item.title}
                          </span>
                        </div>

                        <p className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                          <Briefcase className="h-3 w-3 shrink-0" />
                          <span>{item.projectName}</span>
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`font-semibold block ${
                            isUrgent ? "text-rose-600" : "text-foreground"
                          }`}
                        >
                          {format(deadlineDate, "MMM d")}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatDistanceToNow(deadlineDate, { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Payments List */}
        <Card className="shadow-xs">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-emerald-600" />
                Recent Payments
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Latest transactions received from clients.
              </CardDescription>
            </div>
            <Link href="/payments">
              <Button variant="ghost" size="sm" className="h-7 text-xs">
                Ledger
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="pt-0">
            {recentPayments.length === 0 ? (
              <div className="text-center py-10 px-4 border border-dashed rounded-lg border-border">
                <CreditCard className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                <h4 className="text-xs font-semibold">No recent payments</h4>
                <p className="text-[11px] text-muted-foreground mt-0.5 max-w-xs mx-auto">
                  Record advance or milestone payments inside any project workspace.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {recentPayments.map((payment: any) => (
                  <div
                    key={payment._id}
                    className="py-3 flex items-center justify-between gap-3 text-xs hover:bg-muted/30 px-2 rounded-lg transition-colors"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-foreground truncate flex items-center gap-1">
                          <Building className="h-3 w-3 text-muted-foreground shrink-0" />
                          {payment.client?.name || "Client"}
                        </span>
                        <Badge variant="secondary" className="text-[10px] px-1 py-0 font-normal">
                          {payment.type}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                        <Briefcase className="h-3 w-3 shrink-0" />
                        {payment.project?.title || "Direct Payment"}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-bold text-emerald-600 block">
                        {formatCurrency(payment.amount)}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {payment.date ? format(new Date(payment.date), "MMM d") : "—"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
