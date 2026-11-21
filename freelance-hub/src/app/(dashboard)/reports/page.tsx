"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Download,
  Filter,
  Calendar,
  Briefcase,
  Building,
  CreditCard,
  IndianRupee,
  Receipt,
  FileSpreadsheet,
  RotateCcw,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";

const statusBadgeStyles: Record<string, string> = {
  Planning: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "In Progress": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "On Hold": "bg-purple-500/10 text-purple-600 border-purple-500/20",
  Completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  Cancelled: "bg-rose-500/10 text-rose-600 border-rose-500/20",
};

interface ReportRow {
  _id: string;
  projectTitle: string;
  title?: string;
  clientName: string;
  clientCompany?: string;
  clientId?: string;
  status: string;
  priority?: string;
  budget: number;
  agreedAmount: number;
  paid: number;
  outstanding: number;
  deadline: string | null;
  startDate?: string | null;
}

interface ReportSummary {
  projectCount: number;
  totalProjects?: number;
  totalBudget: number;
  totalAgreed: number;
  totalPaid: number;
  totalOutstanding: number;
}

/**
 * Escapes CSV cell value per RFC 4180 specifications.
 */
function escapeCsv(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

export default function ReportsPage() {
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [summary, setSummary] = useState<ReportSummary>({
    projectCount: 0,
    totalProjects: 0,
    totalBudget: 0,
    totalAgreed: 0,
    totalPaid: 0,
    totalOutstanding: 0,
  });
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedClient, setSelectedClient] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Load clients for filter dropdown
  useEffect(() => {
    async function loadClients() {
      try {
        const res = await fetch("/api/clients?limit=100");
        const json = await res.json();
        if (res.ok) {
          setClients(json.data?.clients || json.data || []);
        }
      } catch {
        // Silently handle dropdown client load failure
      }
    }
    loadClients();
  }, []);

  // Fetch report data
  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (selectedClient !== "all") params.set("client", selectedClient);
      if (selectedStatus !== "all") params.set("status", selectedStatus);
      if (startDate) {
        params.set("from", startDate);
        params.set("startDate", startDate);
      }
      if (endDate) {
        params.set("to", endDate);
        params.set("endDate", endDate);
      }

      const res = await fetch(`/api/reports?${params.toString()}`);
      const json = await res.json();

      if (!res.ok) throw new Error(json.error || "Failed to load report data");

      const responseRows = json.data?.rows || json.data?.projects || [];
      const responseSummary = json.data?.summary || {
        projectCount: responseRows.length,
        totalProjects: responseRows.length,
        totalBudget: 0,
        totalAgreed: 0,
        totalPaid: 0,
        totalOutstanding: 0,
      };

      setRows(responseRows);
      setSummary(responseSummary);
    } catch (err: any) {
      const msg = err.message || "Failed to fetch reports";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedClient, selectedStatus, startDate, endDate]);

  useEffect(() => {
    document.title = "Reports & Statements | FreelanceHub";
    const timer = setTimeout(() => {
      fetchReports();
    }, 200);

    return () => clearTimeout(timer);
  }, [fetchReports]);

  const handleResetFilters = () => {
    setSelectedClient("all");
    setSelectedStatus("all");
    setStartDate("");
    setEndDate("");
  };

  const hasActiveFilters =
    selectedClient !== "all" ||
    selectedStatus !== "all" ||
    startDate !== "" ||
    endDate !== "";

  // Client-side CSV download escaping commas and quotes properly
  const handleExportCsv = () => {
    if (!rows || rows.length === 0) {
      toast.error("No report data available to export");
      return;
    }

    try {
      const headers = [
        "Project Title",
        "Client Name",
        "Status",
        "Budget",
        "Agreed Amount",
        "Paid",
        "Outstanding",
        "Deadline",
      ];

      const csvRows = rows.map((r) => [
        escapeCsv(r.projectTitle || r.title || ""),
        escapeCsv(r.clientName || "Individual"),
        escapeCsv(r.status || ""),
        escapeCsv(r.budget ?? 0),
        escapeCsv(r.agreedAmount ?? r.budget ?? 0),
        escapeCsv(r.paid ?? 0),
        escapeCsv(r.outstanding ?? 0),
        escapeCsv(r.deadline ? format(new Date(r.deadline), "yyyy-MM-dd") : ""),
      ]);

      const csvContent = [
        headers.join(","),
        ...csvRows.map((cols) => cols.join(",")),
      ].join("\r\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateStr = format(new Date(), "yyyy-MM-dd");
      link.href = url;
      link.setAttribute("download", `reports-${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${rows.length} rows to reports-${dateStr}.csv`);
    } catch {
      toast.error("Failed to generate CSV export");
    }
  };

  const projectCount = summary.projectCount ?? summary.totalProjects ?? rows.length;
  const totalBudget = summary.totalBudget ?? summary.totalAgreed ?? 0;
  const totalPaid = summary.totalPaid ?? 0;
  const totalOutstanding = summary.totalOutstanding ?? 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Financial statements, project status overviews, collected payments, and receivables.
          </p>
        </div>

        <Button
          onClick={handleExportCsv}
          disabled={loading || rows.length === 0}
          className="gap-2 shrink-0"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Summary Totals Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Project Count */}
        <Card className="shadow-xs hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Projects Count
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Briefcase className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">{projectCount}</div>
            )}
            <p className="text-[11px] text-muted-foreground mt-1">
              Matching active filter criteria
            </p>
          </CardContent>
        </Card>

        {/* Total Budget */}
        <Card className="shadow-xs hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Budget
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Receipt className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold">{formatCurrency(totalBudget)}</div>
            )}
            <p className="text-[11px] text-muted-foreground mt-1">
              Combined agreed project value
            </p>
          </CardContent>
        </Card>

        {/* Total Paid */}
        <Card className="shadow-xs hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Paid
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold text-emerald-600">
                {formatCurrency(totalPaid)}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground mt-1">
              Total payments collected
            </p>
          </CardContent>
        </Card>

        {/* Total Outstanding */}
        <Card className="shadow-xs hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Outstanding
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <CreditCard className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div
                className={`text-2xl font-bold ${
                  totalOutstanding > 0 ? "text-amber-600" : "text-muted-foreground"
                }`}
              >
                {formatCurrency(totalOutstanding)}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground mt-1">
              Receivables remaining due
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar: Client select, Status select, Start date, End date, Reset button */}
      <Card className="p-4 shadow-xs space-y-3 bg-card/60">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-primary" /> Filter Report
          </span>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-7 text-xs text-primary gap-1 hover:text-primary/80"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Filters
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Client Select */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">Client</label>
            <Select
              value={selectedClient}
              onValueChange={(val) => setSelectedClient(val || "all")}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Clients</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.name} {c.companyName ? `(${c.companyName})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Select */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">Status</label>
            <Select
              value={selectedStatus}
              onValueChange={(val) => setSelectedStatus(val || "all")}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Planning">Planning</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="On Hold">On Hold</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Start Date */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">Start Date</label>
            <Input
              type="date"
              placeholder="From Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9 text-xs bg-background"
            />
          </div>

          {/* End Date */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground">End Date</label>
            <Input
              type="date"
              placeholder="To Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 text-xs bg-background"
            />
          </div>
        </div>
      </Card>

      {/* Reports Table */}
      <Card className="shadow-xs overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between space-x-4">
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-6 w-24" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-16 px-4 space-y-3">
              <FileSpreadsheet className="h-10 w-10 text-rose-500 mx-auto mb-2 opacity-80" />
              <h3 className="text-base font-semibold text-rose-600">Failed to load reports</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchReports}>
                Retry
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="text-center py-16 px-4">
              <FileSpreadsheet className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-50" />
              <h3 className="text-base font-semibold">No report records found</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                {hasActiveFilters
                  ? "No projects match the applied filter criteria. Try expanding the date range or resetting filters."
                  : "No projects have been logged in the system yet."}
              </p>
              {hasActiveFilters ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleResetFilters}
                  className="mt-4 gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filters
                </Button>
              ) : (
                <Link href="/projects">
                  <Button size="sm" className="mt-4 gap-1.5 text-xs">
                    <Plus className="h-3.5 w-3.5" />
                    Create Project
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Project</TableHead>
                    <TableHead className="min-w-[180px]">Client</TableHead>
                    <TableHead className="min-w-[120px]">Status</TableHead>
                    <TableHead className="min-w-[120px]">Budget</TableHead>
                    <TableHead className="min-w-[120px]">Paid</TableHead>
                    <TableHead className="min-w-[120px]">Outstanding</TableHead>
                    <TableHead className="min-w-[130px]">Deadline</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const statusClass =
                      statusBadgeStyles[row.status] || "bg-muted text-muted-foreground";
                    const displayTitle = row.projectTitle || row.title || "Untitled Project";

                    return (
                      <TableRow key={row._id} className="hover:bg-muted/40">
                        {/* Project Title */}
                        <TableCell>
                          <Link
                            href={`/projects/${row._id}`}
                            className="font-semibold text-foreground hover:text-primary transition-colors hover:underline block truncate max-w-[220px]"
                            title={displayTitle}
                          >
                            {displayTitle}
                          </Link>
                        </TableCell>

                        {/* Client Name */}
                        <TableCell>
                          <div className="flex flex-col text-xs">
                            {row.clientId ? (
                              <Link
                                href={`/clients/${row.clientId}`}
                                className="font-medium text-foreground hover:text-primary transition-colors hover:underline"
                              >
                                {row.clientName || "Client"}
                              </Link>
                            ) : (
                              <span>{row.clientName || "—"}</span>
                            )}
                            {row.clientCompany && (
                              <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                <Building className="h-3 w-3" />
                                {row.clientCompany}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        {/* Status */}
                        <TableCell>
                          <Badge variant="outline" className={`text-xs ${statusClass}`}>
                            {row.status}
                          </Badge>
                        </TableCell>

                        {/* Budget */}
                        <TableCell className="text-xs font-medium">
                          {formatCurrency(row.budget ?? row.agreedAmount ?? 0)}
                        </TableCell>

                        {/* Paid */}
                        <TableCell className="text-xs font-bold text-emerald-600">
                          {formatCurrency(row.paid ?? 0)}
                        </TableCell>

                        {/* Outstanding */}
                        <TableCell className="text-xs font-bold text-amber-600">
                          {formatCurrency(row.outstanding ?? 0)}
                        </TableCell>

                        {/* Deadline */}
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {row.deadline ? (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(row.deadline), "MMM d, yyyy")}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>

                {/* Summary totals row in footer */}
                <TableFooter className="bg-muted/60 font-semibold border-t-2 border-border">
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="text-right py-3 text-xs uppercase tracking-wide"
                    >
                      Summary Totals ({projectCount} {projectCount === 1 ? "Project" : "Projects"}):
                    </TableCell>
                    <TableCell className="text-xs font-bold py-3">
                      {formatCurrency(totalBudget)}
                    </TableCell>
                    <TableCell className="text-xs font-bold text-emerald-600 py-3">
                      {formatCurrency(totalPaid)}
                    </TableCell>
                    <TableCell className="text-xs font-bold text-amber-600 py-3">
                      {formatCurrency(totalOutstanding)}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
