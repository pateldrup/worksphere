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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { createClientSchema } from "@/validators/client";

interface ClientDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (client: any) => void;
  clientToEdit?: any | null;
}

export function ClientDialog({
  isOpen,
  onClose,
  onSuccess,
  clientToEdit,
}: ClientDialogProps) {
  const isEditing = Boolean(clientToEdit);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    companyName: "",
    address: "",
    website: "",
    notes: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (clientToEdit) {
      setFormData({
        name: clientToEdit.name || "",
        email: clientToEdit.email || "",
        phone: clientToEdit.phone || "",
        companyName: clientToEdit.companyName || "",
        address: clientToEdit.contactDetails?.address || "",
        website: clientToEdit.contactDetails?.website || "",
        notes: clientToEdit.notes || "",
      });
    } else {
      setFormData({
        name: "",
        email: "",
        phone: "",
        companyName: "",
        address: "",
        website: "",
        notes: "",
      });
    }
    setErrors({});
  }, [clientToEdit, isOpen]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      companyName: formData.companyName.trim(),
      contactDetails: {
        address: formData.address.trim(),
        website: formData.website.trim(),
      },
      notes: formData.notes.trim(),
    };

    // Client-side Zod validation
    const validationResult = createClientSchema.safeParse(payload);
    if (!validationResult.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of validationResult.error.issues) {
        const path = issue.path.join(".");
        if (path === "contactDetails.website") {
          fieldErrors.website = issue.message;
        } else if (path === "contactDetails.address") {
          fieldErrors.address = issue.message;
        } else {
          fieldErrors[String(issue.path[0])] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    try {
      setSubmitting(true);
      const url = isEditing
        ? `/api/clients/${clientToEdit._id}`
        : "/api/clients";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.details) {
          if (Array.isArray(data.details)) {
            const apiErrors: Record<string, string> = {};
            data.details.forEach((item: any) => {
              if (item.path) apiErrors[item.path[0]] = item.message;
            });
            setErrors(apiErrors);
          } else if (typeof data.details === "object") {
            setErrors(data.details);
          }
        }
        throw new Error(data.error || "Failed to save client");
      }

      toast.success(
        isEditing
          ? "Client details updated successfully!"
          : "New client created successfully!"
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
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Client" : "Add New Client"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update client contact information, company, or internal notes."
              : "Enter client contact details to start managing projects and invoices."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Client Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-sm font-medium">
              Client Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              name="name"
              placeholder="e.g. Jane Doe"
              value={formData.name}
              onChange={handleChange}
              disabled={submitting}
              className={errors.name ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {errors.name && (
              <p className="text-xs text-destructive font-medium">{errors.name}</p>
            )}
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="jane@company.com"
                value={formData.email}
                onChange={handleChange}
                disabled={submitting}
                className={errors.email ? "border-destructive focus-visible:ring-destructive" : ""}
              />
              {errors.email && (
                <p className="text-xs text-destructive font-medium">{errors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-sm font-medium">
                Phone Number
              </Label>
              <Input
                id="phone"
                name="phone"
                placeholder="+1 (555) 000-0000"
                value={formData.phone}
                onChange={handleChange}
                disabled={submitting}
              />
              {errors.phone && (
                <p className="text-xs text-destructive font-medium">{errors.phone}</p>
              )}
            </div>
          </div>

          {/* Company & Website */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="companyName" className="text-sm font-medium">
                Company Name
              </Label>
              <Input
                id="companyName"
                name="companyName"
                placeholder="Acme Innovations"
                value={formData.companyName}
                onChange={handleChange}
                disabled={submitting}
              />
              {errors.companyName && (
                <p className="text-xs text-destructive font-medium">
                  {errors.companyName}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="website" className="text-sm font-medium">
                Website
              </Label>
              <Input
                id="website"
                name="website"
                placeholder="https://example.com"
                value={formData.website}
                onChange={handleChange}
                disabled={submitting}
                className={errors.website ? "border-destructive focus-visible:ring-destructive" : ""}
              />
              {errors.website && (
                <p className="text-xs text-destructive font-medium">{errors.website}</p>
              )}
            </div>
          </div>

          {/* Address */}
          <div className="space-y-1.5">
            <Label htmlFor="address" className="text-sm font-medium">
              Office / Billing Address
            </Label>
            <Input
              id="address"
              name="address"
              placeholder="123 Market St, Suite 400, San Francisco, CA"
              value={formData.address}
              onChange={handleChange}
              disabled={submitting}
            />
            {errors.address && (
              <p className="text-xs text-destructive font-medium">{errors.address}</p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-sm font-medium">
              Internal Notes
            </Label>
            <Textarea
              id="notes"
              name="notes"
              rows={3}
              placeholder="Key stakeholders, preferred communication channels, payment terms..."
              value={formData.notes}
              onChange={handleChange}
              disabled={submitting}
            />
            {errors.notes && (
              <p className="text-xs text-destructive font-medium">{errors.notes}</p>
            )}
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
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
                ? "Saving..."
                : isEditing
                ? "Save Changes"
                : "Create Client"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
