import { strict as assert } from "assert";
import { formatClaimAssessmentView } from "#src/adaptors/presenters/applications/ClaimAssessment.formatter.js";
import type { ClaimAssessmentViewData } from "#src/use-cases/applications/claims/BuildClaimAssessmentView.useCase.js";
import { initializeI18nextSync } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import { PLACEHOLDER_VALUE } from "#src/infrastructure/locales/constants.js";
import { copy } from "#tests/unit/helpers/copy.js";

const buildViewData = (
  overrides: Partial<ClaimAssessmentViewData> = {},
): ClaimAssessmentViewData => ({
  laaReference: "INQ-001",
  claimReference: "INQC-0010-0010",
  claimStatus: "SUBMITTED",
  isAssessed: false,
  overview: {
    claimType: "FINAL_BILL",
    paymentAmount: "£100.00",
    substantiveCertificate: "£500.00",
    totalRemaining: "£400.00",
  },
  assessmentDetails: null,
  claimCostBreakdown: null,
  supportingEvidence: [],
  ...overrides,
});

describe("formatClaimAssessmentView", () => {
  before(() => {
    initializeI18nextSync();
  });

  it("labels the claim status and claim type", () => {
    const view = formatClaimAssessmentView(
      buildViewData({ claimStatus: "PAY_IN_FULL" }),
    );

    assert.equal(
      view.claimStatus,
      copy("common.codes.claimStatus.PAY_IN_FULL"),
    );
    assert.equal(
      view.overview.paymentType,
      copy("common.codes.claimType.FINAL_BILL"),
    );
    assert.equal(view.overview.paymentAmount, "£100.00");
  });

  it("leaves a claim type or status it has no label for as the code", () => {
    const view = formatClaimAssessmentView(
      buildViewData({
        claimStatus: "SOMETHING_NEW",
        overview: {
          claimType: "NEW_BILL",
          paymentAmount: "£1.00",
          substantiveCertificate: "£1.00",
          totalRemaining: "£1.00",
        },
      }),
    );

    assert.equal(view.claimStatus, "SOMETHING_NEW");
    assert.equal(view.overview.paymentType, "NEW_BILL");
  });

  it("leaves the final or nil bill details out when the claim has none", () => {
    const view = formatClaimAssessmentView(buildViewData());

    assert.equal(view.finalOrNilBillDetails, undefined);
  });

  describe("final or nil bill details", () => {
    const withDetails = (
      details: NonNullable<ClaimAssessmentViewData["finalOrNilBillDetails"]>,
    ): ReturnType<typeof formatClaimAssessmentView> =>
      formatClaimAssessmentView(
        buildViewData({ finalOrNilBillDetails: details }),
      );

    it("shows yes or no for answers that are true or false", () => {
      const view = withDetails({
        supportingEvidence: [],
        counsel: {
          numberInstructed: "2",
          hasBeenPaid: true,
          lastWorkingDate: "1 January 2026",
        },
        inquestDetails: { outcomes: [], alternativeFundingPostInquest: false },
        alternativeFundingDetails: {
          recoveryCostsMade: true,
          previousPreCertificateCosts: "£1.00",
          payingParty: "Party",
        },
      });

      assert.equal(
        view.finalOrNilBillDetails?.counsel?.hasBeenPaid,
        copy("common.yes"),
      );
      assert.equal(
        view.finalOrNilBillDetails?.inquestDetails
          ?.alternativeFundingPostInquest,
        copy("common.no"),
      );
      assert.equal(
        view.finalOrNilBillDetails?.alternativeFundingDetails
          ?.recoveryCostsMade,
        copy("common.yes"),
      );
    });

    it("shows a placeholder for an answer that was not given", () => {
      const view = withDetails({
        supportingEvidence: [],
        counsel: {
          numberInstructed: "2",
          hasBeenPaid: null,
          lastWorkingDate: "1 January 2026",
        },
      });

      assert.equal(
        view.finalOrNilBillDetails?.counsel?.hasBeenPaid,
        PLACEHOLDER_VALUE,
      );
    });

    it("lists the labels of the inquest outcomes", () => {
      const view = withDetails({
        supportingEvidence: [],
        inquestDetails: {
          outcomes: ["NATURAL_CAUSES", "SUICIDE", "NEW_OUTCOME"],
          alternativeFundingPostInquest: null,
        },
      });

      assert.equal(
        view.finalOrNilBillDetails?.inquestDetails?.outcome,
        [
          copy("common.codes.inquestOutcome.NATURAL_CAUSES"),
          copy("common.codes.inquestOutcome.SUICIDE"),
          "NEW_OUTCOME",
        ].join(", "),
      );
    });

    it("shows a placeholder when there are no inquest outcomes", () => {
      const view = withDetails({
        supportingEvidence: [],
        inquestDetails: {
          outcomes: [],
          alternativeFundingPostInquest: true,
        },
      });

      assert.equal(
        view.finalOrNilBillDetails?.inquestDetails?.outcome,
        PLACEHOLDER_VALUE,
      );
    });
  });
});
