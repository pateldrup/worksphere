"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface PaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (resData: any) => void;
  projectId: string;
  outstandingBalance: number;
  agreedAmount: number;
  paymentToEdit?: any | null;
}

export function PaymentDialog({
  isOpen,
  onClose,
  onSuccess,
  projectId,
  outstandingBalance,
  agreedAmount,
  paymentToEdit,
}: PaymentDialogProps) {
  const isEditing = Boolean(paymentToEdit);

  // Maximum allowed amount for this payment
  const maxAllowed = isEditing
    ? outstandingBalance + (paymentToEdit?.amount || 0)
    : outstandingBalance;

  const [amount, setAmount] = useState("");
  const [type, setType] = useState("Milestone");
  const [date, setDate] = useState("");
  const [method, setMethod] = useState("");
  const [note, setNote] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [backendError, setBackendError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (paymentToEdit) {
      setAmount(paymentToEdit.amount?.toString() || "");
      setType(paymentToEdit.type || "Milestone");
      setDate(
        paymentToEdit.date
          ? new Date(paymentToEdit.date).toISOString().split("T")[0]
          : ""
      );
      setMethod(paymentToEdit.method || "");
      setNote(paymentToEdit.note || "");
    } else {
      setAmount("");
      setType("Milestone");
      setDate(new Date().toISOString().split("T")[0]);
      setMethod("Bank Transfer");
      setNote("");
    }
    setErrors({});
    setBackendError(null);
  }, [paymentToEdit, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setBackendError(null);

    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      setErrors({ amount: "Please enter a valid positive payment amount." });
      return;
    }

    if (amountNum > maxAllowed) {
      const err = `Payment exceeds outstanding amount of ${formatCurrency(maxAllowed)}`;
      setErrors({ amount: err });
      setBackendError(err);
      return;
    }

    const payload: any = {
      amount: amountNum,
      type,
      method: method.trim(),
      note: note.trim(),
    };

    if (date) {
      payload.date = new Date(date);
    }

    try {
      setSubmitting(true);
      const url = isEditing
        ? `/api/payments/${paymentToEdit._id}`
        : `/api/projects/${projectId}/payments`;
      const methodHttp = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method: methodHttp,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        const errorMsg = data.error || "Failed to record payment";
        setBackendError(errorMsg);
        if (data.details?.attemptedAmount || errorMsg.toLowerCase().includes("exceed")) {
          setErrors({ amount: errorMsg });
        }
        throw new Error(errorMsg);
      }

      toast.success(
        isEditing
          ? "Payment updated successfully!"
          : `Recorded ${formatCurrency(amountNum)} successfully!`
      );
      onSuccess(data.data);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Payment Record" : "Record Project Payment"}
          </DialogTitle>
          <DialogDescription>
            Log client transactions in Indian Rupee (₹). Overpayments beyond the agreed contract value are rejected.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Backend Validation Error Alert */}
          {backendError && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="font-medium">{backendError}</span>
            </div>
          )}

          {/* Outstanding Balance Notice */}
          <div className="p-3 rounded-lg bg-muted/60 border border-border flex items-center justify-between text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Agreed Total</span>
              <span className="font-semibold">{formatCurrency(agreedAmount)}</span>
            </div>
            <div className="text-right">
              <span className="text-muted-foreground block text-[11px]">Remaining Due</span>
              <span className="font-bold text-amber-600">
                {formatCurrency(maxAllowed)}
              </span>
            </div>
          </div>

          {/* Amount (₹) */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-amount" className="text-sm font-medium">
              Amount (₹) <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">
                ₹
              </span>
              <Input
                id="pay-amount"
                type="number"
                step="any"
                min="1"
                max={maxAllowed}
                placeholder="50000"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.amount;
                      return next;
                    });
                  }
                }}
                disabled={submitting}
                className={`pl-8 ${
                  errors.amount ? "border-destructive focus-visible:ring-destructive" : ""
                }`}
              />
            </div>
            {errors.amount && (
              <p className="text-xs text-destructive font-medium">{errors.amount}</p>
            )}
          </div>

          {/* Type & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pay-type" className="text-sm font-medium">
                Payment Type
              </Label>
              <Select
                value={type}
                onValueChange={(val) => setType(val || "Milestone")}
                disabled={submitting}
              >
                <SelectTrigger id="pay-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Advance">Advance (Deposit)</SelectItem>
                  <SelectItem value="Milestone">Milestone</SelectItem>
                  <SelectItem value="Final">Final Payment</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-date" className="text-sm font-medium">
                Payment Date
              </Label>
              <Input
                id="pay-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-method" className="text-sm font-medium">
              Payment Method
            </Label>
            <Input
              id="pay-method"
              placeholder="e.g. Bank Transfer (NEFT/IMPS), UPI, Stripe"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              disabled={submitting}
            />
          </div>

          {/* Note / Transaction Reference */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-note" className="text-sm font-medium">
              Transaction Ref / Notes <span className="text-xs text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea
              id="pay-note"
              rows={2}
              placeholder="Invoice #104, UTR number, or transaction notes..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={submitting}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Recording..."
                : isEditing
                ? "Update Payment"
                : "Record Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
