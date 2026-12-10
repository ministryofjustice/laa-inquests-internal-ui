import { copy } from "#tests/unit/helpers/copy.js";
import { strict as assert } from "assert";
import sinon from "sinon";
import { stubInterface, type StubbedInstance } from "ts-sinon";
import type { Request, Response } from "express";
import { ClaimAssessmentAdaptor } from "#src/adaptors/presenters/applications/ClaimAssessment.adaptor.js";
import type { ApplicationPort } from "#src/ports/inquests-api/applications/ApplicationAPI/ApplicationAPI.port.js";
import type { ClaimsPort } from "#src/ports/inquests-api/claims/ClaimsAPI/ClaimsAPI.port.js";
import { SessionHelper } from "#src/infrastructure/express/session/SessionHelper.js";
import { BuildClaimAssessmentViewUseCase } from "#src/use-cases/applications/claims/BuildClaimAssessmentView.useCase.js";
import { BuildClaimRejectionViewUseCase } from "#src/use-cases/applications/claims/BuildClaimRejectionView.useCase.js";
import { ClaimAssessmentValidator } from "#src/adaptors/presenters/applications/ClaimAssessment.validator.js";
import { ProcessClaimAssessmentUseCase } from "#src/use-cases/applications/claims/ProcessClaimAssessment.useCase.js";
import { ProcessNilBillAndPOAPayInFullDecisionUseCase } from "#src/use-cases/applications/claims/ProcessNilBillAndPOAPayInFullDecision.useCase.js";
import { RejectClaimUseCase } from "#src/use-cases/applications/claims/RejectClaim.useCase.js";
import {
  APPLICATION_ERROR_TYPES,
  ApplicationError,
} from "#src/use-cases/common/applicationError.js";
import type { AssessClaimForm } from "#src/adaptors/presenters/models/form.types.js";
import type {
  ClaimIdParams,
  TypedRequest,
} from "#src/infrastructure/express/api.types.js";
import { logger } from "#src/infrastructure/logging/logger.js";
import { GetClaimEvidenceUseCase } from "#src/use-cases/applications/claims/GetClaimEvidence.useCase.js";

