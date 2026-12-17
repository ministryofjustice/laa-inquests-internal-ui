import { strict as assert } from "assert";
import { ProcessCertificateStartDateUseCase } from "#src/use-cases/applications/decision/ProcessCertificateStartDate.useCase.js";
import { GRANTED_DECISION } from "#src/infrastructure/locales/constants.js";
import { copy } from "#tests/unit/helpers/copy.js";

describe("ProcessCertificateStartDateUseCase", () => {
  const useCase = new ProcessCertificateStartDateUseCase();

  it("returns VALIDATION_FAILED with errors and merged date parts", () => {
    const errors = {
      certificateStartDate: {
        text: copy(
          "pages.decision.certificateStartDate.validationErrors.notEmpty",
        ),
      },
    };

    const result = useCase.execute({
      option: "another-date",
      day: "",
      month: "",
      year: "",
      validate: () => errors,
      existingSessionData: { overallDecision: GRANTED_DECISION },
    });

    assert.equal(result.status, "VALIDATION_FAILED");
    assert.deepEqual(result.validationErrors, errors);
    assert.deepEqual(result.data, {
      overallDecision: GRANTED_DECISION,
      certificateStartDateOption: "another-date",
      certificateStartDateDay: "",
      certificateStartDateMonth: "",
      certificateStartDateYear: "",
    });
  });

  it("returns SUCCESS with merged certificate start date parts", () => {
    const result = useCase.execute({
      option: "another-date",
      day: "1",
      month: "1",
      year: "2020",
      validate: () => ({}),
      existingSessionData: { overallDecision: GRANTED_DECISION },
    });

    assert.equal(result.status, "SUCCESS");
    assert.deepEqual(result.data, {
      overallDecision: GRANTED_DECISION,
      certificateStartDateOption: "another-date",
      certificateStartDateDay: "1",
      certificateStartDateMonth: "1",
      certificateStartDateYear: "2020",
    });
  });

  it("returns trimmed date parts when the input contains surrounding spaces", () => {
    const result = useCase.execute({
      option: "another-date",
      day: " 1 ",
      month: " 1 ",
      year: " 2020 ",
      validate: () => ({}),
    });

    assert.equal(result.status, "SUCCESS");
    assert.deepEqual(result.data, {
      certificateStartDateOption: "another-date",
      certificateStartDateDay: "1",
      certificateStartDateMonth: "1",
      certificateStartDateYear: "2020",
    });
  });

  it("propagates validation errors unchanged", () => {
    const error = new Error("unexpected error");

    assert.throws(
      () =>
        useCase.execute({
          option: "another-date",
          day: "1",
          month: "1",
          year: "2020",
          validate: () => {
            throw error;
          },
        }),
      (thrown: unknown) => thrown === error,
    );
  });
});
