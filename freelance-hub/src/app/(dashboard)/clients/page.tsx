"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Search,
  Plus,
  Building,
  Mail,
  Phone,
  ExternalLink,
  MoreVertical,
  Pencil,
  Trash2,
  Eye,
  UserX,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ClientDialog } from "@/components/clients/client-dialog";
import { DeleteClientDialog } from "@/components/clients/delete-client-dialog";

export default function ClientsPage() {
  const router = useRouter();
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  // Modal dialog states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<any | null>(null);
  const [deletingClient, setDeletingClient] = useState<any | null>(null);

  const fetchClients = useCallback(async (searchQuery = "", pageNum = 1) => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (searchQuery) params.set("search", searchQuery);
      params.set("page", pageNum.toString());
      params.set("limit", "10");

      const res = await fetch(`/api/clients?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch clients");
      }

      setClients(data.data.clients || []);
      setPagination(data.data.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err: any) {
      const msg = err.message || "Failed to load clients";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch and debounce on search
  useEffect(() => {
    document.title = "Clients | FreelanceHub";
    const timer = setTimeout(() => {
      fetchClients(search, 1);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, fetchClients]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">Clients</h1>
            <Badge variant="secondary" className="font-semibold text-xs">
              {pagination.total} {pagination.total === 1 ? "Client" : "Clients"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your client accounts, active contracts, and billing records.
          </p>
        </div>

        <Button onClick={() => setIsAddOpen(true)} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" />
          Add Client
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background"
          />
        </div>
      </div>

      {/* Client List / Table */}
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
                  <Skeleton className="h-8 w-24" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-16 px-4 space-y-3">
              <div className="h-12 w-12 rounded-full bg-rose-500/10 text-rose-600 flex items-center justify-center mx-auto mb-2">
                <UserX className="h-6 w-6" />
              </div>
              <h3 className="text-base font-semibold text-rose-600">Failed to load clients</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">{error}</p>
              <Button variant="outline" size="sm" onClick={() => fetchClients(search, pagination.page)}>
                Retry
              </Button>
            </div>
          ) : clients.length === 0 ? (
            <div className="text-center py-16 px-4">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3 text-muted-foreground">
                <UserX className="h-6 w-6" />
              </div>
              <h3 className="text-base font-semibold">No clients found</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                {search
                  ? `No clients matched "${search}". Try adjusting your search query.`
                  : "You haven't added any clients yet. Click below to add your first client."}
              </p>
              <div className="mt-5">
                {search ? (
                  <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                    Clear Search
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => setIsAddOpen(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Client
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Client / Company</TableHead>
                    <TableHead className="min-w-[220px]">Contact Info</TableHead>
                    <TableHead className="min-w-[180px]">Location & Web</TableHead>
                    <TableHead className="min-w-[120px]">Created</TableHead>
                    <TableHead className="text-right w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clients.map((client) => (
                    <TableRow key={client._id} className="hover:bg-muted/40">
                      {/* Name & Company */}
                      <TableCell>
                        <div className="flex flex-col">
                          <Link
                            href={`/clients/${client._id}`}
                            className="font-semibold text-foreground hover:text-primary transition-colors hover:underline"
                          >
                            {client.name}
                          </Link>
                          {client.companyName ? (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                              <Building className="h-3 w-3" />
                              {client.companyName}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground/60 italic">Individual</span>
                          )}
                        </div>
                      </TableCell>

                      {/* Contact Info */}
                      <TableCell>
                        <div className="flex flex-col gap-0.5 text-xs">
                          <a
                            href={`mailto:${client.email}`}
                            className="flex items-center gap-1.5 text-foreground hover:text-primary transition-colors"
                          >
                            <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span>{client.email}</span>
                          </a>
                          {client.phone && (
                            <a
                              href={`tel:${client.phone}`}
                              className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                            >
                              <Phone className="h-3.5 w-3.5 shrink-0" />
                              <span>{client.phone}</span>
                            </a>
                          )}
                        </div>
                      </TableCell>

                      {/* Location & Web */}
                      <TableCell>
                        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                          {client.contactDetails?.website && (
                            <a
                              href={client.contactDetails.website}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-primary hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span className="truncate max-w-[150px]">
                                {client.contactDetails.website.replace(/^https?:\/\//, "")}
                              </span>
                            </a>
                          )}
                          {client.contactDetails?.address ? (
                            <span className="truncate max-w-[200px]" title={client.contactDetails.address}>
                              {client.contactDetails.address}
                            </span>
                          ) : (
                            !client.contactDetails?.website && (
                              <span className="text-muted-foreground/50">—</span>
                            )
                          )}
                        </div>
                      </TableCell>

                      {/* Date */}
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {client.createdAt
                          ? format(new Date(client.createdAt), "MMM d, yyyy")
                          : "—"}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer">
                            <MoreVertical className="h-4 w-4" />
                            <span className="sr-only">Actions</span>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem
                              onClick={() => router.push(`/clients/${client._id}`)}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                              <span>View Profile</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setEditingClient(client)}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                              <span>Edit Client</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeletingClient(client)}
                              className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground px-2">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => fetchClients(search, pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchClients(search, pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Add / Edit Client Dialog */}
      <ClientDialog
        isOpen={isAddOpen || Boolean(editingClient)}
        onClose={() => {
          setIsAddOpen(false);
          setEditingClient(null);
        }}
        onSuccess={() => fetchClients(search, pagination.page)}
        clientToEdit={editingClient}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteClientDialog
        isOpen={Boolean(deletingClient)}
        onClose={() => setDeletingClient(null)}
        onSuccess={() => fetchClients(search, pagination.page)}
        client={deletingClient}
      />
    </div>
  );
}
