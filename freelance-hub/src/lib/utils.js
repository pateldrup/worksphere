import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency in Indian Rupee (INR - ₹) using standard Intl.NumberFormat.
 *
 * @param {number} amount - Number amount to format
 * @returns {string} Formatted currency string (e.g. ₹50,000)
 */
export function formatCurrency(amount = 0) {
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
 * @param {string|Date|null|undefined} date - Date object, ISO string, or timestamp
 * @param {string} [formatStr='MMM d, yyyy'] - Desired date-fns format string
 * @returns {string} Formatted date string, or '—' if invalid
 */
export function formatDate(date, formatStr = "MMM d, yyyy") {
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
 * @param {string|Date|null|undefined} date - Date object or ISO string
 * @returns {string} Relative distance string, or '—' if invalid
 */
export function formatRelativeDate(date) {
  if (!date) return "—";
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "—";
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return "—";
  }
}
