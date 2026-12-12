import { roundToCents } from "@/lib/cost-engine/calculations";
import type { CostAssumptions } from "@/lib/cost-engine/types";

export interface CommittedCapacityResult {
  totalAfter: number;
  savings: number;
}

/**
 * Committed-capacity stage (final).
 *
 * Applies Meterline's HYPOTHETICAL 20% committed-capacity discount
 * (assumption value, shown separately in every report) to the remaining
 * optimized cost. This is a scenario discount, not a provider price.
 */
export function applyCommittedCapacity(
  totalBefore: number,
  assumptions: CostAssumptions,
): CommittedCapacityResult {
  const discount = assumptions.committedCapacityDiscount;
  const totalAfter = roundToCents(totalBefore * (1 - discount));
  return {
    totalAfter,
    savings: Math.max(0, roundToCents(totalBefore - totalAfter)),
  };
}
