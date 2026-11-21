"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Briefcase,
  Plus,
  Search,
  Building,
  Calendar,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { formatCurrencyINR } from "@/lib/currency";

const statusBadgeStyles: Record<string, string> = {
  Planning: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "In Progress": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "On Hold": "bg-purple-500/10 text-purple-600 border-purple-500/20",
  Completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  Cancelled: "bg-rose-500/10 text-rose-600 border-rose-500/20",
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [projRes, clientsRes] = await Promise.all([
        fetch("/api/projects"),
        fetch("/api/clients?limit=100"),
      ]);

      const projJson = await projRes.json();
      const clientsJson = await clientsRes.json();

      if (!projRes.ok) throw new Error(projJson.error || "Failed to load projects");
      if (!clientsRes.ok) throw new Error(clientsJson.error || "Failed to load clients");

      setProjects(projJson.data.projects || []);
      setClients(clientsJson.data.clients || []);
    } catch (err: any) {
      const msg = err.message || "Failed to fetch data";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Projects | FreelanceHub";
    fetchData();
  }, [fetchData]);

  const filteredProjects = projects.filter((p) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(term) ||
      p.client?.name?.toLowerCase().includes(term) ||
      p.client?.companyName?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
            <Badge variant="secondary" className="font-semibold text-xs">
              {projects.length} {projects.length === 1 ? "Project" : "Projects"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Track active client contracts, milestones, Kanban task boards, and timelines.
          </p>
        </div>

        <Button
          onClick={() => setIsCreateOpen(true)}
          className="gap-2 shrink-0"
          disabled={clients.length === 0}
        >
          <Plus className="h-4 w-4" />
          Create Project
        </Button>
      </div>

      {clients.length === 0 && !loading && (
        <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 flex items-center justify-between gap-2">
          <span>You need to add a client before creating a project.</span>
          <Link href="/clients">
            <Button size="sm" variant="outline" className="h-7 text-xs">
              Add Client First
            </Button>
          </Link>
        </div>
      )}

      {/* Search */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search projects or clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Card className="shadow-xs text-center py-16 px-4 space-y-3">
          <Briefcase className="h-10 w-10 text-rose-500 mx-auto mb-2 opacity-80" />
          <h3 className="text-base font-semibold text-rose-600">Failed to load projects</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchData}>
            Retry
          </Button>
        </Card>
      ) : filteredProjects.length === 0 ? (
        <Card className="shadow-xs text-center py-16 px-4">
          <Briefcase className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
          <h3 className="text-base font-semibold">No projects found</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            {search
              ? `No projects matched "${search}".`
              : "No projects have been created yet."}
          </p>
          {clients.length > 0 && !search && (
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 gap-2"
            >
              <Plus className="h-4 w-4" />
              Create Project
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => {
            const statusClass =
              statusBadgeStyles[project.status] || "bg-muted text-muted-foreground";

            return (
              <Card
                key={project._id}
                className="shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <CardHeader className="p-5 pb-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className={`text-xs ${statusClass}`}>
                      {project.status}
                    </Badge>
                    <span className="text-xs font-bold text-foreground">
                      {formatCurrencyINR(project.agreedAmount || project.budget)}
                    </span>
                  </div>

                  <CardTitle className="text-base font-bold line-clamp-1 hover:text-primary transition-colors">
                    <Link href={`/projects/${project._id}`}>{project.title}</Link>
                  </CardTitle>

                  {project.client && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Building className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {project.client.name}
                        {project.client.companyName ? ` (${project.client.companyName})` : ""}
                      </span>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="p-5 pt-0 space-y-4">
                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground font-medium">Progress</span>
                      <span className="font-semibold">{project.progress || 0}%</span>
                    </div>
                    <Progress value={project.progress || 0} className="h-2" />
                  </div>

                  {/* Deadline & Workspace Action */}
                  <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      {project.deadline ? (
                        <>
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{format(new Date(project.deadline), "MMM d, yyyy")}</span>
                        </>
                      ) : (
                        <span>No deadline</span>
                      )}
                    </div>

                    <Link
                      href={`/projects/${project._id}`}
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      Workspace <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Project Dialog */}
      <ProjectDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => fetchData()}
        clients={clients}
      />
    </div>
  );
}
