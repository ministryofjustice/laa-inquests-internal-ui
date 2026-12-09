import type { UseCaseResult } from "#src/use-cases/common/useCaseResult.types.js";
import type { DecisionSessionData } from "#src/use-cases/applications/decision/PrepareDecisionForm.useCase.js";
import { formatDateFromParts } from "#src/utils/dateFormatter.js";

interface PrepareConfirmationViewInput {
  decisionSessionData?: DecisionSessionData | null;
}

interface PrepareConfirmationViewData {
  proceeding: DecisionSessionData;
  overallDecision?: string;
  refusalReason?: string;
  justification?: string;
  certificateStartDate?: string;
}

export class PrepareConfirmationViewUseCase {
  execute(
    input: PrepareConfirmationViewInput,
  ): UseCaseResult<PrepareConfirmationViewData> {
    const decisionSessionData = input.decisionSessionData ?? {};

    return {
      status: "SUCCESS",
      data: {
        proceeding: decisionSessionData,
        overallDecision: decisionSessionData.overallDecision,
        refusalReason: decisionSessionData.refusalReason,
        justification: decisionSessionData.justification,
        certificateStartDate: formatDateFromParts(
          decisionSessionData.certificateStartDateDay,
          decisionSessionData.certificateStartDateMonth,
          decisionSessionData.certificateStartDateYear,
        ),
      },
    };
  }
}
