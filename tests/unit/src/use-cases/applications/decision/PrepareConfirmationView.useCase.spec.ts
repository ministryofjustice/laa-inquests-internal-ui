import { strict as assert } from "assert";
import { PrepareConfirmationViewUseCase } from "#src/use-cases/applications/decision/PrepareConfirmationView.useCase.js";
import { GRANTED_DECISION } from "#src/infrastructure/locales/constants.js";

describe("PrepareConfirmationViewUseCase", () => {
  const useCase = new PrepareConfirmationViewUseCase();

  it("returns SUCCESS with the refusal reason code", () => {
    const result = useCase.execute({
      decisionSessionData: {
        overallDecision: "REFUSED",
        refusalReason: "not-in-scope",
        justification: "insufficient evidence",
      },
    });

    assert.equal(result.status, "SUCCESS");
    assert.deepEqual(result.data, {
      proceeding: {
        overallDecision: "REFUSED",
        refusalReason: "not-in-scope",
        justification: "insufficient evidence",
      },
      overallDecision: "REFUSED",
      refusalReason: "not-in-scope",
      justification: "insufficient evidence",
      certificateStartDate: undefined,
    });
  });

  it("formats the certificate start date for a granted decision", () => {
    const result = useCase.execute({
      decisionSessionData: {
        overallDecision: GRANTED_DECISION,
        certificateStartDateDay: "1",
        certificateStartDateMonth: "1",
        certificateStartDateYear: "2020",
      },
    });

    assert.equal(result.status, "SUCCESS");
    assert.equal(result.data.certificateStartDate, "01 January 2020");
  });
});