describe("ClaimAssessmentAdaptor", () => {
  let adaptor: ClaimAssessmentAdaptor;
  let requestStub: StubbedInstance<Request>;
  let responseStub: StubbedInstance<Response>;
  let applicationPortStub: StubbedInstance<ApplicationPort>;
  let claimsPortStub: StubbedInstance<ClaimsPort>;
  let sessionHelperStub: StubbedInstance<SessionHelper>;
  let buildClaimAssessmentViewUseCaseStub: StubbedInstance<BuildClaimAssessmentViewUseCase>;
  let validatorStub: StubbedInstance<ClaimAssessmentValidator>;
  let processClaimAssessmentUseCaseStub: StubbedInstance<ProcessClaimAssessmentUseCase>;
  let processNilBillAndPOAPayInFullDecisionUseCaseStub: StubbedInstance<ProcessNilBillAndPOAPayInFullDecisionUseCase>;
  let rejectClaimUseCaseStub: StubbedInstance<RejectClaimUseCase>;
  let buildClaimRejectionViewUseCaseStub: StubbedInstance<BuildClaimRejectionViewUseCase>;

  beforeEach(() => {
    requestStub = stubInterface<Request>();
    responseStub = stubInterface<Response>();
    applicationPortStub = stubInterface<ApplicationPort>();
    claimsPortStub = stubInterface<ClaimsPort>();
    sessionHelperStub = stubInterface<SessionHelper>();
    buildClaimAssessmentViewUseCaseStub =
      stubInterface<BuildClaimAssessmentViewUseCase>();
    validatorStub = stubInterface<ClaimAssessmentValidator>();
    processClaimAssessmentUseCaseStub =
      stubInterface<ProcessClaimAssessmentUseCase>();
    processNilBillAndPOAPayInFullDecisionUseCaseStub =
      stubInterface<ProcessNilBillAndPOAPayInFullDecisionUseCase>();
    rejectClaimUseCaseStub = stubInterface<RejectClaimUseCase>();
    buildClaimRejectionViewUseCaseStub =
      stubInterface<BuildClaimRejectionViewUseCase>();

    buildClaimRejectionViewUseCaseStub.execute.resolves({
      status: "SUCCESS",
      data: { claimType: "PAYMENT_ON_ACCOUNT" },
    });

    buildClaimAssessmentViewUseCaseStub.execute.resolves({
      status: "SUCCESS",
      data: {
        laaReference: "INQ-YYY-YYY",
        claimReference: "INQC-0010-0010",
        claimStatus: "REJECT",
        isAssessed: false,
        overview: {
          claimType: "PAYMENT_ON_ACCOUNT",
          paymentAmount: "£1,200",
          substantiveCertificate: "£10,000",
          totalRemaining: "£10,000",
        },
        assessmentDetails: {
          profitCosts: {
            netTotal: "£1,000",
            grossTotal: "£1,200",
            zeroVatTotal: "-",
          },
          disbursementCosts: null,
        },
        claimCostBreakdown: {
          fileName: "final_bill_costs.xlsx",
          fileFormat: "xlsx",
          fileSize: "",
          downloadHref: "#",
        },
        supportingEvidence: [
          {
            fileName: "claim-evidence-1.pdf",
            fileFormat: "pdf",
            fileSize: "",
            viewHref: "#",
            downloadHref: "#",
          },
        ],
      },
    });

    requestStub.session.user = {
      userId: "test-user-id",
      accessToken: "test-access-token",
    };

    adaptor = new ClaimAssessmentAdaptor(
      sessionHelperStub,
      buildClaimAssessmentViewUseCaseStub,
      rejectClaimUseCaseStub,
      buildClaimRejectionViewUseCaseStub,
      new GetClaimEvidenceUseCase(claimsPortStub),
      processNilBillAndPOAPayInFullDecisionUseCaseStub,
      validatorStub,
      processClaimAssessmentUseCaseStub,
    );
  });

  afterEach(() => {
    sinon.restore();
  });

  it("renders claim assessment page with use case data", async () => {
    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.equal(buildClaimAssessmentViewUseCaseStub.execute.callCount, 1);
    assert.deepStrictEqual(
      buildClaimAssessmentViewUseCaseStub.execute.getCall(0).args[0],
      {
        laaReference: "INQ-YYY-YYY",
        claimReference: "INQC-0010-0010",
        accessToken: "test-access-token",
      },
    );

    assert.equal(responseStub.render.callCount, 1);
    assert.equal(
      responseStub.render.getCall(0).args[0],
      "application/claims/assess/index",
    );
    assert.partialDeepStrictEqual(responseStub.render.getCall(0).args[1], {
      backUrl: "/applications/INQ-YYY-YYY/overview",
      laaReference: "INQ-YYY-YYY",
      claimReference: "INQC-0010-0010",
      claimStatus: copy("common.codes.claimStatus.REJECT"),
      claimCostBreakdown: {
        fileName: "final_bill_costs.xlsx",
        downloadHref: "#",
      },
    });
  });

  it("renders a green Pay in full tag for a paid-in-full claim", async () => {
    buildClaimAssessmentViewUseCaseStub.execute.resolves({
      status: "SUCCESS",
      data: {
        laaReference: "INQ-YYY-YYY",
        claimReference: "INQC-0010-0010",
        claimStatus: "PAY_IN_FULL",
        isAssessed: false,
        overview: {
          claimType: "PAYMENT_ON_ACCOUNT",
          paymentAmount: "£1,200",
          substantiveCertificate: "£10,000",
          totalRemaining: "£8,800",
        },
        assessmentDetails: {
          profitCosts: {
            netTotal: "£1,000",
            grossTotal: "£1,200",
            zeroVatTotal: "-",
          },
          disbursementCosts: null,
        },
        claimCostBreakdown: null,
        supportingEvidence: [],
      },
    });

    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.partialDeepStrictEqual(responseStub.render.getCall(0).args[1], {
      claimStatusTag: {
        text: copy("pages.claimAssessment.statusTags.payInFull"),
        classes: "govuk-tag--green",
      },
    });
  });

  it("renders a red Rejected tag for a rejected claim", async () => {
    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.partialDeepStrictEqual(responseStub.render.getCall(0).args[1], {
      claimStatusTag: {
        text: copy("pages.claimAssessment.statusTags.rejected"),
        classes: "govuk-tag--red",
      },
    });
  });

  it("renders the read only assessed claim page when the claim has already been assessed", async () => {
    buildClaimAssessmentViewUseCaseStub.execute.resolves({
      status: "SUCCESS",
      data: {
        laaReference: "INQ-YYY-YYY",
        claimReference: "INQC-0010-0010",
        claimStatus: "PAY_IN_FULL",
        isAssessed: true,
        overview: {
          claimType: "PAYMENT_ON_ACCOUNT",
          paymentAmount: "£1,200",
          substantiveCertificate: "£10,000",
          totalRemaining: "£8,800",
        },
        assessmentDetails: {
          profitCosts: {
            netTotal: "£1,000",
            grossTotal: "£1,200",
            zeroVatTotal: "-",
          },
          disbursementCosts: null,
        },
        claimCostBreakdown: null,
        supportingEvidence: [],
      },
    });

    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.equal(responseStub.render.callCount, 1);
    assert.equal(
      responseStub.render.getCall(0).args[0],
      "application/claims/assessed/index",
    );
    assert.partialDeepStrictEqual(responseStub.render.getCall(0).args[1], {
      backUrl: "/applications/INQ-YYY-YYY/overview",
      claimReference: "INQC-0010-0010",
      claimStatus: copy("common.codes.claimStatus.PAY_IN_FULL"),
      claimStatusTag: {
        text: copy("pages.claimAssessment.statusTags.payInFull"),
        classes: "govuk-tag--green",
      },
    });
  });

  it("clears stale claim approval session data on a fresh GET", async () => {
    requestStub.method = "GET";
    requestStub.query = {};

    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.equal(sessionHelperStub.clearSessionData.callCount, 1);
    assert.deepStrictEqual(sessionHelperStub.clearSessionData.getCall(0).args, [
      requestStub,
      "claimApproval",
    ]);
  });

  it("does not clear claim approval session data when arriving from check your answers", async () => {
    requestStub.method = "GET";
    requestStub.query = { from: "check-your-answers" };

    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.equal(sessionHelperStub.clearSessionData.callCount, 0);
  });

  it("sets the back link to check your answers when arriving from check your answers", async () => {
    requestStub.method = "GET";
    requestStub.query = { from: "check-your-answers" };

    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.partialDeepStrictEqual(responseStub.render.getCall(0).args[1], {
      backUrl:
        "/applications/INQ-YYY-YYY/claims/INQC-0010-0010/check-your-answers",
    });
  });

  it("stores the return to check your answers flag when arriving from check your answers", async () => {
    requestStub.method = "GET";
    requestStub.query = { from: "check-your-answers" };

    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.deepStrictEqual(sessionHelperStub.storeSessionData.getCall(0).args, [
      requestStub,
      "claimApproval",
      { returnToCheckYourAnswers: "true" },
    ]);
  });

  it("keeps the back link on check your answers when the session flag is set", async () => {
    requestStub.method = "POST";
    requestStub.query = {};
    sessionHelperStub.getSessionData.returns({
      returnToCheckYourAnswers: "true",
    });

    await adaptor.renderClaimAssessmentPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.partialDeepStrictEqual(responseStub.render.getCall(0).args[1], {
      backUrl:
        "/applications/INQ-YYY-YYY/claims/INQC-0010-0010/check-your-answers",
    });
  });

  describe("processClaimAssessmentForm", () => {
    function buildPostRequest(
      assessClaim: string,
      rejectionReason: string,
    ): TypedRequest<AssessClaimForm, ClaimIdParams> {
      return {
        ...requestStub,
        query: {},
        body: {
          assessClaim,
          "rejection-reason": rejectionReason,
        },
        params: {
          laaReference: "INQ-YYY-YYY",
          claimReference: "INQC-0010-0010",
        },
      } as unknown as TypedRequest<AssessClaimForm, ClaimIdParams>;
    }

    it("redirects to the confirm profit costs page when validation passes for a final bill", async () => {
      processClaimAssessmentUseCaseStub.execute.returns({
        status: "SUCCESS",
        data: { assessClaim: "Pay in full", rejectionReason: "" },
      });
      processNilBillAndPOAPayInFullDecisionUseCaseStub.execute.resolves({
        status: "CONTINUE_JOURNEY",
      });

      await adaptor.processClaimAssessmentForm(
        buildPostRequest("Pay in full", ""),
        responseStub,
      );

      assert.equal(
        processNilBillAndPOAPayInFullDecisionUseCaseStub.execute.callCount,
        1,
      );
      assert.deepStrictEqual(
        processNilBillAndPOAPayInFullDecisionUseCaseStub.execute.getCall(0)
          .args[0],
        {
          laaReference: "INQ-YYY-YYY",
          claimReference: "INQC-0010-0010",
          accessToken: "test-access-token",
        },
      );
      assert.deepStrictEqual(responseStub.redirect.getCall(0).args, [
        "/applications/INQ-YYY-YYY/claims/INQC-0010-0010/confirm-profit-costs",
      ]);
      assert.equal(responseStub.render.callCount, 0);
      assert.equal(rejectClaimUseCaseStub.execute.callCount, 0);
      assert.equal(requestStub.session.lastCompletedStepIndex, 0);
    });

    it("redirects straight to the paid in full confirmation page for a Nil bill claim", async () => {
      const logInfoStub = sinon.stub(logger, "logInfo");
      processClaimAssessmentUseCaseStub.execute.returns({
        status: "SUCCESS",
        data: { assessClaim: "Pay in full", rejectionReason: "" },
      });
      processNilBillAndPOAPayInFullDecisionUseCaseStub.execute.resolves({
        status: "SUCCESS",
      });

      await adaptor.processClaimAssessmentForm(
        buildPostRequest("Pay in full", ""),
        responseStub,
      );

      assert.deepStrictEqual(responseStub.redirect.getCall(0).args, [
        "/applications/INQ-YYY-YYY/claims/INQC-0010-0010/paid-in-full",
      ]);
      assert.equal(responseStub.render.callCount, 0);
      assert.equal(
        logInfoStub
          .getCalls()
          .filter(
            (call) => call.args[0].extraContext?.event === "claim_paid_in_full",
          ).length,
        1,
      );
      assert.equal(requestStub.session.lastCompletedStepIndex, 4);
    });

    it("renders a not found error page when the Nil bill or POA claim cannot be found", async () => {
      responseStub.status.returns(responseStub);
      processClaimAssessmentUseCaseStub.execute.returns({
        status: "SUCCESS",
        data: { assessClaim: "Pay in full", rejectionReason: "" },
      });
      processNilBillAndPOAPayInFullDecisionUseCaseStub.execute.resolves({
        status: "NOT_FOUND",
      });

      await adaptor.processClaimAssessmentForm(
        buildPostRequest("Pay in full", ""),
        responseStub,
      );

      assert.equal(responseStub.redirect.callCount, 0);
      assert.equal(responseStub.status.getCall(0).args[0], 404);
      assert.equal(responseStub.render.getCall(0).args[0], "application/error");
    });

    it("renders an error page when the Nil bill or POA submission fails validation", async () => {
      responseStub.status.returns(responseStub);
      processClaimAssessmentUseCaseStub.execute.returns({
        status: "SUCCESS",
        data: { assessClaim: "Pay in full", rejectionReason: "" },
      });
      processNilBillAndPOAPayInFullDecisionUseCaseStub.execute.resolves({
        status: "VALIDATION_ERROR",
        errorCode: "MISSING_TOTAL_CLAIM_COST",
      });

      await adaptor.processClaimAssessmentForm(
        buildPostRequest("Pay in full", ""),
        responseStub,
      );

      assert.equal(responseStub.redirect.callCount, 0);
      assert.equal(responseStub.status.getCall(0).args[0], 400);
      assert.equal(responseStub.render.getCall(0).args[0], "application/error");
    });

    it("rejects the claim then redirects to the rejection success page when Reject is selected with a valid reason", async () => {
      const logInfoStub = sinon.stub(logger, "logInfo");
      processClaimAssessmentUseCaseStub.execute.returns({
        status: "SUCCESS",
        data: {
          assessClaim: "Reject",
          rejectionReason: "Not enough supporting evidence provided",
        },
      });
      rejectClaimUseCaseStub.execute.resolves({
        status: "SUCCESS",
      });

      await adaptor.processClaimAssessmentForm(
        buildPostRequest("Reject", "Not enough supporting evidence provided"),
        responseStub,
      );

      assert.equal(rejectClaimUseCaseStub.execute.callCount, 1);
      assert.deepStrictEqual(
        rejectClaimUseCaseStub.execute.getCall(0).args[0],
        {
          laaReference: "INQ-YYY-YYY",
          claimReference: "INQC-0010-0010",
          justification: "Not enough supporting evidence provided",
          accessToken: "test-access-token",
        },
      );
      assert.equal(
        logInfoStub
          .getCalls()
          .filter(
            (call) => call.args[0].extraContext?.event === "claim_rejected",
          ).length,
        1,
      );
      assert.deepStrictEqual(responseStub.redirect.getCall(0).args, [
        "/applications/INQ-YYY-YYY/claims/INQC-0010-0010/rejected",
      ]);
      assert.equal(requestStub.session.lastCompletedStepIndex, 3);
    });

    it("throws when rejecting the claim fails upstream", async () => {
      processClaimAssessmentUseCaseStub.execute.returns({
        status: "SUCCESS",
        data: {
          assessClaim: "Reject",
          rejectionReason: "Not enough supporting evidence provided",
        },
      });
      const error = new ApplicationError(
        APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE,
        "reject_claim",
        true,
      );
      rejectClaimUseCaseStub.execute.rejects(error);

      await assert.rejects(
        adaptor.processClaimAssessmentForm(
          buildPostRequest("Reject", "Not enough supporting evidence provided"),
          responseStub,
        ),
        (thrown: unknown) => thrown === error,
      );

      assert.equal(responseStub.redirect.callCount, 0);
    });

    it("re-renders the claim assessment page with errors when validation fails", async () => {
      const validationErrors = {
        rejectionReason: { text: "Enter a reason for rejecting the claim" },
      };
      processClaimAssessmentUseCaseStub.execute.returns({
        status: "VALIDATION_FAILED",
        validationErrors,
        data: { assessClaim: "Reject", rejectionReason: "" },
      });

      await adaptor.processClaimAssessmentForm(
        buildPostRequest("Reject", ""),
        responseStub,
      );

      assert.equal(responseStub.redirect.callCount, 0);
      assert.equal(rejectClaimUseCaseStub.execute.callCount, 0);
      assert.equal(buildClaimAssessmentViewUseCaseStub.execute.callCount, 1);
      assert.partialDeepStrictEqual(responseStub.render.getCall(0).args[1], {
        assessClaim: "Reject",
        rejectionReason: "",
        errorSummaries: validationErrors,
      });
    });
  });

  describe("renderClaimRejectionSuccessPage", () => {
    it("renders the rejection success view with the application id and claim type", async () => {
      await adaptor.renderClaimRejectionSuccessPage(
        requestStub,
        responseStub,
        "INQ-YYY-YYY",
        "INQC-0010-0010",
      );

      assert.equal(buildClaimRejectionViewUseCaseStub.execute.callCount, 1);
      assert.deepStrictEqual(
        buildClaimRejectionViewUseCaseStub.execute.getCall(0).args[0],
        {
          laaReference: "INQ-YYY-YYY",
          claimReference: "INQC-0010-0010",
          accessToken: "test-access-token",
        },
      );

      assert.equal(responseStub.render.callCount, 1);
      assert.equal(
        responseStub.render.getCall(0).args[0],
        "application/claims/rejected/index",
      );
      assert.deepStrictEqual(responseStub.render.getCall(0).args[1], {
        laaReference: "INQ-YYY-YYY",
        claimType: copy("common.codes.claimType.PAYMENT_ON_ACCOUNT"),
      });
    });

    it("propagates errors when the claim rejection view cannot be built", async () => {
      const error = new ApplicationError(
        APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE,
        "get_claim",
        true,
      );
      buildClaimRejectionViewUseCaseStub.execute.rejects(error);

      await assert.rejects(
        adaptor.renderClaimRejectionSuccessPage(
          requestStub,
          responseStub,
          "INQ-YYY-YYY",
          "INQC-0010-0010",
        ),
        (thrown: unknown) => thrown === error,
      );

      assert.equal(responseStub.render.callCount, 0);
    });
  });

  describe("serveClaimEvidence", () => {
    it("fetches inline evidence and sends the buffer with forwarded headers", async () => {
      const mockBuffer = Buffer.from("fake evidence data");
      claimsPortStub.getClaimEvidence.resolves({
        data: mockBuffer,
        contentType: "application/pdf",
        contentDisposition: 'inline; filename="claim-evidence-1.pdf"',
      });

      await adaptor.serveClaimEvidence(
        requestStub,
        responseStub,
        "1",
        "inline",
      );

      assert.equal(claimsPortStub.getClaimEvidence.callCount, 1);
      assert.deepStrictEqual(claimsPortStub.getClaimEvidence.getCall(0).args, [
        "1",
        "inline",
        "test-access-token",
      ]);
      assert.equal(responseStub.setHeader.callCount, 2);
      assert.deepStrictEqual(responseStub.setHeader.getCall(0).args, [
        "Content-Type",
        "application/pdf",
      ]);
      assert.deepStrictEqual(responseStub.setHeader.getCall(1).args, [
        "Content-Disposition",
        'inline; filename="claim-evidence-1.pdf"',
      ]);
      assert.equal(responseStub.send.callCount, 1);
      assert.deepStrictEqual(responseStub.send.getCall(0).args, [mockBuffer]);
    });

    it("passes the attachment disposition through to the port", async () => {
      claimsPortStub.getClaimEvidence.resolves({
        data: Buffer.from("data"),
        contentType: "application/pdf",
        contentDisposition: 'attachment; filename="claim-evidence-1.pdf"',
      });

      await adaptor.serveClaimEvidence(
        requestStub,
        responseStub,
        "1",
        "attachment",
      );

      assert.deepStrictEqual(claimsPortStub.getClaimEvidence.getCall(0).args, [
        "1",
        "attachment",
        "test-access-token",
      ]);
    });

    it("renders a 400 error page for an invalid disposition", async () => {
      responseStub.status.returns(responseStub);

      await adaptor.serveClaimEvidence(requestStub, responseStub, "1", "bogus");

      assert.equal(claimsPortStub.getClaimEvidence.callCount, 0);
      assert.deepStrictEqual(responseStub.status.getCall(0).args, [400]);
      assert.deepStrictEqual(responseStub.render.getCall(0).args, [
        "application/error",
        {
          status: 400,
          error: "Invalid claim evidence request.",
        },
      ]);
      assert.equal(responseStub.send.callCount, 0);
    });

    it("propagates evidence errors without rendering or duplicate logging", async () => {
      const logErrorStub = sinon.stub(logger, "logError");
      const error = new ApplicationError(
        APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE,
        "get_claim_evidence",
        true,
      );
      claimsPortStub.getClaimEvidence.rejects(error);

      await assert.rejects(
        adaptor.serveClaimEvidence(requestStub, responseStub, "1", "inline"),
        (thrown: unknown) => thrown === error,
      );

      assert.equal(claimsPortStub.getClaimEvidence.callCount, 1);
      assert.equal(responseStub.status.callCount, 0);
      assert.equal(responseStub.render.callCount, 0);
      assert.equal(responseStub.send.callCount, 0);
      assert.equal(logErrorStub.callCount, 0);
    });
  });
});
