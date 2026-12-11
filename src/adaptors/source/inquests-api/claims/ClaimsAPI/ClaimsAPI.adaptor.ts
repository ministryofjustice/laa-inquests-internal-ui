import axios, { type AxiosStatic, type AxiosError } from "axios";
import type {
  ClaimDetail,
  ClaimSummary,
} from "#src/adaptors/models/claims/claim.types.js";
import type {
  ClaimsPort,
  PayInFullClaimData,
  PayInFullClaimResult,
} from "#src/ports/inquests-api/claims/ClaimsAPI/ClaimsAPI.port.js";
import type { Disposition } from "#src/infrastructure/locales/constants.js";
import { logger } from "#src/infrastructure/logging/logger.js";
import { buildInquestsApiHeaders } from "#src/adaptors/source/inquests-api/utils.js";
import {
  getApplicationReferenceByClaimReference,
  getClaimById,
  getClaimEvidence,
  getClaims,
} from "#src/adaptors/source/inquests-api/claims/ClaimsAPI/claimsReadOperations.js";
import {
  classifyClaimsApiHttpFailure,
  getClaimsUpstreamStatusContext,
} from "#src/adaptors/source/inquests-api/claims/ClaimsAPI/claimsApiFailure.js";
import {
  APPLICATION_ERROR_TYPES,
  ApplicationError,
} from "#src/use-cases/common/applicationError.js";
import { PayInFullValidationErrorSchema } from "#src/adaptors/models/payInFullError.schema.js";
import {
  HTTP_BAD_REQUEST,
  HTTP_UNPROCESSABLE_ENTITY,
} from "#src/infrastructure/express/errorConstants.js";

const REJECT_CLAIM_OPERATION = "reject_claim";
const REJECT_CLAIM_ROUTE = "/applications/:id/claims/:claimReference/reject";
const PAY_IN_FULL_CLAIM_OPERATION = "pay_in_full_claim";
const PAY_IN_FULL_CLAIM_ROUTE =
  "/applications/:id/claims/:claimReference/pay-in-full";
const PAY_IN_FULL_VALIDATION_STATUSES = new Set([
  HTTP_BAD_REQUEST,
  HTTP_UNPROCESSABLE_ENTITY,
]);

function extractPayInFullValidationErrorCode(
  error: AxiosError,
): string | undefined {
  const status = error.response?.status;
  if (status === undefined || !PAY_IN_FULL_VALIDATION_STATUSES.has(status)) {
    return undefined;
  }
  const validation = PayInFullValidationErrorSchema.safeParse(
    error.response?.data,
  );
  return validation.success ? validation.data.detail.errorCode : undefined;
}

export class ClaimsAPIAdaptor implements ClaimsPort {
  constructor(
    private readonly http: AxiosStatic = axios,
    private readonly baseUrl: string,
  ) {}

  async getClaims(
    laaReference: string,
    assessed: boolean,
    accessToken: string | undefined,
  ): Promise<ClaimSummary[]> {
    return await getClaims({
      http: this.http,
      baseUrl: this.baseUrl,
      laaReference,
      assessed,
      accessToken,
    });
  }

  async getClaimById(
    laaReference: string,
    claimReference: string,
    accessToken: string | undefined,
  ): Promise<ClaimDetail | undefined> {
    return await getClaimById({
      http: this.http,
      baseUrl: this.baseUrl,
      laaReference,
      claimReference,
      accessToken,
    });
  }

  async getApplicationReferenceByClaimReference(
    claimReference: string,
    accessToken: string | undefined,
  ): Promise<string | undefined> {
    return await getApplicationReferenceByClaimReference({
      http: this.http,
      baseUrl: this.baseUrl,
      claimReference,
      accessToken,
    });
  }

  async getClaimEvidence(
    claimEvidenceId: string,
    disposition: Disposition,
    accessToken: string | undefined,
  ): Promise<
    | {
        data: Buffer;
        contentType: string;
        contentDisposition: string;
      }
    | undefined
  > {
    return await getClaimEvidence({
      http: this.http,
      baseUrl: this.baseUrl,
      claimEvidenceId,
      disposition,
      accessToken,
    });
  }

