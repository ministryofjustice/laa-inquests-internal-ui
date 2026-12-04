import type { ClaimDetail } from "#src/adaptors/models/claim.types.js";
import {
  ASSESSED_CLAIM_DECISIONS,
  CLAIM_DECISION_STATUSES,
  CLAIM_STATUSES,
  DISPOSITION,
  INQUEST_OUTCOMES,
  PLACEHOLDER_VALUE,
} from "#src/infrastructure/locales/constants.js";
import type { ApplicationPort } from "#src/ports/inquests-api/applications/ApplicationAPI/ApplicationAPI.port.js";
import type { ClaimsPort } from "#src/ports/inquests-api/claims/ClaimsAPI/ClaimsAPI.port.js";
import { formatDate } from "#src/utils/dateFormatter.js";
import { formatCurrency, formatFileSize } from "#src/utils/formatter.js";
import { mapClaimType } from "#src/utils/claim.js";

interface BuildClaimAssessmentViewInput {
  laaReference: string;
  claimReference: string;
  accessToken?: string;
}

export interface ClaimAssessmentEvidenceRow {
  fileName: string;
  fileFormat: string;
  fileSize: string;
  viewHref: string;
  downloadHref: string;
}

export interface ClaimAssessmentFinalOrNilBillDetails {
  claimCostTemplateFile?: ClaimCostBreakdownRow;
  supportingEvidence: ClaimAssessmentEvidenceRow[];
  counsel?: {
    numberInstructed: string;
    hasBeenPaid: string;
    lastWorkingDate: string;
  };
  inquestDetails?: {
    outcome: string;
    alternativeFundingPostInquest: string;
  };
  alternativeFundingDetails?: {
    recoveryCostsMade: string;
    previousPreCertificateCosts: string;
    payingParty: string;
  };
  financialRecoveryCosts?: {
    costs: string;
    damages: string;
    interest: string;
    previousPreCertificateCosts: string;
  };
}

export interface ClaimCostBreakdownRow {
  fileName: string;
  fileFormat: string;
  fileSize: string;
  downloadHref: string;
}

export interface AssessmentCostTotals {
  netTotal: string;
  grossTotal: string;
  zeroVatTotal: string;
}

export interface ClaimAssessmentViewData {
  laaReference: string;
  claimReference: string;
  claimStatus: string;
  isAssessed: boolean;
  overview: {
    paymentType: string;
    paymentAmount: string;
    substantiveCertificate: string;
    totalRemaining: string;
  };
  assessmentDetails: {
    profitCosts: AssessmentCostTotals | null;
    disbursementCosts: AssessmentCostTotals | null;
  } | null;
  claimCostBreakdown: ClaimCostBreakdownRow | null;
  supportingEvidence: ClaimAssessmentEvidenceRow[];
  finalOrNilBillDetails?: ClaimAssessmentFinalOrNilBillDetails;
}

export type BuildClaimAssessmentViewResult =
  | { status: "SUCCESS"; data: ClaimAssessmentViewData }
  | { status: "INVALID_INPUT" }
  | { status: "NOT_FOUND" };

export class BuildClaimAssessmentViewUseCase {
  constructor(
    private readonly applicationPort: ApplicationPort,
    private readonly claimsPort: ClaimsPort,
  ) {}

  async execute(
    input: BuildClaimAssessmentViewInput,
  ): Promise<BuildClaimAssessmentViewResult> {
    if (!input.laaReference || !input.claimReference) {
      return { status: "INVALID_INPUT" };
    }

    const [application, claim] = await Promise.all([
      this.applicationPort.getApplication(
        input.laaReference,
        input.accessToken,
      ),
      this.claimsPort.getClaimById(
        input.laaReference,
        input.claimReference,
        input.accessToken,
      ),
    ]);
    if (claim === undefined) return { status: "NOT_FOUND" };

    const substantiveCostLimitation =
      claim.substantiveCostLimitation ??
      application.proceeding.substantiveCostLimitation;

    const decision = claim.claimDecision?.decision;

    return {
      status: "SUCCESS",
      data: {
        laaReference: application.laaReference,
        claimReference: claim.claimReference,
        claimStatus: mapClaimDecision(decision ?? claim.statusId ?? undefined),
        isAssessed: ASSESSED_CLAIM_DECISIONS.includes(decision ?? ""),
        overview: {
          paymentType: mapClaimType(claim.claimTypeId),
          paymentAmount: formatAmount(claim.totalAmount),
          substantiveCertificate: formatAmount(substantiveCostLimitation),
          totalRemaining: formatAmount(claim.totalFundsRemainingAfterClaim),
        },
        assessmentDetails: mapAssessmentDetails(claim),
        claimCostBreakdown: mapClaimCostBreakdown(
          claim,
          input.laaReference,
          input.claimReference,
        ),
        supportingEvidence: mapSupportingEvidence(
          claim,
          input.laaReference,
          input.claimReference,
        ),
        ...(isFinalOrNilBill(claim.claimTypeId)
          ? {
              finalOrNilBillDetails: mapFinalOrNilBillDetails(
                claim,
                input.laaReference,
                input.claimReference,
              ),
            }
          : {}),
      },
    };
  }
}

