"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus } from "lucide-react";

const statusColors: Record<string, string> = {
  Planning: "#3b82f6", // blue
  "In Progress": "#f59e0b", // amber
  "On Hold": "#a855f7", // purple
  Completed: "#10b981", // emerald
  Cancelled: "#f43f5e", // rose
};

interface StatusDonutChartProps {
  distribution: Array<{ status: string; count: number }>;
}

export function StatusDonutChart({ distribution = [] }: StatusDonutChartProps) {
  const hasData = distribution.some((item) => item.count > 0);
  const activeData = distribution.filter((item) => item.count > 0);

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center h-[280px] text-center p-4 border border-dashed rounded-lg border-border">
        <p className="text-xs text-muted-foreground max-w-xs">
          No project data available. Start by creating your first project to view the delivery status distribution.
        </p>
        <Link href="/projects">
          <Button size="sm" variant="outline" className="mt-3 text-xs gap-1">
            <Plus className="h-3 w-3" /> Create Project
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={activeData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={85}
              paddingAngle={4}
              dataKey="count"
              nameKey="status"
            >
              {activeData.map((entry) => (
                <Cell
                  key={entry.status}
                  fill={statusColors[entry.status] || "#64748b"}
                />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const p = payload[0];
                  return (
                    <div className="p-2.5 rounded-lg bg-popover text-popover-foreground text-xs shadow-md border border-border">
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-muted-foreground">
                        {p.value} {p.value === 1 ? "project" : "projects"}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              iconSize={8}
              formatter={(value) => (
                <span className="text-xs text-muted-foreground font-medium mr-2">
                  {value}
                </span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Numerical status count row */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-border/60">
        {distribution.map((item) => (
          <div key={item.status} className="flex items-center gap-1.5 text-xs">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: statusColors[item.status] || "#64748b" }}
            />
            <span className="text-muted-foreground">{item.status}:</span>
            <span className="font-semibold">{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
