import { z } from "zod";

const ClaimEvidenceSchema = z.object({
  claimEvidenceId: z.string(),
  fileName: z.string(),
  fileSize: z.number().optional().nullable(),
});

const ClaimCostTemplateFileSchema = z.object({
  claimCostTemplateFileId: z.string(),
  claimCostTemplateFileName: z.string(),
  fileSize: z.number().optional().nullable(),
});

const ClaimDecisionReasonSchema = z.object({
  reasonCode: z.string(),
  justification: z.string().nullable(),
});

const ClaimDecisionAmountSchema = z.object({
  profitCostNet: z.string().optional().nullable(),
  profitCostGross: z.string().optional().nullable(),
  profitCostVatZero: z.string().optional().nullable(),
  disbursementNet: z.string().optional().nullable(),
  disbursementGross: z.string().optional().nullable(),
  disbursementVatZero: z.string().optional().nullable(),
});

const ClaimDecisionSchema = z.object({
  claimDecisionId: z.number(),
  decision: z.string(),
  decisionReasons: z.array(ClaimDecisionReasonSchema).optional().default([]),
  decisionAmount: ClaimDecisionAmountSchema.optional().nullable(),
});

const BaseClaimSchema = z.object({
  claimReference: z.string(),
  claimTypeId: z.string(),
  submissionDate: z.string(),
  totalProfitCostNet: z.string().optional().nullable(),
  totalProfitCostGross: z.string().optional().nullable(),
  totalProfitCostVatZero: z.string().optional().nullable(),
  totalAmount: z.string(),
  totalFundsRemainingAfterClaim: z.string(),
  poaTypeId: z.string().optional().nullable(),
  statusId: z.string().optional().nullable(),
  claimDecisionStatus: z.string().optional().nullable(),
});

export const ClaimSummarySchema = BaseClaimSchema;

export const ClaimDetailSchema = BaseClaimSchema.extend({
  substantiveCostLimitation: z.number().optional().nullable(),
  claimCostTemplateFile: ClaimCostTemplateFileSchema.optional().nullable(),
  claimEvidence: z.array(ClaimEvidenceSchema).optional(),
  claimDecision: ClaimDecisionSchema.optional().nullable(),
  inquestOutcomes: z.array(z.string()).optional().nullable(),
  hasAlternativeFunding: z.boolean().optional().nullable(),
  numberOfCounselInstructed: z
    .union([z.number(), z.string()])
    .optional()
    .nullable(),
  hasCounselBeenPaid: z.boolean().optional().nullable(),
  lastWorkingDate: z.string().optional().nullable(),
  hasRecoveryCostsAwarded: z.boolean().optional().nullable(),
  financialRecoveryPreviousPreCertificateCosts: z
    .string()
    .optional()
    .nullable(),
  financialRecoveryCost: z.string().optional().nullable(),
  financialRecoveryDamages: z.string().optional().nullable(),
  financialRecoveryInterest: z.string().optional().nullable(),
  payingParty: z.string().optional().nullable(),
});

export const ClaimApplicationReferenceSchema = z.object({
  laaReference: z.string(),
});

export const ClaimSummariesSchema = z.array(ClaimSummarySchema);
