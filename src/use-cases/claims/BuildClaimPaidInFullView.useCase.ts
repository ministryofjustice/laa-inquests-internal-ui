import type { ClaimsPort } from "#src/ports/inquests-api/claims/ClaimsAPI/ClaimsAPI.port.js";
import { CLAIM_TYPE_CODES } from "#src/infrastructure/locales/constants.js";

interface BuildClaimPaidInFullViewInput {
  laaReference: string;
  claimReference: string;
  accessToken?: string;
}

export interface ClaimPaidInFullViewData {
  claimType: string;
}

export type BuildClaimPaidInFullViewResult =
  | { status: "SUCCESS"; data: ClaimPaidInFullViewData }
  | { status: "INVALID_INPUT" }
  | { status: "NOT_FOUND" }
  | { status: "INVALID_CLAIM_TYPE" };

export class BuildClaimPaidInFullViewUseCase {
  constructor(private readonly claimsPort: ClaimsPort) {}

  async execute(
    input: BuildClaimPaidInFullViewInput,
  ): Promise<BuildClaimPaidInFullViewResult> {
    if (!input.laaReference || !input.claimReference) {
      return { status: "INVALID_INPUT" };
    }

    const claim = await this.claimsPort.getClaimById(
      input.laaReference,
      input.claimReference,
      input.accessToken,
    );
    if (claim === undefined) return { status: "NOT_FOUND" };

    if (!CLAIM_TYPE_CODES.includes(claim.claimTypeId)) {
      return { status: "INVALID_CLAIM_TYPE" };
    }

    return {
      status: "SUCCESS",
      data: {
        claimType: claim.claimTypeId,
      },
    };
  }
}