  async rejectClaim(
    laaReference: string,
    claimReference: string,
    justification: string,
    accessToken: string | undefined,
  ): Promise<void> {
    const startedAt = Date.now();
    if (typeof accessToken !== "string" || accessToken === "") {
      throw new ApplicationError(
        APPLICATION_ERROR_TYPES.AUTHENTICATION_REQUIRED,
        REJECT_CLAIM_OPERATION,
        false,
      );
    }
    try {
      await this.http.patch(
        `${this.baseUrl}/applications/${encodeURIComponent(laaReference)}/claims/${encodeURIComponent(claimReference)}/reject`,
        { justification },
        { headers: buildInquestsApiHeaders(accessToken) },
      );
      logger.logInfo({
        functionName: "claims_api_adaptor",
        message: "Claim rejection submitted upstream",
        extraContext: {
          event: "outbound_api_call",
          operation: REJECT_CLAIM_OPERATION,
          upstream_method: "PATCH",
          upstream_route: REJECT_CLAIM_ROUTE,
          laa_reference: laaReference,
          claim_reference: claimReference,
          duration_ms: Date.now() - startedAt,
        },
      });
    } catch (error) {
      if (!axios.isAxiosError(error)) {
        if (error instanceof Error) throw error;
        throw new ApplicationError(
          APPLICATION_ERROR_TYPES.UPSTREAM_REJECTED,
          REJECT_CLAIM_OPERATION,
          false,
        );
      }
      const classified = classifyClaimsApiHttpFailure(error);
      const failure =
        classified.outcome === "NOT_FOUND"
          ? {
              type: APPLICATION_ERROR_TYPES.UPSTREAM_REJECTED,
              failureReason: "upstream_4xx",
              retryable: false,
              status: classified.status,
            }
          : classified;
      logger.logError({
        functionName: "claims_api_adaptor",
        message: "Claim rejection request failed",
        err: error,
        extraContext: {
          event: "outbound_api_request_failed",
          operation: REJECT_CLAIM_OPERATION,
          upstream_method: "PATCH",
          upstream_route: REJECT_CLAIM_ROUTE,
          ...getClaimsUpstreamStatusContext(failure.status),
          failure_reason: failure.failureReason,
          retryable: failure.retryable,
          duration_ms: Date.now() - startedAt,
          laa_reference: laaReference,
          claim_reference: claimReference,
        },
      });
      throw new ApplicationError(
        failure.type,
        REJECT_CLAIM_OPERATION,
        failure.retryable,
      );
    }
  }

  async payInFullClaim(
    laaReference: string,
    claimReference: string,
    data: PayInFullClaimData,
    accessToken: string | undefined,
  ): Promise<PayInFullClaimResult> {
    const startedAt = Date.now();
    if (typeof accessToken !== "string" || accessToken === "") {
      throw new ApplicationError(
        APPLICATION_ERROR_TYPES.AUTHENTICATION_REQUIRED,
        PAY_IN_FULL_CLAIM_OPERATION,
        false,
      );
    }
    try {
      await this.http.patch(
        `${this.baseUrl}/applications/${encodeURIComponent(laaReference)}/claims/${encodeURIComponent(claimReference)}/pay-in-full`,
        data,
        { headers: buildInquestsApiHeaders(accessToken) },
      );
      logger.logInfo({
        functionName: "claims_api_adaptor",
        message: "Claim pay in full submitted upstream",
        extraContext: {
          event: "outbound_api_call",
          operation: PAY_IN_FULL_CLAIM_OPERATION,
          upstream_method: "PATCH",
          upstream_route: PAY_IN_FULL_CLAIM_ROUTE,
          laa_reference: laaReference,
          claim_reference: claimReference,
          duration_ms: Date.now() - startedAt,
        },
      });
      return { status: "SUCCESS" };
    } catch (error) {
      if (!axios.isAxiosError(error)) {
        if (error instanceof Error) throw error;
        throw new ApplicationError(
          APPLICATION_ERROR_TYPES.UPSTREAM_REJECTED,
          PAY_IN_FULL_CLAIM_OPERATION,
          false,
        );
      }
      const validationErrorCode = extractPayInFullValidationErrorCode(error);
      if (validationErrorCode !== undefined) {
        return { status: "VALIDATION_ERROR", errorCode: validationErrorCode };
      }
      const classified = classifyClaimsApiHttpFailure(error);
      const failure =
        classified.outcome === "NOT_FOUND"
          ? {
              type: APPLICATION_ERROR_TYPES.UPSTREAM_REJECTED,
              failureKind: "upstream_4xx",
              retryable: false,
              status: classified.status,
            }
          : classified;
      logger.logError({
        functionName: "claims_api_adaptor",
        message: "Claim pay in full request failed",
        err: error,
        extraContext: {
          event: "outbound_api_request_failed",
          operation: PAY_IN_FULL_CLAIM_OPERATION,
          upstream_method: "PATCH",
          upstream_route: PAY_IN_FULL_CLAIM_ROUTE,
          ...getClaimsUpstreamStatusContext(failure.status),
          failure_kind: "upstream_5xx",
          retryable: failure.retryable,
          duration_ms: Date.now() - startedAt,
          laa_reference: laaReference,
          claim_reference: claimReference,
        },
      });
      throw new ApplicationError(
        failure.type,
        PAY_IN_FULL_CLAIM_OPERATION,
        failure.retryable,
      );
    }
  }
}
