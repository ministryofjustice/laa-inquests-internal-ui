import sinon from "sinon";
import axios from "axios";
import { assert } from "chai";
import { ClaimsAPIAdaptor } from "#src/adaptors/source/inquests-api/claims/ClaimsAPI/ClaimsAPI.adaptor.js";
import type {
  ClaimDetail,
  ClaimSummary,
} from "#src/adaptors/models/claims/claim.types.js";
import {
  APPLICATION_ERROR_TYPES,
  ApplicationError,
} from "#src/use-cases/common/applicationError.js";
import { logger } from "#src/infrastructure/logging/logger.js";

const axiosGetStub = sinon.stub();
const axiosPatchStub = sinon.stub();

afterEach(() => {
  axiosGetStub.reset();
  axiosPatchStub.reset();
});

const expectedClaims: ClaimSummary[] = [
  {
    claimReference: "INQC-0001-0001",
    claimTypeId: "PAYMENT_ON_ACCOUNT",
    submissionDate: "2026-08-10T13:37:56.629563",
    totalProfitCostNet: "1000.00",
    totalProfitCostGross: "1200.00",
    totalProfitCostVatZero: null,
    totalAmount: "1200.00",
    totalFundsRemainingAfterClaim: "8800.00",
    poaTypeId: "PROFIT_COST",
    statusId: "PAY_IN_FULL",
    claimDecisionStatus: "PAY_IN_FULL",
  },
];

const expectedNoVatClaims: ClaimSummary[] = [
  {
    claimReference: "INQC-0002-0002",
    claimTypeId: "PAYMENT_ON_ACCOUNT",
    submissionDate: "2026-08-11T13:37:56.629563",
    totalProfitCostNet: null,
    totalProfitCostGross: null,
    totalProfitCostVatZero: "800.00",
    totalAmount: "800.00",
    totalFundsRemainingAfterClaim: "9200.00",
    poaTypeId: "PROFIT_COST",
    statusId: "SUBMITTED",
    claimDecisionStatus: null,
  },
];

const expectedClaimDetail: ClaimDetail = {
  claimReference: "INQC-0010-0010",
  claimTypeId: "PAYMENT_ON_ACCOUNT",
  submissionDate: "2026-08-11T12:52:29.677Z",
  totalProfitCostNet: "1000.00",
  totalProfitCostGross: "1200.00",
  totalProfitCostVatZero: null,
  totalAmount: "1200.00",
  totalFundsRemainingAfterClaim: "8800.00",
  poaTypeId: "PROFIT_COST",
  statusId: "SUBMITTED",
  claimEvidence: [
    {
      claimEvidenceId: "test_evidence_1",
      fileName: "claim-evidence-1.pdf",
    },
  ],
  claimDecision: {
    claimDecisionId: 99,
    decision: "REJECT",
    decisionReasons: [
      { reasonCode: "MANUAL_REJECTION", justification: "reject" },
    ],
  },
};

