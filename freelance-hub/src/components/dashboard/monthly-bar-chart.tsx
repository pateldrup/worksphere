"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CreditCard } from "lucide-react";

interface MonthlyEarningsItem {
  month: string;
  total: number;
  earnings?: number;
  transactions?: number;
}

interface MonthlyBarChartProps {
  data: MonthlyEarningsItem[];
  totalEarnings?: number;
}

function formatCompactINR(val: number): string {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
  return `₹${val}`;
}

export function MonthlyBarChart({
  data = [],
  totalEarnings = 0,
}: MonthlyBarChartProps) {
  const hasEarnings = data.some((item) => (item.total || item.earnings || 0) > 0);

  if (!hasEarnings && totalEarnings === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[280px] text-center p-4 border border-dashed rounded-lg border-border">
        <CreditCard className="h-8 w-8 text-muted-foreground opacity-50 mb-2" />
        <p className="text-xs text-muted-foreground max-w-xs">
          No payments recorded in the last 6 months. Record client transactions in project workspaces to visualize revenue trends.
        </p>
        <Link href="/payments">
          <Button size="sm" variant="outline" className="mt-3 text-xs gap-1">
            View Ledger
          </Button>
        </Link>
      </div>
    );
  }

  // Ensure items have total property
  const chartData = data.map((d) => ({
    ...d,
    total: d.total ?? d.earnings ?? 0,
  }));

  return (
    <div className="space-y-4">
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.25} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              fontSize={11}
              tickMargin={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={11}
              tickFormatter={formatCompactINR}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as MonthlyEarningsItem;
                  const amt = item.total ?? item.earnings ?? 0;
                  return (
                    <div className="p-2.5 rounded-lg bg-popover text-popover-foreground text-xs shadow-md border border-border space-y-1">
                      <p className="font-semibold">{item.month}</p>
                      <p className="text-emerald-600 font-bold">
                        {formatCurrency(amt)}
                      </p>
                      {typeof item.transactions === "number" && (
                        <p className="text-[11px] text-muted-foreground">
                          {item.transactions} {item.transactions === 1 ? "receipt" : "receipts"}
                        </p>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar
              dataKey="total"
              fill="currentColor"
              className="fill-emerald-600 dark:fill-emerald-500"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/60">
        <span>6-Month Trend</span>
        <span className="font-medium text-foreground">
          Total Revenue: <strong className="text-emerald-600">{formatCurrency(totalEarnings)}</strong>
        </span>
      </div>
    </div>
  );
}
