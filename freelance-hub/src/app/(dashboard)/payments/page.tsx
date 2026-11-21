"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  CreditCard,
  Search,
  Calendar,
  Briefcase,
  IndianRupee,
  Receipt,
  Filter,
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

export default function GlobalPaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [summary, setSummary] = useState({ totalAmount: 0, totalTransactions: 0 });
  const [clients, setClients] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [selectedClient, setSelectedClient] = useState("all");
  const [selectedProject, setSelectedProject] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");

  // Load clients and projects for filter dropdowns
  useEffect(() => {
    async function loadFilterOptions() {
      try {
        const [cRes, pRes] = await Promise.all([
          fetch("/api/clients?limit=100"),
          fetch("/api/projects"),
        ]);
        const cJson = await cRes.json();
        const pJson = await pRes.json();
        if (cRes.ok) setClients(cJson.data.clients || []);
        if (pRes.ok) setProjects(pJson.data.projects || []);
      } catch {
        // Silently handle dropdown filter load failure
      }
    }
    loadFilterOptions();
  }, []);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (selectedClient !== "all") params.set("client", selectedClient);
      if (selectedProject !== "all") params.set("project", selectedProject);
      if (selectedType !== "all") params.set("type", selectedType);
      if (startDate) params.set("from", startDate);
      if (endDate) params.set("to", endDate);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/payments?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to load payments");

      setPayments(data.data.payments || []);
      setSummary(data.data.summary || { totalAmount: 0, totalTransactions: 0 });
    } catch (err: any) {
      const msg = err.message || "Failed to fetch payments";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedClient, selectedProject, selectedType, startDate, endDate, search]);

  useEffect(() => {
    document.title = "Payments & Revenue | FreelanceHub";
    const timer = setTimeout(() => {
      fetchPayments();
    }, 250);

    return () => clearTimeout(timer);
  }, [fetchPayments]);

  const handleResetFilters = () => {
    setSelectedClient("all");
    setSelectedProject("all");
    setSelectedType("all");
    setStartDate("");
    setEndDate("");
    setSearch("");
  };

  const hasActiveFilters =
    selectedClient !== "all" ||
    selectedProject !== "all" ||
    selectedType !== "all" ||
    startDate !== "" ||
    endDate !== "" ||
    search !== "";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Payments & Revenue</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Complete ledger of received client advances, milestone disbursements, and final project settlements.
        </p>
      </div>

      {/* Top Financial KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Revenue Collected
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {formatCurrency(summary.totalAmount)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Sum of filtered transactions
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Transactions
            </CardTitle>
            <Receipt className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.totalTransactions}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Total individual receipts logged
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Average Receipt Value
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                summary.totalTransactions > 0
                  ? summary.totalAmount / summary.totalTransactions
                  : 0
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Average collection per transaction
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Toolbar */}
      <Card className="p-4 shadow-xs space-y-3 bg-card/60">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-primary" /> Filter Transactions
          </span>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-7 text-xs text-primary"
            >
              Reset Filters
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Client Filter */}
          <Select value={selectedClient} onValueChange={(val) => setSelectedClient(val || "all")}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="All Clients" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Clients</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c._id} value={c._id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Project Filter */}
          <Select value={selectedProject} onValueChange={(val) => setSelectedProject(val || "all")}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="All Projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p._id} value={p._id}>
                  {p.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Type Filter */}
          <Select value={selectedType} onValueChange={(val) => setSelectedType(val || "all")}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="All Payment Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Advance">Advance</SelectItem>
              <SelectItem value="Milestone">Milestone</SelectItem>
              <SelectItem value="Final">Final</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>

          {/* Start Date */}
          <Input
            type="date"
            placeholder="From Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 text-xs bg-background"
          />

          {/* End Date */}
          <Input
            type="date"
            placeholder="To Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 text-xs bg-background"
          />
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search by payment method, UTR reference, or transaction note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs bg-background"
          />
        </div>
      </Card>

      {/* Global Payments Table */}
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
              <Receipt className="h-10 w-10 text-rose-500 mx-auto mb-2 opacity-80" />
              <h3 className="text-base font-semibold text-rose-600">Failed to load payments</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchPayments}>
                Retry
              </Button>
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-16 px-4">
              <Receipt className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-50" />
              <h3 className="text-base font-semibold">No payments found</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                {hasActiveFilters
                  ? "No payments match your selected filter criteria. Try resetting the filters."
                  : "No payments have been recorded across your projects yet."}
              </p>
              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleResetFilters}
                  className="mt-4"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[120px]">Date</TableHead>
                    <TableHead className="min-w-[180px]">Client</TableHead>
                    <TableHead className="min-w-[200px]">Project</TableHead>
                    <TableHead className="min-w-[110px]">Type</TableHead>
                    <TableHead className="min-w-[130px]">Amount</TableHead>
                    <TableHead className="min-w-[150px]">Method</TableHead>
                    <TableHead className="min-w-[180px]">Reference / Note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p._id} className="hover:bg-muted/40">
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {p.date ? format(new Date(p.date), "MMM d, yyyy") : "—"}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col text-xs">
                          {p.client ? (
                            <Link
                              href={`/clients/${p.client._id}`}
                              className="font-semibold text-foreground hover:text-primary transition-colors hover:underline"
                            >
                              {p.client.name}
                            </Link>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                          {p.client?.companyName && (
                            <span className="text-[11px] text-muted-foreground">
                              {p.client.companyName}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        {p.project ? (
                          <Link
                            href={`/projects/${p.project._id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:text-primary transition-colors"
                          >
                            <Briefcase className="h-3 w-3 text-muted-foreground shrink-0" />
                            <span className="truncate max-w-[180px]">{p.project.title}</span>
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <Badge variant="secondary" className="text-xs font-normal">
                          {p.type}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-sm font-bold text-emerald-600">
                        {formatCurrency(p.amount)}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {p.method || "—"}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate" title={p.note}>
                        {p.note || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>

                {/* Total Summary Row at the Bottom */}
                <TableFooter className="bg-muted/50 font-semibold border-t-2 border-border">
                  <TableRow>
                    <TableCell colSpan={4} className="text-right py-3 text-xs uppercase tracking-wide">
                      Total ({summary.totalTransactions} {summary.totalTransactions === 1 ? "Transaction" : "Transactions"}):
                    </TableCell>
                    <TableCell className="text-base font-bold text-emerald-600 py-3">
                      {formatCurrency(summary.totalAmount)}
                    </TableCell>
                    <TableCell colSpan={2} />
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
