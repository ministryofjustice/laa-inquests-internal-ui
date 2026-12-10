import { strict as assert } from "assert";
import sinon from "sinon";
import { stubInterface, type StubbedInstance } from "ts-sinon";
import type { Request, Response } from "express";
import { ConfirmProfitCostsAdaptor } from "#src/adaptors/presenters/applications/ConfirmProfitCosts/ConfirmProfitCosts.adaptor.js";
import { ConfirmProfitCostsValidator } from "#src/adaptors/presenters/applications/ConfirmProfitCosts/ConfirmProfitCosts.validator.js";
import type { ConfirmProfitCostsForm } from "#src/adaptors/presenters/applications/ConfirmProfitCosts/models/form.types.js";
import { SessionHelper } from "#src/infrastructure/express/session/SessionHelper.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import type {
  ClaimIdParams,
  TypedRequest,
} from "#src/infrastructure/express/api.types.js";

const validationErrors =
  en.pages.claimAssessment.confirmProfitCosts.validationErrors;

describe("ConfirmProfitCostsAdaptor", () => {
  let adaptor: ConfirmProfitCostsAdaptor;
  let requestStub: StubbedInstance<Request>;
  let responseStub: StubbedInstance<Response>;
  let sessionHelperStub: StubbedInstance<SessionHelper>;
  let validator: ConfirmProfitCostsValidator;

  beforeEach(() => {
    requestStub = stubInterface<Request>();
    responseStub = stubInterface<Response>();
    sessionHelperStub = stubInterface<SessionHelper>();
    validator = new ConfirmProfitCostsValidator();

    sessionHelperStub.getSessionData.returns(null);
    requestStub.query = {};
    requestStub.session.user = {
      userId: "test-user-id",
      accessToken: "test-access-token",
    };

    adaptor = new ConfirmProfitCostsAdaptor(sessionHelperStub, validator);
  });

  afterEach(() => {
    sinon.restore();
  });

  it("renders the confirm profit costs page with the assess claim page as the back link", () => {
    adaptor.renderConfirmProfitCostsPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.equal(responseStub.render.callCount, 1);
    assert.equal(
      responseStub.render.getCall(0).args[0],
      "application/claims/confirm-profit-costs/index",
    );
    assert.deepStrictEqual(responseStub.render.getCall(0).args[1], {
      backUrl: "/applications/INQ-YYY-YYY/claims/INQC-0010-0010",
      laaReference: "INQ-YYY-YYY",
      claimReference: "INQC-0010-0010",
      netTotal: "",
      grossTotal: "",
      zeroVatTotal: "",
    });
  });

  it("pre-populates the form from session data on GET", () => {
    sessionHelperStub.getSessionData.returns({
      netTotal: "300",
      grossTotal: "360",
      zeroVatTotal: "",
    });

    adaptor.renderConfirmProfitCostsPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    assert.deepStrictEqual(responseStub.render.getCall(0).args[1], {
      backUrl: "/applications/INQ-YYY-YYY/claims/INQC-0010-0010",
      laaReference: "INQ-YYY-YYY",
      claimReference: "INQC-0010-0010",
      netTotal: "300",
      grossTotal: "360",
      zeroVatTotal: "",
    });
  });

  it("uses the check your answers page as the back link when arriving from check your answers", () => {
    requestStub.query = { from: "check-your-answers" };

    adaptor.renderConfirmProfitCostsPage(
      requestStub,
      responseStub,
      "INQ-YYY-YYY",
      "INQC-0010-0010",
    );

    const renderArgs = responseStub.render.getCall(0)
      .args[1] as unknown as Record<string, unknown>;
    assert.equal(
      renderArgs.backUrl,
      "/applications/INQ-YYY-YYY/claims/INQC-0010-0010/check-your-answers",
    );
  });

  it("re-renders the confirm profit costs page with errors and submitted values when validation fails", () => {
    const requestWithBody: TypedRequest<ConfirmProfitCostsForm, ClaimIdParams> =
      {
        ...requestStub,
        body: {
          "net-total": "",
          "gross-total": "",
          "zero-vat-total": "",
        },
        params: {
          laaReference: "INQ-YYY-YYY",
          claimReference: "INQC-0010-0010",
        },
      };

    adaptor.processConfirmProfitCostsForm(requestWithBody, responseStub);

    assert.equal(responseStub.render.callCount, 1);
    assert.equal(
      responseStub.render.getCall(0).args[0],
      "application/claims/confirm-profit-costs/index",
    );
    assert.deepStrictEqual(responseStub.render.getCall(0).args[1], {
      backUrl: "/applications/INQ-YYY-YYY/claims/INQC-0010-0010",
      laaReference: "INQ-YYY-YYY",
      claimReference: "INQC-0010-0010",
      netTotal: "",
      grossTotal: "",
      zeroVatTotal: "",
      errorSummaries: {
        netTotal: { text: validationErrors.totalRequired },
        grossTotal: { text: validationErrors.totalRequired },
        zeroVatTotal: { text: validationErrors.totalRequired },
      },
      errorList: [{ text: validationErrors.totalRequired, href: "#net-total" }],
    });
    assert.equal(sessionHelperStub.storeSessionData.callCount, 0);
    assert.equal(responseStub.redirect.callCount, 0);
  });

  it("shows the VAT conflict message only once in errorList when all totals conflict", () => {
    const requestWithBody: TypedRequest<ConfirmProfitCostsForm, ClaimIdParams> =
      {
        ...requestStub,
        body: {
          "net-total": "300",
          "gross-total": "360",
          "zero-vat-total": "100",
        },
        params: {
          laaReference: "INQ-YYY-YYY",
          claimReference: "INQC-0010-0010",
        },
      };

    adaptor.processConfirmProfitCostsForm(requestWithBody, responseStub);

    const renderArgs = responseStub.render.getCall(0)
      .args[1] as unknown as Record<string, unknown>;
    assert.deepStrictEqual(renderArgs.errorSummaries, {
      netTotal: { text: validationErrors.vatConflict },
      grossTotal: { text: validationErrors.vatConflict },
      zeroVatTotal: { text: validationErrors.vatConflict },
    });
    assert.deepStrictEqual(renderArgs.errorList, [
      { text: validationErrors.vatConflict, href: "#net-total" },
    ]);
  });

  it("stores the validated totals in session and redirects when the form is valid", () => {
    const requestWithBody: TypedRequest<ConfirmProfitCostsForm, ClaimIdParams> =
      {
        ...requestStub,
        body: {
          "net-total": "300",
          "gross-total": "360",
          "zero-vat-total": "",
        },
        params: {
          laaReference: "INQ-YYY-YYY",
          claimReference: "INQC-0010-0010",
        },
      };

    adaptor.processConfirmProfitCostsForm(requestWithBody, responseStub);

    assert.equal(responseStub.render.callCount, 0);
    assert.equal(sessionHelperStub.storeSessionData.callCount, 1);
    assert.deepStrictEqual(sessionHelperStub.storeSessionData.getCall(0).args, [
      requestWithBody,
      "claimApproval",
      {
        netTotal: "300",
        grossTotal: "360",
        zeroVatTotal: "",
      },
    ]);
    assert.equal(responseStub.redirect.callCount, 1);
    assert.equal(
      responseStub.redirect.getCall(0).args[0],
      "/applications/INQ-YYY-YYY/claims/INQC-0010-0010/confirm-disbursement-costs",
    );
    assert.equal(requestStub.session.lastCompletedStepIndex, 1);
  });

  it("redirects back to check your answers when the request originated there", () => {
    sessionHelperStub.getSessionData.returns({
      returnToCheckYourAnswers: "true",
    });

    const requestWithBody: TypedRequest<ConfirmProfitCostsForm, ClaimIdParams> =
      {
        ...requestStub,
        body: {
          "net-total": "300",
          "gross-total": "360",
          "zero-vat-total": "",
        },
        params: {
          laaReference: "INQ-YYY-YYY",
          claimReference: "INQC-0010-0010",
        },
      };

    adaptor.processConfirmProfitCostsForm(requestWithBody, responseStub);

    assert.equal(responseStub.redirect.callCount, 1);
    assert.equal(
      responseStub.redirect.getCall(0).args[0],
      "/applications/INQ-YYY-YYY/claims/INQC-0010-0010/check-your-answers",
    );
  });
});
