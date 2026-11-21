import { formatCurrencyINR } from "./currency";
import { recalculateProjectProgress, getProjectFinancials } from "./projectStats";

export { formatCurrencyINR, recalculateProjectProgress, getProjectFinancials };

/**
 * Validate whether a proposed payment amount exceeds the project's outstanding balance.
 *
 * Rule:
 *   A payment is rejected if (amount > outstandingBalance)
 *
 * @param {number} proposedAmount - The payment amount being recorded or updated.
 * @param {number} agreedAmount - The total agreed contract value of the project.
 * @param {number} otherPaymentsTotal - Sum of other payments recorded for this project (excluding current payment if updating).
 * @returns {{ valid: boolean, maxAllowed: number, excessAmount: number }}
 */
export function validatePaymentBalance(proposedAmount, agreedAmount, otherPaymentsTotal = 0) {
  const maxAllowed = Math.max(0, agreedAmount - otherPaymentsTotal);
  const valid = proposedAmount <= maxAllowed;
  const excessAmount = valid ? 0 : proposedAmount - maxAllowed;

  return {
    valid,
    maxAllowed,
    excessAmount,
  };
}