function mapAssessmentDetails(
  claim: ClaimDetail,
): ClaimAssessmentViewData["assessmentDetails"] {
  const amount = claim.claimDecision?.decisionAmount;
  const profitCosts = mapCostTotals(
    amount?.profitCostNet,
    amount?.profitCostGross,
    amount?.profitCostVatZero,
  );
  const disbursementCosts = mapCostTotals(
    amount?.disbursementNet,
    amount?.disbursementGross,
    amount?.disbursementVatZero,
  );

  if (profitCosts === null && disbursementCosts === null) {
    return null;
  }

  return { profitCosts, disbursementCosts };
}

// A cost card is only shown when at least one of its amounts was assessed.
function mapCostTotals(
  net: string | null | undefined,
  gross: string | null | undefined,
  zeroVat: string | null | undefined,
): AssessmentCostTotals | null {
  if (![net, gross, zeroVat].some(hasValue)) {
    return null;
  }

  return {
    netTotal: formatAmount(net),
    grossTotal: formatAmount(gross),
    zeroVatTotal: formatAmount(zeroVat),
  };
}

function isFinalOrNilBill(claimTypeId: string): boolean {
  return claimTypeId === "FINAL_BILL" || claimTypeId === "NIL_BILL";
}

function mapClaimDecision(decision: string | undefined): string {
  if (!decision) {
    return CLAIM_STATUSES.SUBMITTED;
  }

  return (
    (CLAIM_DECISION_STATUSES as Partial<Record<string, string>>)[decision] ??
    (CLAIM_STATUSES as Partial<Record<string, string>>)[decision] ??
    decision
  );
}

export function formatAmount(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined || value === "") {
    return PLACEHOLDER_VALUE;
  }

  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) {
    return PLACEHOLDER_VALUE;
  }

  return formatCurrency(numericValue);
}

function formatCounselCount(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return PLACEHOLDER_VALUE;
  }

  return String(value);
}

function formatInquestOutcomes(outcomes: string[] | null | undefined): string {
  if (outcomes === null || outcomes === undefined || outcomes.length === 0) {
    return PLACEHOLDER_VALUE;
  }

  return outcomes
    .map(
      (outcome) =>
        (INQUEST_OUTCOMES as Record<string, string>)[outcome] ?? outcome,
    )
    .join(", ");
}

function formatBoolean(value: boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return PLACEHOLDER_VALUE;
  }

  if (value) {
    return "Yes";
  }

  return "No";
}

function hasValue(
  value: string | number | boolean | null | undefined,
): boolean {
  return value !== null && value !== undefined && value !== "";
}

