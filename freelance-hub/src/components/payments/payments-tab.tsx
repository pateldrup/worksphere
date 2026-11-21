"use client";

import { useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Plus,
  CreditCard,
  CheckCircle2,
  Clock,
  MoreVertical,
  Pencil,
  Trash2,
  Calendar,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { PaymentDialog } from "@/components/payments/payment-dialog";
import { formatCurrency } from "@/lib/utils";

const statusConfig: Record<string, { label: string; class: string }> = {
  Unpaid: { label: "Unpaid", class: "bg-slate-500/10 text-slate-600 border-slate-500/20" },
  "Partially Paid": { label: "Partially Paid", class: "bg-amber-500/10 text-amber-600 border-amber-500/20 font-semibold" },
  "Fully Paid": { label: "Fully Paid", class: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-semibold" },
};

interface PaymentsTabProps {
  projectId: string;
  initialPayments: any[];
  initialFinancials: {
    agreedAmount: number;
    paidAmount: number;
    outstanding: number;
    paymentStatus: string;
    paymentProgress?: number;
  };
  onFinancialsChange?: (stats: any) => void;
}

export function PaymentsTab({
  projectId,
  initialPayments,
  initialFinancials,
  onFinancialsChange,
}: PaymentsTabProps) {
  const [payments, setPayments] = useState<any[]>(initialPayments);
  const [stats, setStats] = useState(initialFinancials);

  // Dialog states
  const [isRecordOpen, setIsRecordOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<any | null>(null);
  const [deletingPayment, setDeletingPayment] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handlePaymentSaved = (resData: any) => {
    const updatedPayment = resData.payment || resData;
    const updatedStats = resData.stats;

    setPayments((prev) => {
      const exists = prev.some((p) => p._id === updatedPayment._id);
      if (exists) {
        return prev.map((p) =>
          p._id === updatedPayment._id ? updatedPayment : p
        );
      }
      return [updatedPayment, ...prev];
    });

    if (updatedStats) {
      setStats(updatedStats);
      if (onFinancialsChange) onFinancialsChange(updatedStats);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPayment) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/payments/${deletingPayment._id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete payment");

      setPayments((prev) => prev.filter((p) => p._id !== deletingPayment._id));
      if (data.data?.stats) {
        setStats(data.data.stats);
        if (onFinancialsChange) onFinancialsChange(data.data.stats);
      }

      toast.success("Payment record deleted");
      setDeletingPayment(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete payment");
    } finally {
      setIsDeleting(false);
    }
  };

  const statusBadge =
    statusConfig[stats.paymentStatus] || statusConfig.Unpaid;

  const paymentPct =
    stats.agreedAmount > 0
      ? Math.min(100, Math.round((stats.paidAmount / stats.agreedAmount) * 100))
      : 100;

  return (
    <div className="space-y-6">
      {/* Financial Summary 3 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Agreed Total */}
        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Agreed Amount
            </CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats.agreedAmount)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Contract value
            </p>
          </CardContent>
        </Card>

        {/* Total Paid */}
        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Paid
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {formatCurrency(stats.paidAmount)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {paymentPct}% collected to date
            </p>
          </CardContent>
        </Card>

        {/* Outstanding Due */}
        <Card className="shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Outstanding
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                stats.outstanding > 0 ? "text-amber-600" : "text-muted-foreground"
              }`}
            >
              {formatCurrency(stats.outstanding)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Remaining balance due
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Payment Progress Bar with paymentStatus badge */}
      <Card className="shadow-xs bg-card/60">
        <CardContent className="p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm">Payment Collection Progress</span>
              <span className="text-xs font-bold text-primary">
                ({paymentPct}%)
              </span>
              <Badge variant="outline" className={`text-xs ml-1 ${statusBadge.class}`}>
                {statusBadge.label}
              </Badge>
            </div>

            <Button
              onClick={() => setIsRecordOpen(true)}
              size="sm"
              className="gap-1.5 shrink-0"
              disabled={stats.outstanding <= 0}
            >
              <Plus className="h-4 w-4" />
              {stats.outstanding <= 0 ? "Fully Paid" : "Record Payment"}
            </Button>
          </div>

          <Progress value={paymentPct} className="h-2.5 w-full" />
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>Paid: {formatCurrency(stats.paidAmount)}</span>
            <span>Outstanding: {formatCurrency(stats.outstanding)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Payment History Table */}
      <Card className="shadow-xs overflow-hidden">
        <CardHeader className="p-4 pb-2 border-b border-border flex flex-row items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            Transaction History
          </CardTitle>
          <span className="text-xs text-muted-foreground font-normal">
            All amounts formatted in Indian Rupee (₹)
          </span>
        </CardHeader>

        <CardContent className="p-0">
          {payments.length === 0 ? (
            <div className="text-center py-16 px-4">
              <CreditCard className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-50" />
              <h4 className="text-sm font-semibold">No payments recorded yet</h4>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Keep your books up to date by recording client advances, milestone payments, or final invoices.
              </p>
              {stats.outstanding > 0 && (
                <Button
                  size="sm"
                  onClick={() => setIsRecordOpen(true)}
                  className="mt-4 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Record First Payment
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[130px]">Date</TableHead>
                    <TableHead className="min-w-[110px]">Type</TableHead>
                    <TableHead className="min-w-[140px]">Amount</TableHead>
                    <TableHead className="min-w-[150px]">Payment Method</TableHead>
                    <TableHead className="min-w-[200px]">Notes / Ref</TableHead>
                    <TableHead className="text-right w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment._id} className="hover:bg-muted/40">
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {payment.date
                            ? format(new Date(payment.date), "MMM d, yyyy")
                            : "—"}
                        </span>
                      </TableCell>

                      <TableCell>
                        <Badge variant="secondary" className="text-xs font-normal">
                          {payment.type}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-sm font-bold text-emerald-600">
                        {formatCurrency(payment.amount)}
                      </TableCell>

                      <TableCell className="text-xs font-medium text-foreground">
                        {payment.method || "—"}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground max-w-[250px] truncate" title={payment.note}>
                        {payment.note || "—"}
                      </TableCell>

                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label="Payment actions menu"
                            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                            <span className="sr-only">Payment actions</span>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-36">
                            <DropdownMenuItem
                              onClick={() => setEditingPayment(payment)}
                              className="gap-2 text-xs cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit Record
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeletingPayment(payment)}
                              className="gap-2 text-destructive focus:text-destructive text-xs cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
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

      {/* Record / Edit Payment Dialog */}
      <PaymentDialog
        isOpen={isRecordOpen || Boolean(editingPayment)}
        onClose={() => {
          setIsRecordOpen(false);
          setEditingPayment(null);
        }}
        onSuccess={handlePaymentSaved}
        projectId={projectId}
        outstandingBalance={stats.outstanding}
        agreedAmount={stats.agreedAmount}
        paymentToEdit={editingPayment}
      />

      {/* Delete Payment Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingPayment)}
        onOpenChange={(open) => !open && !isDeleting && setDeletingPayment(null)}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Payment Record</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this payment record of{" "}
              <span className="font-bold text-foreground">
                {deletingPayment && formatCurrency(deletingPayment.amount)}
              </span>
              ? This action will adjust the project&apos;s outstanding balance.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingPayment(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
