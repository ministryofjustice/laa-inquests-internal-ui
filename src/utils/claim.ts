import type { ClaimSummary } from "#src/adaptors/models/claims/claim.types.js";

function parseCost(value: string | null | undefined): number | undefined {
  if (value === null || value === undefined || value.trim() === "") {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/**
 * The billed value of a claim, as resolved by the API.
 */
export function getClaimCost(claim: ClaimSummary): number {
  return parseCost(claim.totalAmount) ?? 0;
}