describe("Test Claims API Adaptor", () => {
  const baseUrl = "https://localhost";

  it("calls axios with the claims endpoint and assessed query param", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({ data: expectedClaims });

    await adaptor.getClaims("123", true, "access-token-123");

    assert.isTrue(axiosGetStub.calledOnce);
    const [url, config] = axiosGetStub.getCall(0).args;
    assert.equal(url, `${baseUrl}/applications/123/claims`);
    assert.deepEqual(config?.params, { assessed: true });
  });

  it("passes assessed=false through to axios", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({ data: [] });

    await adaptor.getClaims("123", false, "access-token-123");

    const [, config] = axiosGetStub.getCall(0).args;
    assert.deepEqual(config?.params, { assessed: false });
  });

  it("returns parsed claim data", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({ data: expectedClaims });

    const claims = await adaptor.getClaims("123", true, "access-token-123");

    assert.deepEqual(claims, expectedClaims);
  });

  it("returns parsed claim data when only no-VAT amount is provided", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({ data: expectedNoVatClaims });

    const claims = await adaptor.getClaims("123", false, "access-token-123");

    assert.deepEqual(claims, expectedNoVatClaims);
  });

  it("throws when the response fails schema validation", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({ data: [{ claimReference: 123 }] });

    let thrown: unknown;
    try {
      await adaptor.getClaims("123", true, "access-token-123");
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, Error);
  });

  it("logs once and throws a sanitized retryable error when claims retrieval returns 500", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logErrorStub = sinon.stub(logger, "logError");
    axiosGetStub.rejects(
      new axios.AxiosError(
        "Server Error",
        "ERR_BAD_RESPONSE",
        undefined,
        undefined,
        { status: 500 } as any,
      ),
    );

    let thrown: unknown;
    try {
      await adaptor.getClaims("123", true, "access-token-123");
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, ApplicationError);
    if (thrown instanceof ApplicationError) {
      assert.equal(thrown.type, APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE);
      assert.equal(thrown.operation, "get_claims");
      assert.equal(thrown.retryable, true);
      assert.equal(thrown.cause, undefined);
    }
    sinon.assert.calledOnce(logErrorStub);
    assert.deepInclude(logErrorStub.firstCall.args[0].extraContext, {
      event: "outbound_api_request_failed",
      operation: "get_claims",
      upstream_method: "GET",
      upstream_route: "/applications/:id/claims",
      upstream_status_code: 500,
      failure_reason: "upstream_5xx",
      retryable: true,
    });
    logErrorStub.restore();
  });

  it("calls axios with the claim detail endpoint", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({ data: expectedClaimDetail });

    await adaptor.getClaimById("123", "INQC-0010-0010", "access-token-123");

    assert.isTrue(axiosGetStub.calledOnce);
    const [url] = axiosGetStub.getCall(0).args;
    assert.equal(url, `${baseUrl}/applications/123/claims/INQC-0010-0010`);
  });

  it("returns parsed claim detail", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({ data: expectedClaimDetail });

    const claim = await adaptor.getClaimById(
      "123",
      "INQC-0010-0010",
      "access-token-123",
    );

    assert.deepEqual(claim, expectedClaimDetail);
  });

  it("returns undefined when the claim does not exist", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    axiosGetStub.rejects(
      new axios.AxiosError(
        "Not Found",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        { status: 404 } as any,
      ),
    );

    const claim = await adaptor.getClaimById(
      "123",
      "INQC-0010-0010",
      "access-token-123",
    );

    assert.equal(claim, undefined);
  });

  it("logs once and throws a sanitized retryable error when claim retrieval returns 500", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logErrorStub = sinon.stub(logger, "logError");
    const serverError = new axios.AxiosError(
      "Server Error",
      "ERR_BAD_RESPONSE",
      undefined,
      undefined,
      { status: 500 } as any,
    );
    axiosGetStub.rejects(serverError);

    let thrown: unknown;
    try {
      await adaptor.getClaimById("123", "INQC-0010-0010", "access-token-123");
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, ApplicationError);
    if (thrown instanceof ApplicationError) {
      assert.equal(thrown.type, APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE);
      assert.equal(thrown.operation, "get_claim");
      assert.equal(thrown.retryable, true);
      assert.equal(thrown.cause, undefined);
    }
    sinon.assert.calledOnce(logErrorStub);
    assert.deepInclude(logErrorStub.firstCall.args[0].extraContext, {
      event: "outbound_api_request_failed",
      operation: "get_claim",
      upstream_method: "GET",
      upstream_route: "/applications/:id/claims/:claimReference",
      upstream_status_code: 500,
      failure_reason: "upstream_5xx",
      retryable: true,
      laa_reference: "123",
      claim_reference: "INQC-0010-0010",
    });
    assert.notProperty(logErrorStub.firstCall.args[0].extraContext, "body");
    assert.notProperty(logErrorStub.firstCall.args[0].extraContext, "response");
    logErrorStub.restore();
  });

  it("throws a sanitized invalid-response error without logging claim success", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logInfoStub = sinon.stub(logger, "logInfo");

    axiosGetStub.resolves({ data: { claimReference: 123 } });

    let thrown: unknown;
    try {
      await adaptor.getClaimById("123", "INQC-0010-0010", "access-token-123");
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, ApplicationError);
    if (thrown instanceof ApplicationError) {
      assert.equal(
        thrown.type,
        APPLICATION_ERROR_TYPES.INVALID_UPSTREAM_RESPONSE,
      );
      assert.equal(thrown.operation, "get_claim");
      assert.equal(thrown.retryable, false);
      assert.equal(thrown.cause, undefined);
    }
    sinon.assert.notCalled(logInfoStub);
    logInfoStub.restore();
  });

  it("retrieves the application reference for a claim", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({
      data: { laaReference: "INQ-WAU-X9A" },
    });

    const result = await adaptor.getApplicationReferenceByClaimReference(
      "INQC-ELTH-NV70",
      "access-token-123",
    );

    assert.equal(result, "INQ-WAU-X9A");
    assert.isTrue(axiosGetStub.calledOnce);

    const [url, config] = axiosGetStub.getCall(0).args;
    assert.equal(url, `${baseUrl}/claims/INQC-ELTH-NV70/application`);
    assert.equal(config?.headers?.Authorization, "Bearer access-token-123");
  });

  it("returns undefined when the claim is not found for application reference lookup", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logWarnStub = sinon.stub(logger, "logWarn");

    axiosGetStub.rejects(
      new axios.AxiosError(
        "Not Found",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        { status: 404 } as any,
      ),
    );

    const result = await adaptor.getApplicationReferenceByClaimReference(
      "INQC-ELTH-NV70",
      "access-token-123",
    );

    assert.equal(result, undefined);
    sinon.assert.calledOnce(logWarnStub);
    assert.deepInclude(logWarnStub.firstCall.args[0].extraContext, {
      event: "outbound_api_not_found",
      operation: "get_application_reference",
      upstream_method: "GET",
      upstream_route: "/claims/:claimReference/application",
      upstream_status_code: 404,
      claim_reference: "INQC-ELTH-NV70",
    });

    logWarnStub.restore();
  });

  it("calls axios with the claim evidence endpoint and disposition query param", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({
      data: Buffer.from("evidence"),
      headers: {
        "content-type": "application/pdf",
        "content-disposition": 'inline; filename="claim-evidence-1.pdf"',
      },
    });

    await adaptor.getClaimEvidence("1", "inline", "access-token-123");

    assert.isTrue(axiosGetStub.calledOnce);
    const [url, config] = axiosGetStub.getCall(0).args;
    assert.equal(url, `${baseUrl}/claims/evidence/1`);
    assert.deepEqual(config?.params, { disposition: "inline" });
    assert.equal(config?.responseType, "arraybuffer");
  });

  it("returns the evidence buffer with content headers", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({
      data: Buffer.from("evidence"),
      headers: {
        "content-type": "application/pdf",
        "content-disposition": 'attachment; filename="claim-evidence-1.pdf"',
      },
    });

    const result = await adaptor.getClaimEvidence(
      "1",
      "attachment",
      "access-token-123",
    );

    assert.isDefined(result);
    if (result === undefined) return;
    assert.instanceOf(result.data, Buffer);
    assert.equal(result.data.toString(), "evidence");
    assert.equal(result.contentType, "application/pdf");
    assert.equal(
      result.contentDisposition,
      'attachment; filename="claim-evidence-1.pdf"',
    );
  });

  it("falls back to defaults when evidence content headers are missing", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosGetStub.resolves({
      data: Buffer.from("evidence"),
      headers: {},
    });

    const result = await adaptor.getClaimEvidence(
      "1",
      "inline",
      "access-token-123",
    );

    assert.isDefined(result);
    if (result === undefined) return;
    assert.equal(result.contentType, "application/octet-stream");
    assert.equal(result.contentDisposition, "inline");
  });

  it("returns undefined when claim evidence does not exist", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    axiosGetStub.rejects(
      new axios.AxiosError(
        "Not Found",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        { status: 404 } as any,
      ),
    );

    const result = await adaptor.getClaimEvidence(
      "evidence-404",
      "inline",
      "access-token-123",
    );

    assert.equal(result, undefined);
  });

  it("logs once and throws a sanitized retryable error when evidence retrieval returns 500", async () => {
    const fakeAxios = { get: axiosGetStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logErrorStub = sinon.stub(logger, "logError");
    axiosGetStub.rejects(
      new axios.AxiosError(
        "Server Error",
        "ERR_BAD_RESPONSE",
        undefined,
        undefined,
        { status: 500 } as any,
      ),
    );

    let thrown: unknown;
    try {
      await adaptor.getClaimEvidence("1", "inline", "access-token-123");
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, ApplicationError);
    if (thrown instanceof ApplicationError) {
      assert.equal(thrown.type, APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE);
      assert.equal(thrown.operation, "get_claim_evidence");
      assert.equal(thrown.retryable, true);
      assert.equal(thrown.cause, undefined);
    }
    sinon.assert.calledOnce(logErrorStub);
    assert.deepInclude(logErrorStub.firstCall.args[0].extraContext, {
      event: "outbound_api_request_failed",
      operation: "get_claim_evidence",
      upstream_method: "GET",
      upstream_route: "/claims/evidence/:claimEvidenceId",
      upstream_status_code: 500,
      failure_reason: "upstream_5xx",
      retryable: true,
    });
    logErrorStub.restore();
  });

  it("calls axios with the reject endpoint, justification body and token", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    axiosPatchStub.resolves({ data: undefined });

    await adaptor.rejectClaim(
      "123",
      "INQC-0010-0010",
      "Not enough supporting evidence provided",
      "access-token-123",
    );

    assert.isTrue(axiosPatchStub.calledOnce);
    const [url, body, config] = axiosPatchStub.getCall(0).args;
    assert.equal(
      url,
      `${baseUrl}/applications/123/claims/INQC-0010-0010/reject`,
    );
    assert.deepEqual(body, {
      justification: "Not enough supporting evidence provided",
    });
    assert.equal(config?.headers?.Authorization, "Bearer access-token-123");
  });

  it("throws when rejecting a claim without an access token", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    let thrown: unknown;
    try {
      await adaptor.rejectClaim("123", "INQC-0010-0010", "reason", undefined);
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, Error);
    assert.isFalse(axiosPatchStub.called);
  });

  it("logs once and throws a sanitized retryable error when rejecting a claim returns 500", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logErrorStub = sinon.stub(logger, "logError");
    axiosPatchStub.rejects(
      new axios.AxiosError(
        "Server Error",
        "ERR_BAD_RESPONSE",
        undefined,
        undefined,
        { status: 500 } as any,
      ),
    );

    let thrown: unknown;
    try {
      await adaptor.rejectClaim(
        "123",
        "INQC-0010-0010",
        "reason",
        "access-token-123",
      );
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, ApplicationError);
    if (thrown instanceof ApplicationError) {
      assert.equal(thrown.type, APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE);
      assert.equal(thrown.operation, "reject_claim");
      assert.equal(thrown.retryable, true);
      assert.equal(thrown.cause, undefined);
    }
    sinon.assert.calledOnce(logErrorStub);
    assert.deepInclude(logErrorStub.firstCall.args[0].extraContext, {
      event: "outbound_api_request_failed",
      operation: "reject_claim",
      upstream_method: "PATCH",
      upstream_route: "/applications/:id/claims/:claimReference/reject",
      upstream_status_code: 500,
      failure_reason: "upstream_5xx",
      retryable: true,
    });
    logErrorStub.restore();
  });

  it("calls axios with the pay in full endpoint, cost body and token", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logInfoStub = sinon.stub(logger, "logInfo");

    axiosPatchStub.resolves({ data: undefined });

    await adaptor.payInFullClaim(
      "123",
      "INQC-0010-0010",
      { profitCostNet: 1000, disbursementNet: 100 },
      "access-token-123",
    );

    assert.isTrue(axiosPatchStub.calledOnce);
    const [url, body, config] = axiosPatchStub.getCall(0).args;
    assert.equal(
      url,
      `${baseUrl}/applications/123/claims/INQC-0010-0010/pay-in-full`,
    );
    assert.deepEqual(body, { profitCostNet: 1000, disbursementNet: 100 });
    assert.equal(config?.headers?.Authorization, "Bearer access-token-123");
    sinon.assert.calledOnce(logInfoStub);
    logInfoStub.restore();
  });

  it("returns SUCCESS when paying a claim in full succeeds", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logInfoStub = sinon.stub(logger, "logInfo");

    axiosPatchStub.resolves({ data: undefined });

    const result = await adaptor.payInFullClaim(
      "123",
      "INQC-0010-0010",
      { profitCostNet: 1000 },
      "access-token-123",
    );

    assert.deepEqual(result, { status: "SUCCESS" });
    logInfoStub.restore();
  });

  it("returns a VALIDATION_ERROR outcome and does not throw when pay in full returns a 400 validation body", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logErrorStub = sinon.stub(logger, "logError");
    axiosPatchStub.rejects(
      new axios.AxiosError(
        "Bad Request",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 400,
          data: {
            detail: {
              errorCode: "PROFIT_COST_MIXED_VAT",
              message:
                "Enter either net and gross costs at 20% VAT or total costs at 0% VAT",
            },
          },
        } as any,
      ),
    );

    const result = await adaptor.payInFullClaim(
      "123",
      "INQC-0010-0010",
      { profitCostNet: 1000 },
      "access-token-123",
    );

    assert.deepEqual(result, {
      status: "VALIDATION_ERROR",
      errorCode: "PROFIT_COST_MIXED_VAT",
    });
    sinon.assert.notCalled(logErrorStub);
    logErrorStub.restore();
  });

  it("returns a VALIDATION_ERROR outcome and does not throw when pay in full returns a 422 validation body", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logErrorStub = sinon.stub(logger, "logError");
    axiosPatchStub.rejects(
      new axios.AxiosError(
        "Unprocessable Entity",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 422,
          data: {
            detail: {
              errorCode: "DISBURSEMENT_GROSS_NOT_GREATER_THAN_TOTAL",
              message:
                "The gross total must be greater than the 0% VAT and net total combined",
            },
          },
        } as any,
      ),
    );

    const result = await adaptor.payInFullClaim(
      "123",
      "INQC-0010-0010",
      { disbursementNet: 500, disbursementGross: 400 },
      "access-token-123",
    );

    assert.deepEqual(result, {
      status: "VALIDATION_ERROR",
      errorCode: "DISBURSEMENT_GROSS_NOT_GREATER_THAN_TOTAL",
    });
    sinon.assert.notCalled(logErrorStub);
    logErrorStub.restore();
  });

  it("throws a sanitized error when pay in full returns a 400 without a recognisable validation body", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logErrorStub = sinon.stub(logger, "logError");
    axiosPatchStub.rejects(
      new axios.AxiosError(
        "Bad Request",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 400,
          data: { unexpected: "shape" },
        } as any,
      ),
    );

    let thrown: unknown;
    try {
      await adaptor.payInFullClaim(
        "123",
        "INQC-0010-0010",
        { profitCostNet: 1000 },
        "access-token-123",
      );
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, ApplicationError);
    if (thrown instanceof ApplicationError) {
      assert.equal(thrown.type, APPLICATION_ERROR_TYPES.UPSTREAM_REJECTED);
      assert.equal(thrown.operation, "pay_in_full_claim");
      assert.equal(thrown.retryable, false);
    }
    sinon.assert.calledOnce(logErrorStub);
    logErrorStub.restore();
  });

  it("throws when paying a claim in full without an access token", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);

    let thrown: unknown;
    try {
      await adaptor.payInFullClaim(
        "123",
        "INQC-0010-0010",
        { profitCostNet: 1000 },
        undefined,
      );
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, ApplicationError);
    if (thrown instanceof ApplicationError) {
      assert.equal(
        thrown.type,
        APPLICATION_ERROR_TYPES.AUTHENTICATION_REQUIRED,
      );
      assert.equal(thrown.operation, "pay_in_full_claim");
    }
    assert.isFalse(axiosPatchStub.called);
  });

  it("logs once and throws a sanitized retryable error when paying a claim in full returns 500", async () => {
    const fakeAxios = { patch: axiosPatchStub } as any;
    const adaptor = new ClaimsAPIAdaptor(fakeAxios, baseUrl);
    const logErrorStub = sinon.stub(logger, "logError");
    axiosPatchStub.rejects(
      new axios.AxiosError(
        "Server Error",
        "ERR_BAD_RESPONSE",
        undefined,
        undefined,
        { status: 500 } as any,
      ),
    );

    let thrown: unknown;
    try {
      await adaptor.payInFullClaim(
        "123",
        "INQC-0010-0010",
        { profitCostNet: 1000 },
        "access-token-123",
      );
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, ApplicationError);
    if (thrown instanceof ApplicationError) {
      assert.equal(thrown.type, APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE);
      assert.equal(thrown.operation, "pay_in_full_claim");
      assert.equal(thrown.retryable, true);
      assert.equal(thrown.cause, undefined);
    }
    sinon.assert.calledOnce(logErrorStub);
    assert.deepInclude(logErrorStub.firstCall.args[0].extraContext, {
      event: "outbound_api_request_failed",
      operation: "pay_in_full_claim",
      upstream_method: "PATCH",
      upstream_route: "/applications/:id/claims/:claimReference/pay-in-full",
      upstream_status_code: 500,
      failure_kind: "upstream_5xx",
      retryable: true,
    });
    assert.notProperty(logErrorStub.firstCall.args[0].extraContext, "body");
    assert.notProperty(logErrorStub.firstCall.args[0].extraContext, "response");
    logErrorStub.restore();
  });
});
