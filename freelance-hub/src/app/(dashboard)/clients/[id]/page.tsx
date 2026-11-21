"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  ArrowLeft,
  Building,
  Mail,
  Phone,
  Globe,
  MapPin,
  FileText,
  Calendar,
  Briefcase,
  CreditCard,
  Pencil,
  Trash2,
  DollarSign,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClientDialog } from "@/components/clients/client-dialog";
import { DeleteClientDialog } from "@/components/clients/delete-client-dialog";
import { formatCurrencyINR } from "@/lib/currency";

const statusBadgeStyles: Record<string, string> = {
  Planning: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "In Progress": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "On Hold": "bg-purple-500/10 text-purple-600 border-purple-500/20",
  Completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  Cancelled: "bg-rose-500/10 text-rose-600 border-rose-500/20",
};

export default function ClientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const fetchClientProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/clients/${id}`);
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to load client details");
      }

      setData(json.data);
    } catch (err: any) {
      const msg = err.message || "Failed to load client profile";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchClientProfile();
  }, [fetchClientProfile]);

  useEffect(() => {
    if (data?.client?.name) {
      document.title = `${data.client.name} | FreelanceHub`;
    } else {
      document.title = "Client Profile | FreelanceHub";
    }
  }, [data]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-4 w-1/4" />
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!data?.client) {
    return (
      <div className="py-16 text-center space-y-4">
        <h2 className="text-xl font-bold">{error ? "Error Loading Client" : "Client Not Found"}</h2>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          {error || "The requested client record does not exist or has been removed."}
        </p>
        <div className="flex justify-center gap-3">
          {error && (
            <Button variant="default" onClick={fetchClientProfile}>
              Retry
            </Button>
          )}
          <Link href="/clients">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Clients Directory
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const { client, projects = [], payments = [], stats = {} } = data;

  return (
    <div className="space-y-6">
      {/* Back button and quick actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/clients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Clients
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditOpen(true)}
            className="gap-1.5"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Profile
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setIsDeleteOpen(true)}
            className="gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Client
          </Button>
        </div>
      </div>

      {/* Client Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {client.name}
            </h1>
            {client.companyName && (
              <Badge variant="outline" className="text-xs font-normal gap-1">
                <Building className="h-3 w-3 text-muted-foreground" />
                {client.companyName}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
            <span>Client since {client.createdAt ? format(new Date(client.createdAt), "MMMM d, yyyy") : "—"}</span>
          </p>
        </div>
      </div>

      {/* Financial & Project Overview Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Agreed Budget
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrencyINR(stats.totalAgreed)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Combined value of all projects
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Paid
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {formatCurrencyINR(stats.totalPaid)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Received across all payments
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Outstanding
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                stats.totalOutstanding > 0 ? "text-amber-600" : "text-muted-foreground"
              }`}
            >
              {formatCurrencyINR(stats.totalOutstanding)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Remaining balance due
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Projects Count
            </CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.totalProjects || 0}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {projects.filter((p: any) => p.status === "In Progress").length} active now
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Profile Details & Notes */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Contact Info Card */}
        <Card className="shadow-xs md:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Contact Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <span className="text-muted-foreground block text-[11px]">Email</span>
                <a
                  href={`mailto:${client.email}`}
                  className="font-medium text-foreground hover:text-primary transition-colors"
                >
                  {client.email}
                </a>
              </div>
            </div>

            {client.phone && (
              <div className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="text-muted-foreground block text-[11px]">Phone</span>
                  <a
                    href={`tel:${client.phone}`}
                    className="font-medium text-foreground hover:text-primary transition-colors"
                  >
                    {client.phone}
                  </a>
                </div>
              </div>
            )}

            {client.companyName && (
              <div className="flex items-start gap-2.5">
                <Building className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="text-muted-foreground block text-[11px]">Company</span>
                  <span className="font-medium text-foreground">
                    {client.companyName}
                  </span>
                </div>
              </div>
            )}

            {client.contactDetails?.website && (
              <div className="flex items-start gap-2.5">
                <Globe className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="text-muted-foreground block text-[11px]">Website</span>
                  <a
                    href={client.contactDetails.website}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary hover:underline break-all"
                  >
                    {client.contactDetails.website}
                  </a>
                </div>
              </div>
            )}

            {client.contactDetails?.address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="text-muted-foreground block text-[11px]">Address</span>
                  <span className="font-medium text-foreground">
                    {client.contactDetails.address}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notes Card */}
        <Card className="shadow-xs md:col-span-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Notes & Background
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditOpen(true)}
              className="h-7 text-xs"
            >
              Edit Notes
            </Button>
          </CardHeader>
          <CardContent>
            {client.notes ? (
              <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed">
                {client.notes}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                No notes recorded for this client yet. Use the Edit button to add context, special preferences, or contract details.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabs for Projects and Payments */}
      <Tabs defaultValue="projects" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="projects" className="gap-2">
            <Briefcase className="h-4 w-4" />
            Projects ({projects.length})
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-2">
            <CreditCard className="h-4 w-4" />
            Payments ({payments.length})
          </TabsTrigger>
        </TabsList>

        {/* Projects Tab Content */}
        <TabsContent value="projects" className="mt-4">
          <Card className="shadow-xs overflow-hidden">
            <CardContent className="p-0">
              {projects.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <Briefcase className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                  <h4 className="text-sm font-semibold">No projects yet</h4>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                    No projects have been linked to this client yet.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Project Title</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Budget / Agreed</TableHead>
                        <TableHead>Progress</TableHead>
                        <TableHead>Deadline</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {projects.map((project: any) => {
                        const statusClass =
                          statusBadgeStyles[project.status] ||
                          "bg-muted text-muted-foreground";

                        return (
                          <TableRow key={project._id} className="hover:bg-muted/40">
                            <TableCell className="font-semibold text-foreground">
                              {project.title}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={`text-xs font-medium ${statusClass}`}
                              >
                                {project.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs font-semibold">
                              {formatCurrencyINR(
                                project.agreedAmount || project.budget || 0
                              )}
                            </TableCell>
                            <TableCell className="w-[180px]">
                              <div className="flex items-center gap-2">
                                <Progress
                                  value={project.progress || 0}
                                  className="h-2 flex-1"
                                />
                                <span className="text-xs font-medium text-muted-foreground w-8 text-right">
                                  {project.progress || 0}%
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {project.deadline ? (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {format(new Date(project.deadline), "MMM d, yyyy")}
                                </span>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab Content */}
        <TabsContent value="payments" className="mt-4">
          <Card className="shadow-xs overflow-hidden">
            <CardContent className="p-0">
              {payments.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <CreditCard className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                  <h4 className="text-sm font-semibold">No payments recorded</h4>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                    No payment transactions have been logged for this client yet.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Project</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Note</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((payment: any) => (
                        <TableRow key={payment._id} className="hover:bg-muted/40">
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {payment.date
                              ? format(new Date(payment.date), "MMM d, yyyy")
                              : "—"}
                          </TableCell>
                          <TableCell className="font-medium text-xs">
                            {payment.project?.title || "Direct Payment"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[11px] font-normal">
                              {payment.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs font-bold text-emerald-600">
                            {formatCurrencyINR(payment.amount)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {payment.method || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                            {payment.note || "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Client Dialog */}
      <ClientDialog
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSuccess={() => fetchClientProfile()}
        clientToEdit={client}
      />

      {/* Delete Client Dialog */}
      <DeleteClientDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onSuccess={() => {
          router.push("/clients");
        }}
        client={client}
      />
    </div>
  );
}
