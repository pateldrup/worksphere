import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency in Indian Rupee (INR - ₹) using standard Intl.NumberFormat.
 *
 * @param amount - Number amount to format
 * @returns Formatted currency string (e.g. ₹50,000)
 */
export function formatCurrency(amount: number = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export const formatCurrencyINR = formatCurrency;

/**
 * Formats a date string or Date object into a readable display string.
 *
 * @param date - Date object, ISO string, or timestamp
 * @param formatStr - Desired date-fns format string (defaults to 'MMM d, yyyy')
 * @returns Formatted date string, or '—' if invalid
 */
export function formatDate(
  date: string | Date | null | undefined,
  formatStr: string = "MMM d, yyyy"
): string {
  if (!date) return "—";
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "—";
    return format(d, formatStr);
  } catch {
    return "—";
  }
}

/**
 * Formats a date into a human-friendly relative distance string (e.g. 'in 3 days', '2 days ago').
 *
 * @param date - Date object or ISO string
 * @returns Relative distance string, or '—' if invalid
 */
export function formatRelativeDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "—";
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return "—";
  }
}