// eslint-disable-next-line complexity -- This maps the conditional final and nil bill view sections.
function mapFinalOrNilBillDetails(
  claim: ClaimDetail,
  laaReference: string,
  claimReference: string,
): ClaimAssessmentFinalOrNilBillDetails {
  const supportingEvidence = mapSupportingEvidence(
    claim,
    laaReference,
    claimReference,
  );
  const claimCostTemplateFile = claim.claimCostTemplateFile
    ? mapEvidenceRow(
        claim.claimCostTemplateFile.claimCostTemplateFileName,
        claim.claimCostTemplateFile.claimCostTemplateFileId,
        laaReference,
        claimReference,
        claim.claimCostTemplateFile.fileSize,
      )
    : undefined;

  return {
    claimCostTemplateFile,
    supportingEvidence,
    counsel:
      hasValue(claim.numberOfCounselInstructed) ||
      hasValue(claim.hasCounselBeenPaid)
        ? {
            numberInstructed: formatCounselCount(
              claim.numberOfCounselInstructed,
            ),
            hasBeenPaid: formatBoolean(claim.hasCounselBeenPaid),
            lastWorkingDate: formatDate(claim.lastWorkingDate),
          }
        : undefined,
    inquestDetails:
      hasValue(claim.hasAlternativeFunding) ||
      (claim.inquestOutcomes !== null &&
        claim.inquestOutcomes !== undefined &&
        claim.inquestOutcomes.length > 0)
        ? {
            outcome: formatInquestOutcomes(claim.inquestOutcomes),
            alternativeFundingPostInquest: formatBoolean(
              claim.hasAlternativeFunding,
            ),
          }
        : undefined,
    alternativeFundingDetails:
      claim.hasAlternativeFunding === true
        ? {
            recoveryCostsMade: formatBoolean(claim.hasRecoveryCostsAwarded),
            previousPreCertificateCosts: formatAmount(
              claim.financialRecoveryPreviousPreCertificateCosts,
            ),
            payingParty: claim.payingParty ?? PLACEHOLDER_VALUE,
          }
        : undefined,
    financialRecoveryCosts:
      hasValue(claim.financialRecoveryCost) ||
      hasValue(claim.financialRecoveryDamages) ||
      hasValue(claim.financialRecoveryInterest) ||
      hasValue(claim.financialRecoveryPreviousPreCertificateCosts)
        ? {
            costs: formatAmount(claim.financialRecoveryCost),
            damages: formatAmount(claim.financialRecoveryDamages),
            interest: formatAmount(claim.financialRecoveryInterest),
            previousPreCertificateCosts: formatAmount(
              claim.financialRecoveryPreviousPreCertificateCosts,
            ),
          }
        : undefined,
  };
}

function mapSupportingEvidence(
  claim: ClaimDetail,
  laaReference: string,
  claimReference: string,
): ClaimAssessmentEvidenceRow[] {
  if (claim.claimEvidence === undefined || claim.claimEvidence.length === 0) {
    return [];
  }

  return claim.claimEvidence.map((evidence) =>
    mapEvidenceRow(
      evidence.fileName,
      evidence.claimEvidenceId,
      laaReference,
      claimReference,
      evidence.fileSize,
    ),
  );
}

function getFileFormat(fileName: string): string {
  const extensionStart = fileName.lastIndexOf(".");

  return extensionStart === -1
    ? ""
    : fileName.slice(extensionStart + 1).toLowerCase();
}

function mapEvidenceRow(
  fileName: string,
  evidenceId: string,
  laaReference: string,
  claimReference: string,
  fileSize: number | null | undefined,
): ClaimAssessmentEvidenceRow {
  const basePath = `/applications/${encodeURIComponent(laaReference)}/claims/${encodeURIComponent(claimReference)}/evidence`;

  return {
    fileName,
    fileFormat: getFileFormat(fileName),
    fileSize: formatFileSize(fileSize),
    viewHref: `${basePath}/${encodeURIComponent(evidenceId)}?disposition=${DISPOSITION.INLINE}`,
    downloadHref: `${basePath}/${encodeURIComponent(evidenceId)}?disposition=${DISPOSITION.ATTACHMENT}`,
  };
}

function mapClaimCostBreakdown(
  claim: ClaimDetail,
  laaReference: string,
  claimReference: string,
): ClaimCostBreakdownRow | null {
  const { claimCostTemplateFile: costTemplateFile } = claim;

  if (!costTemplateFile) {
    return null;
  }

  const basePath = `/applications/${encodeURIComponent(laaReference)}/claims/${encodeURIComponent(claimReference)}/evidence`;

  return {
    fileName: costTemplateFile.claimCostTemplateFileName,
    fileFormat: getFileFormat(costTemplateFile.claimCostTemplateFileName),
    fileSize: formatFileSize(costTemplateFile.fileSize),
    downloadHref: `${basePath}/${encodeURIComponent(costTemplateFile.claimCostTemplateFileId)}?disposition=${DISPOSITION.ATTACHMENT}`,
  };
}
