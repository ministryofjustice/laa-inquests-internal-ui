import type {
  ClaimAssessmentFinalOrNilBillDetails,
  ClaimAssessmentViewData,
} from "#src/use-cases/applications/claims/BuildClaimAssessmentView.useCase.js";
import { labelForCode } from "#src/adaptors/presenters/utils/codeLabel.js";
import { t } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import { PLACEHOLDER_VALUE } from "#src/infrastructure/locales/constants.js";

type FinalOrNilBillDetailsView = Omit<
  ClaimAssessmentFinalOrNilBillDetails,
  "counsel" | "inquestDetails" | "alternativeFundingDetails"
> & {
  counsel?: {
    numberInstructed: string;
    hasBeenPaid: string;
    lastWorkingDate: string;
  };
  inquestDetails?: { outcome: string; alternativeFundingPostInquest: string };
  alternativeFundingDetails?: {
    recoveryCostsMade: string;
    previousPreCertificateCosts: string;
    payingParty: string;
  };
};

export type ClaimAssessmentView = Omit<
  ClaimAssessmentViewData,
  "overview" | "finalOrNilBillDetails"
> & {
  overview: {
    paymentType: string;
    paymentAmount: string;
    substantiveCertificate: string;
    totalRemaining: string;
  };
  finalOrNilBillDetails?: FinalOrNilBillDetailsView;
};

function formatAnswer(answer: boolean | null): string {
  if (answer === null) {
    return PLACEHOLDER_VALUE;
  }
  return answer ? t("common.yes") : t("common.no");
}

function formatInquestOutcomes(outcomes: string[]): string {
  if (outcomes.length === 0) {
    return PLACEHOLDER_VALUE;
  }
  return outcomes
    .map((outcome) => labelForCode("inquestOutcome", outcome))
    .join(", ");
}

function formatFinalOrNilBillDetails(
  details: ClaimAssessmentFinalOrNilBillDetails,
): FinalOrNilBillDetailsView {
  const { counsel, inquestDetails, alternativeFundingDetails, ...rest } =
    details;

  return {
    ...rest,
    counsel: counsel && {
      ...counsel,
      hasBeenPaid: formatAnswer(counsel.hasBeenPaid),
    },
    inquestDetails: inquestDetails && {
      outcome: formatInquestOutcomes(inquestDetails.outcomes),
      alternativeFundingPostInquest: formatAnswer(
        inquestDetails.alternativeFundingPostInquest,
      ),
    },
    alternativeFundingDetails: alternativeFundingDetails && {
      ...alternativeFundingDetails,
      recoveryCostsMade: formatAnswer(
        alternativeFundingDetails.recoveryCostsMade,
      ),
    },
  };
}

export function formatClaimAssessmentView(
  data: ClaimAssessmentViewData,
): ClaimAssessmentView {
  const { overview, finalOrNilBillDetails, ...rest } = data;
  const { claimType, ...amounts } = overview;

  return {
    ...rest,
    claimStatus: labelForCode("claimStatus", data.claimStatus),
    overview: {
      paymentType: labelForCode("claimType", claimType),
      ...amounts,
    },
    ...(finalOrNilBillDetails && {
      finalOrNilBillDetails: formatFinalOrNilBillDetails(finalOrNilBillDetails),
    }),
  };
}
