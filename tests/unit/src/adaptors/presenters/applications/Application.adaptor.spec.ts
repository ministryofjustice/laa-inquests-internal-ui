import { strict as assert } from "assert";
import sinon from "sinon";
import { stubInterface, StubbedInstance } from "ts-sinon";
import type { Request, Response } from "express";
import { ApplicationAdaptor } from "#src/adaptors/presenter/applications/Application.adaptor.js";
import type { ApplicationPort } from "#src/ports/inquests-api/applications/ApplicationAPI/ApplicationAPI.port.js";
import type { ClaimsPort } from "#src/ports/inquests-api/claims/ClaimsAPI/ClaimsAPI.port.js";
import {
  APPLICATION_STATUSES,
  GRANTED_DECISION,
} from "#src/infrastructure/locales/constants.js";
import { logger } from "#src/infrastructure/logging/logger.js";
import { BuildCertificateViewUseCase } from "#src/use-cases/applications/overview/BuildCertificateView.useCase.js";
import { BuildApplicationClaimsViewUseCase } from "#src/use-cases/applications/claims/BuildApplicationClaimsView.useCase.js";
import {
  APPLICATION_ERROR_TYPES,
  ApplicationError,
} from "#src/use-cases/common/applicationError.js";
import { GetCoronersLetterDocumentUseCase } from "#src/use-cases/applications/documents/GetCoronersLetterDocument.useCase.js";
import { AddHistoryNoteUseCase } from "#src/use-cases/applications/history/AddHistoryNote.useCase.js";
import { AddHistoryNoteValidator } from "#src/adaptors/presenter/applications/AddHistoryNote.validator.js";
import { SessionHelper } from "#src/infrastructure/express/session/SessionHelper.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import {
  INTERNAL_CASEWORKER_ROLES,
  PERMISSION_ROLE_MAP,
  PERMISSIONS,
} from "#src/infrastructure/config/accessControl.js";

describe("Application adaptor", () => {
  let applicationAdaptor: ApplicationAdaptor;
  let responseStub: StubbedInstance<Response>;
  let requestStub: StubbedInstance<Request>;
  let viewApplicationAdaptorStub: StubbedInstance<ApplicationPort>;
  let claimsAdaptorStub: StubbedInstance<ClaimsPort>;
  let buildCertificateViewUseCaseStub: StubbedInstance<BuildCertificateViewUseCase>;
  let buildApplicationClaimsViewUseCaseStub: StubbedInstance<BuildApplicationClaimsViewUseCase>;
  let sessionHelperStub: StubbedInstance<SessionHelper>;
  let logInfoStub: sinon.SinonStub;
  let logErrorStub: sinon.SinonStub;

  const application = {
    laaReference: "123",
    createdAt: "2026-05-21T08:46:36.793278",
    updatedAt: "2026-05-21T08:46:36.793294",
    status: APPLICATION_STATUSES.LIVE,
    usedDelegatedFunctions: true,
    applicationType: "INITIAL",
    autoGrant: true,
    overallDecision: "SUBMITTED",
    proceeding: {
      proceedingId: "IQ011",
      proceedingName: "An individual has died in police custody",
      proceedingDescription: "An individual has died in police custody",
      categoryOfLaw: "INQUESTS",
      certificateType: "SUBSTANTIVE",
      levelOfService: "FULL_REPRESENTATION",
      matterType: "INQUESTS",
      scopeLimitationHeading: "FINAL_HEARING",
      scopeDescription: "This is the scope description",
      substantiveCostLimitation: 10000,
      clientInvolvementType: "RESPONDENT",
      meritsDecision: "SUBMITTED",
    },
    publicBodies: [
      {
        publicBodyId: "Cabinet Office",
        publicBodyDescription: "Cabinet Office",
      },
    ],
    provider: {
      firmName: "Test Firm Ltd",
      accountNumber: "0KA123",
      emailAddress: "testfirm@example.com",
    },
    correspondenceRecipient: null,
    client: {
      clientId: 51,
      clientFirstName: "test",
      clientLastName: "test",
      clientLastNameAtBirth: "",
      dateOfBirth: "01-02-1990",
      nationalInsuranceNumber: "QQ123456C",
      correspondenceAddressSource: "USE_CLIENT_HOME_ADDRESS",
      correspondenceAddress: null,
      homeAddress: {
        addressLine1: "1 High Street",
        addressLine2: null,
        townOrCity: "London",
        county: "Greater London",
        postcode: "SW1A 1AA",
      },
      hasAppliedPreviously: false,
      prevApplicationReference: null,
      hasNoFixedAbode: false,
      isClientCorrespondenceRecipient: true,
    },
    deceased: {
      deceasedId: 51,
      deceasedFirstName: "test example",
      deceasedLastName: "test",
      deceasedDateOfBirth: "01-02-1990",
      deceasedDateOfDeath: "01-02-2003",
      coronersReference: "3452423",
      furtherInformation: "",
      clientRelationshipToDeceased: "brother",
    },
    coronersLetter: {
      fileName: "test-document.pdf",
    },
  };

  const certificateDetails = {
    laaReference: "1",
    dateCreated: "2026-05-19",
    clientName: "John Doe",
    clientAddress: {
      addressLine1: "1 Test Road",
      addressLine2: null,
      townOrCity: "London",
      county: null,
      postcode: "SW1A 1AA",
    },
    firmName: "Test Solicitors",
    officeAddress: {
      addressLine1: "Test Office Address",
      addressLine2: null,
      townOrCity: "London",
      county: null,
      postcode: "SW1A 1AA",
    },
    opponentDetails: ["Cabinet Office"],
    guardianName: "Not applicable",
    guardianAddress: "Not applicable",
    certificateType: "SUBSTANTIVE",
    status: APPLICATION_STATUSES.LIVE,
    effectiveDate: "2025-09-05",
    endDate: "Not applicable",
    reinstatementDate: "Not applicable",
    costLimitation: 10000,
    costLimitationEffectiveDate: "Not applicable",
    certificateLimitation: "Not applicable",
    proceedingName: "Description of proceeding",
    proceedingDescription: "Description of proceeding",
    categoryOfLaw: "INQUESTS",
    currentProceedingStatus: APPLICATION_STATUSES.LIVE,
    dateWorkCanCommence: "2025-09-05",
    proceedingEndDate: "Not applicable",
    clientInvolvementType: "Applicant",
    levelOfService: "FULL_REPRESENTATION",
    dateCurrentLevelOfServiceEffective: "2025-09-05",
    previousLevelOfService: "Not applicable",
    datePreviousLevelOfServiceEffective: "Not applicable",
    scopeLimitationHeading: "FINAL_HEARING",
    scopeLimitationDescription: "This is the scope description",
  };

  beforeEach(() => {
    responseStub = stubInterface<Response>();
    requestStub = stubInterface<Request>();
    viewApplicationAdaptorStub = stubInterface<ApplicationPort>();
    claimsAdaptorStub = stubInterface<ClaimsPort>();
    buildCertificateViewUseCaseStub =
      stubInterface<BuildCertificateViewUseCase>();
    buildApplicationClaimsViewUseCaseStub =
      stubInterface<BuildApplicationClaimsViewUseCase>();
    logInfoStub = sinon.stub(logger, "logInfo");
    logErrorStub = sinon.stub(logger, "logError");
    buildCertificateViewUseCaseStub.execute.resolves({
      status: "SUCCESS",
      data: certificateDetails,
    });
    buildApplicationClaimsViewUseCaseStub.execute.resolves({
      status: "SUCCESS",
      data: {
        toBeAssessedClaims: [],
        assessedClaims: [],
        hasClaims: false,
        substantiveCertificate: 10000,
        totalRemaining: 10000,
      },
    });
    viewApplicationAdaptorStub.getApplicationHistory.resolves([]);
    applicationAdaptor = new ApplicationAdaptor(
      viewApplicationAdaptorStub,
      buildApplicationClaimsViewUseCaseStub,
      undefined,
      undefined,
    );
    requestStub.session.user = {
      userId: "test-user-id",
      accessToken: "test-access-token",
    };
    requestStub.session.roles = [
      ...PERMISSION_ROLE_MAP[PERMISSIONS.VIEW_CLAIMS_TAB],
    ];
  });

  afterEach(() => {
    sinon.restore();
  });

  describe("renderApplicationPage", () => {
    it("renders a 400 error page when the application reference is invalid", async () => {
      responseStub.status.returns(responseStub);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "",
      );

      assert.equal(viewApplicationAdaptorStub.getApplication.callCount, 0);
      assert.deepEqual(responseStub.status.firstCall.args, [400]);
      assert.deepEqual(responseStub.render.firstCall.args, [
        "application/error",
        {
          status: 400,
          error: en.pages.applicationOverview.invalidRequest,
        },
      ]);
    });

    it("render application overview page", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );
      assert.equal(responseStub.render.callCount, 1);
      const renderArgs = responseStub.render.getCall(0).args;
      assert.equal(renderArgs[0], "application/application-overview");
    });

    it("render application overview page passes application data and proceedings", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );
      assert.equal(responseStub.render.callCount, 1);
      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        application: {
          laaReference: "123",
          applicationType: "Initial application",
        },
        proceeding: {
          proceedingName: "An individual has died in police custody",
          certificateType: "Substantive",
          clientInvolvementType: "Respondent",
          levelOfService: "Full representation",
          substantiveCostLimitation: "£10,000",
        },
        backUrl: "/",
      });
    });

    it("passes isProtectedFinalState to the overview template", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        overallDecision: "GRANTED",
      });

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      assert.equal(
        responseStub.render.firstCall.args[0],
        "application/application-overview",
      );

      assert.equal(responseStub.render.callCount, 1);
      assert.partialDeepStrictEqual(responseStub.render.firstCall.args[1], {
        isProtectedFinalState: true,
      });
    });

    it("passes API duplicate applications to the overview template", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        potentialDuplicateApplications: [
          { laaReference: "INQ-YYY-006", status: "GRANTED" },
          { laaReference: "INQ-YYY-010", status: "SUBMITTED" },
        ],
      });

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      assert.equal(
        responseStub.render.firstCall.args[0],
        "application/application-overview",
      );
      assert.partialDeepStrictEqual(responseStub.render.firstCall.args[1], {
        potentialDuplicateApplications: [
          { laaReference: "INQ-YYY-006", status: "GRANTED" },
          { laaReference: "INQ-YYY-010", status: "SUBMITTED" },
        ],
      });
    });

    it("render application overview page passes people tab data", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );
      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        application: {
          client: {
            clientFirstName: "test",
            clientLastName: "test",
            dateOfBirth: "01-02-1990",
            nationalInsuranceNumber: "QQ123456C",
            correspondenceAddressSource: "USE_CLIENT_HOME_ADDRESS",
            correspondenceAddress: null,
            homeAddress: {
              addressLine1: "1 High Street",
              addressLine2: null,
              townOrCity: "London",
              county: "Greater London",
              postcode: "SW1A 1AA",
            },
          },
          deceased: {
            deceasedFirstName: "test example",
            deceasedLastName: "test",
            deceasedDateOfBirth: "01-02-1990",
            deceasedDateOfDeath: "01-02-2003",
            coronersReference: "3452423",
            furtherInformation: "",
            clientRelationshipToDeceased: "brother",
          },
          publicBodies: [
            {
              publicBodyId: "Cabinet Office",
              publicBodyDescription: "Cabinet Office",
            },
          ],
          provider: {
            firmName: "Test Firm Ltd",
            accountNumber: "0KA123",
            emailAddress: "testfirm@example.com",
          },
        },
        clientHomeAddressDisplay:
          "1 High Street<br>London<br>Greater London<br>SW1A 1AA",
        clientCorrespondenceAddressDisplay:
          "1 High Street<br>London<br>Greater London<br>SW1A 1AA",
      });
    });

    it("uses provider office placeholder when correspondence source is USE_PROVIDER_ADDRESS", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        client: {
          ...application.client,
          correspondenceAddressSource: "USE_PROVIDER_ADDRESS",
        },
      });

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        clientCorrespondenceAddressDisplay: "Provider office address",
      });
    });

    it("renders specified correspondence address and care of recipient details", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        correspondenceRecipient: {
          recipientType: "Solicitor",
          recipientName: "Alex Jones",
        },
        client: {
          ...application.client,
          correspondenceAddressSource: "USE_SPECIFIED_ADDRESS",
          correspondenceAddress: {
            addressLine1: "2 Station Road",
            addressLine2: "Suite 5",
            townOrCity: "Leeds",
            county: null,
            postcode: "LS1 1AA",
          },
        },
      });

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        clientCorrespondenceAddressDisplay:
          "2 Station Road<br>Suite 5<br>Leeds<br>LS1 1AA",
        careOfRecipientDisplay: "Solicitor<br>Alex Jones",
      });
    });
    it("renders No fixed abode when hasNoFixedAbode is true", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        client: {
          ...application.client,
          hasNoFixedAbode: true,
          correspondenceAddressSource: "USE_PROVIDER_ADDRESS",
        },
      });

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        clientHomeAddressDisplay: "No fixed abode",
        clientCorrespondenceAddressDisplay: "Provider office address",
      });
    });

    it("renders null provider safely without throwing", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        provider: null,
      });
      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );
      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        application: { provider: null },
      });
    });

    it("renders fallback message when provider firmName is null", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        provider: {
          ...application.provider,
          firmName: null,
        },
      });

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        application: {
          provider: {
            firmName:
              "Could not retrieve Provider details. Please try again later",
          },
        },
      });
    });

    it("renders fallback message when provider firmName is empty", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        provider: {
          ...application.provider,
          firmName: "",
        },
      });

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        application: {
          provider: {
            firmName:
              "Could not retrieve Provider details. Please try again later",
          },
        },
      });
    });

    it("does not supply an overview assessment tag", async () => {
      for (const overallDecision of ["SUBMITTED", GRANTED_DECISION]) {
        responseStub.render.resetHistory();
        viewApplicationAdaptorStub.getApplication.resolves({
          ...application,
          overallDecision,
        });
        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );
        const renderArgs = responseStub.render.getCall(0).args;
        assert.equal(Object.hasOwn(renderArgs[1] ?? {}, "statusTag"), false);
      }
    });

    it("passes coronersLetter fileName from the application response to the view", async () => {
      viewApplicationAdaptorStub.getApplication.resolves({
        ...application,
        coronersLetter: {
          fileName: "test-document.pdf",
        },
      });
      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );
      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        application: {
          coronersLetter: {
            fileName: "test-document.pdf",
          },
        },
      });
    });
  });

  describe("renderApplicationPage Claims tab", () => {
    const toBeAssessedClaim = {
      claimReference: "INQC-0010-0010",
      claimTypeId: "PAYMENT_ON_ACCOUNT",
      submissionDate: "2026-08-10T13:37:56.629563",
      totalProfitCostNet: "1000.00",
      totalProfitCostGross: "1200.00",
      totalProfitCostVatZero: null,
      totalAmount: "1200.00",
      totalFundsRemainingAfterClaim: "8800.00",
      poaTypeId: "PROFIT_COST",
      statusId: "SUBMITTED",
      claimDecisionStatus: null,
    };

    const assessedClaim = {
      claimReference: "INQC-0020-0020",
      claimTypeId: "PAYMENT_ON_ACCOUNT",
      submissionDate: "2026-07-01T09:00:00.000000",
      totalProfitCostNet: "1600.00",
      totalProfitCostGross: "2000.00",
      totalProfitCostVatZero: null,
      totalAmount: "2000.00",
      totalFundsRemainingAfterClaim: "8000.00",
      poaTypeId: "PROFIT_COST",
      statusId: "PAY_IN_FULL",
      claimDecisionStatus: "PAY_IN_FULL",
    };

    it("passes the mapped claims view model to the view", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      buildApplicationClaimsViewUseCaseStub.execute.resolves({
        status: "SUCCESS",
        data: {
          toBeAssessedClaims: [toBeAssessedClaim],
          assessedClaims: [
            assessedClaim,
            {
              ...toBeAssessedClaim,
              claimReference: "INQC-0017-0017",
              statusId: "REJECTED",
              claimDecisionStatus: "REJECTED",
            },
          ],
          hasClaims: true,
          substantiveCertificate: 10000,
          totalRemaining: 8000,
        },
      });

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        claims: {
          hasClaims: true,
          substantiveCertificate: "£10,000",
          totalRemaining: "£8,000",
          toBeAssessed: [
            {
              date: "10 August 2026",
              total: "£1,200",
              status: "Submitted",
              statusTag: {
                text: "Submitted",
                classes: "govuk-tag--blue",
              },
              claimType: "Payment on account",
              href: "/applications/123/claims/INQC-0010-0010",
            },
          ],
          assessed: [
            {
              date: "01 July 2026",
              total: "£2,000",
              status: "Pay in full",
              statusTag: {
                text: "Pay in full",
                classes: "govuk-tag--green",
              },
              claimType: "Payment on account",
              href: "/applications/123/claims/INQC-0020-0020",
            },
            {
              date: "10 August 2026",
              total: "£1,200",
              status: "Rejected",
              statusTag: {
                text: "Rejected",
                classes: "govuk-tag--red",
              },
              claimType: "Payment on account",
              href: "/applications/123/claims/INQC-0017-0017",
            },
          ],
        },
      });
    });

    it("passes the substantive cost limitation to the claims use case", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      assert.equal(buildApplicationClaimsViewUseCaseStub.execute.callCount, 1);
      const executeArgs =
        buildApplicationClaimsViewUseCaseStub.execute.getCall(0).args[0];
      assert.equal(executeArgs.laaReference, "123");
      assert.equal(executeArgs.substantiveCertificate, 10000);
    });

    const claimsTabRoles = PERMISSION_ROLE_MAP[PERMISSIONS.VIEW_CLAIMS_TAB];

    for (const role of claimsTabRoles) {
      it(`requests claims when the user has the ${role} role`, async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        requestStub.session.roles = [role];

        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        assert.equal(
          buildApplicationClaimsViewUseCaseStub.execute.callCount,
          1,
        );
      });
    }

    for (const role of Object.values(INTERNAL_CASEWORKER_ROLES).filter(
      (r) => !claimsTabRoles.includes(r),
    )) {
      it(`does not request claims when the user only has the ${role} role`, async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        requestStub.session.roles = [role];

        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        assert.equal(
          buildApplicationClaimsViewUseCaseStub.execute.callCount,
          0,
        );
        const viewModel = responseStub.render.getCall(0).args[1] as unknown as {
          claims?: unknown;
        };
        assert.equal(viewModel.claims, undefined);
      });
    }

    it("does not request claims when the session has no roles", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      requestStub.session.roles = undefined;

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      assert.equal(buildApplicationClaimsViewUseCaseStub.execute.callCount, 0);
    });

    it("propagates claims retrieval errors without rendering or duplicate logging", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      const error = new ApplicationError(
        APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE,
        "get_claims",
        true,
      );
      buildApplicationClaimsViewUseCaseStub.execute.rejects(error);

      await assert.rejects(
        applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        ),
        (thrown: unknown) => thrown === error,
      );

      assert.equal(responseStub.render.callCount, 0);
      assert.equal(logErrorStub.callCount, 0);
    });
  });

  describe("serveCoronersLetterDocument", () => {
    it("serveCoronersLetterDocument calls port and sends buffer with correct headers", async () => {
      const mockBuffer = Buffer.from("fake document data");
      viewApplicationAdaptorStub.getCoronersLetterDocument.resolves({
        data: mockBuffer,
        contentType: "image/jpeg",
      });

      await applicationAdaptor.serveCoronersLetterDocument(
        requestStub,
        responseStub,
        "123",
      );

      assert.equal(
        viewApplicationAdaptorStub.getCoronersLetterDocument.callCount,
        1,
      );
      assert.deepStrictEqual(
        viewApplicationAdaptorStub.getCoronersLetterDocument.getCall(0).args,
        ["123", "test-access-token"],
      );
      assert.equal(responseStub.setHeader.callCount, 2);
      assert.deepStrictEqual(responseStub.setHeader.getCall(0).args, [
        "Content-Type",
        "image/jpeg",
      ]);
      assert.deepStrictEqual(responseStub.setHeader.getCall(1).args, [
        "Content-Disposition",
        "inline",
      ]);
      assert.equal(responseStub.send.callCount, 1);
      assert.deepStrictEqual(responseStub.send.getCall(0).args, [mockBuffer]);
    });

    it("serveCoronersLetterDocument handles different content types", async () => {
      const mockBuffer = Buffer.from("fake pdf data");
      viewApplicationAdaptorStub.getCoronersLetterDocument.resolves({
        data: mockBuffer,
        contentType: "application/pdf",
      });

      await applicationAdaptor.serveCoronersLetterDocument(
        requestStub,
        responseStub,
        "456",
      );

      assert.deepStrictEqual(responseStub.setHeader.getCall(0).args, [
        "Content-Type",
        "application/pdf",
      ]);
    });

    it("renders a 404 page when the coroner letter does not exist", async () => {
      const getCoronersLetterDocumentUseCase =
        stubInterface<GetCoronersLetterDocumentUseCase>();
      getCoronersLetterDocumentUseCase.execute.resolves({
        status: "NOT_FOUND",
      });
      applicationAdaptor = new ApplicationAdaptor(
        viewApplicationAdaptorStub,
        buildApplicationClaimsViewUseCaseStub,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        getCoronersLetterDocumentUseCase,
      );
      responseStub.status.returns(responseStub);

      await applicationAdaptor.serveCoronersLetterDocument(
        requestStub,
        responseStub,
        "789",
      );

      assert.deepEqual(responseStub.status.firstCall.args, [404]);
      assert.deepEqual(responseStub.render.firstCall.args, [
        "application/error",
        {
          status: 404,
          error:
            "The coroner's letter for this application could not be found.",
        },
      ]);
      assert.equal(responseStub.send.callCount, 0);
    });

    it("propagates document errors without responding or duplicate logging", async () => {
      const getCoronersLetterDocumentUseCase =
        stubInterface<GetCoronersLetterDocumentUseCase>();
      const error = new ApplicationError(
        APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE,
        "get_coroners_letter",
        true,
      );
      getCoronersLetterDocumentUseCase.execute.rejects(error);
      applicationAdaptor = new ApplicationAdaptor(
        viewApplicationAdaptorStub,
        buildApplicationClaimsViewUseCaseStub,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        getCoronersLetterDocumentUseCase,
      );

      await assert.rejects(
        applicationAdaptor.serveCoronersLetterDocument(
          requestStub,
          responseStub,
          "789",
        ),
        (thrown: unknown) => thrown === error,
      );

      assert.equal(responseStub.setHeader.callCount, 0);
      assert.equal(responseStub.status.callCount, 0);
      assert.equal(responseStub.render.callCount, 0);
      assert.equal(responseStub.send.callCount, 0);
      assert.equal(logErrorStub.callCount, 0);
    });
  });

  describe("History tab", () => {
    it("renders empty history and no historyError when getApplicationHistory returns empty array", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      assert.partialDeepStrictEqual(renderArgs[1], {
        historyRows: [],
        historyError: false,
      });
    });

    it("renders Application received event with correct label", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-21T10:30:00.000Z",
          actor: "System",
          eventReference: "EVT-BUS-APP-001",
          eventData: null,
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(historyRows.length, 1);
      assert.equal(
        historyRows[0][2].html,
        "<strong>Application received</strong>",
      );
    });

    it("renders Certificate created event with correct label", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-23T09:00:00.000Z",
          actor: "System",
          eventReference: "EVT-BUS-APP-003",
          eventData: { laaReference: "1" },
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(
        historyRows[0][2].html,
        '<strong>Certificate created</strong><br /><a href="/applications/1/certificate">View certificate</a>',
      );
    });

    it("renders Interested parties updated event with correct label", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-24T16:45:00.000Z",
          actor: "John Doe",
          eventReference: "EVT-BUS-APP-004",
          eventData: {
            oldPublicBodies: ["Cabinet Office"],
            newPublicBodies: ["Cabinet Office", "Ministry of Justice"],
          },
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(
        historyRows[0][2].html,
        "<strong>Interested parties updated from Cabinet Office to Cabinet Office, Ministry of Justice</strong>",
      );
    });

    it("renders unknown event reference with escaped fallback", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-25T11:00:00.000Z",
          actor: "Admin",
          eventReference: "UNKNOWN-EVENT-CODE",
          eventData: null,
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(
        historyRows[0][2].html,
        "<strong>UNKNOWN-EVENT-CODE</strong>",
      );
    });

    it("escapes HTML in actor field", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-26T12:00:00.000Z",
          actor: "<script>alert('xss')</script>",
          eventReference: "EVT-BUS-APP-001",
          eventData: null,
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(historyRows[0][1].text, "<script>alert('xss')</script>");
    });

    it("escapes HTML in unknown event reference fallback", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-27T13:30:00.000Z",
          actor: "System",
          eventReference: "<script>alert('xss')</script>",
          eventData: null,
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(
        historyRows[0][2].html,
        "<strong>&lt;script&gt;alert(&#39;xss&#39;)&lt;/script&gt;</strong>",
      );
    });

    it("formats event data with meritsDecision substitution", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-28T08:00:00.000Z",
          actor: "Jane Smith",
          eventReference: "EVT-BUS-APP-002",
          eventData: { meritsDecision: "granted" },
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(
        historyRows[0][2].html,
        "<strong>Application granted</strong>",
      );
    });

    it("formats refused application with refusal reason and justification", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-28T08:00:00.000Z",
          actor: "Jane Smith",
          eventReference: "EVT-BUS-APP-002",
          eventData: {
            meritsDecision: "Refused",
            refusalReason: "NOT_IN_SCOPE",
            refusalJustification: "Test refusal justification",
          },
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(
        historyRows[0][2].html,
        "<strong>Application refused</strong><br />Not in scope<br />Test refusal justification",
      );
    });

    it("cannot format refused application without refusal reason or justification", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-28T08:00:00.000Z",
          actor: "Jane Smith",
          eventReference: "EVT-BUS-APP-002",
          eventData: {
            meritsDecision: "Refused",
          },
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(
        historyRows[0][2].html,
        "<strong>This update cannot be displayed due to an error.</strong>",
      );
    });

    it("formats claim rejection with its decision justification", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-28T08:00:00.000Z",
          actor: "Jane Smith",
          eventReference: "EVT-BUS-CLM-002",
          eventData: {
            claimType: "FINAL_BILL",
            claimDecision: "REJECTED",
            claimReference: "INQC-0010-0010",
            decisionJustification: "Test justification",
          },
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(
        historyRows[0][2].html,
        '<strong>Final bill claim rejected</strong><p class="govuk-body govuk-!-margin-top-2">Test justification</p>',
      );
    });

    it("formats multiple history events in correct order", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      viewApplicationAdaptorStub.getApplicationHistory.resolves([
        {
          timestamp: "2026-05-21T10:00:00.000Z",
          actor: "System",
          eventReference: "EVT-BUS-APP-001",
          eventData: null,
        },
        {
          timestamp: "2026-05-22T11:00:00.000Z",
          actor: "Jane Smith",
          eventReference: "EVT-BUS-APP-002",
          eventData: { meritsDecision: "granted" },
        },
        {
          timestamp: "2026-05-23T12:00:00.000Z",
          actor: "System",
          eventReference: "EVT-BUS-APP-003",
          eventData: { laaReference: "1" },
        },
      ]);

      await applicationAdaptor.renderApplicationPage(
        requestStub,
        responseStub,
        "123",
      );

      const renderArgs = responseStub.render.getCall(0).args;
      const viewData = renderArgs[1] as unknown as Record<string, unknown>;
      const historyRows = viewData.historyRows as Array<
        Array<{ text?: string; html?: string }>
      >;
      assert.equal(historyRows.length, 3);
      assert.equal(
        historyRows[0][2].html,
        "<strong>Application received</strong>",
      );
      assert.equal(
        historyRows[1][2].html,
        "<strong>Application granted</strong>",
      );
      assert.equal(
        historyRows[2][2].html,
        '<strong>Certificate created</strong><br /><a href="/applications/1/certificate">View certificate</a>',
      );
    });

    it("propagates history retrieval errors without rendering or duplicate logging", async () => {
      viewApplicationAdaptorStub.getApplication.resolves(application);
      const error = new ApplicationError(
        APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE,
        "get_application_history",
        true,
      );
      viewApplicationAdaptorStub.getApplicationHistory.rejects(error);

      await assert.rejects(
        applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        ),
        (thrown: unknown) => thrown === error,
      );

      assert.equal(responseStub.render.callCount, 0);
      assert.equal(logErrorStub.callCount, 0);
    });

    describe("History tab pagination", () => {
      it("calculates the required number of history pages from multiple history rows", async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves(
          Array.from({ length: 25 }, () => ({
            timestamp: "2026-05-21T10:00:00.000Z",
            actor: "System",
            eventReference: "EVT-BUS-APP-001",
            eventData: null,
          })),
        );

        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        assert.partialDeepStrictEqual(responseStub.render.firstCall.args[1], {
          historyPagination: {
            currentPage: 1,
            totalPages: 3,
          },
        });
      });

      it("calculates the required number of history pages from number of history rows for a single page", async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves(
          Array.from({ length: 5 }, () => ({
            timestamp: "2026-05-21T10:00:00.000Z",
            actor: "System",
            eventReference: "EVT-BUS-APP-001",
            eventData: null,
          })),
        );

        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        assert.partialDeepStrictEqual(responseStub.render.firstCall.args[1], {
          historyPagination: {
            currentPage: 1,
            totalPages: 1,
          },
        });
      });

      it("passes at most 10 history rows to the view for a single page", async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves(
          Array.from({ length: 25 }, () => ({
            timestamp: "2026-05-21T10:00:00.000Z",
            actor: "System",
            eventReference: "EVT-BUS-APP-001",
            eventData: null,
          })),
        );

        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        const viewData = responseStub.render.firstCall
          .args[1] as unknown as Record<string, unknown>;
        const historyRows = viewData.historyRows as Array<unknown>;
        assert.equal(historyRows.length, 10);
      });

      it("selects the first page of history events when user opens history tab so no currentHistoryPage is specified", async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves(
          Array.from({ length: 11 }, () => ({
            timestamp: "2026-05-21T10:00:00.000Z",
            actor: "System",
            eventReference: "EVT-BUS-APP-001",
            eventData: null,
          })),
        );

        requestStub.query = {};
        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        const viewData = responseStub.render.firstCall
          .args[1] as unknown as Record<string, unknown>;
        assert.partialDeepStrictEqual(viewData.historyPagination, {
          currentPage: 1,
          totalPages: 2,
          items: [
            {
              text: "1",
              href: "?currentHistoryPage=1#history",
              selected: true,
            },
            {
              text: "2",
              href: "?currentHistoryPage=2#history",
              selected: false,
            },
          ],
        });
      });

      it("passes the correct number of history rows on the second page and sets the correct pagination information", async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves(
          Array.from({ length: 25 }, () => ({
            timestamp: "2026-05-21T10:00:00.000Z",
            actor: "System",
            eventReference: "EVT-BUS-APP-001",
            eventData: null,
          })),
        );

        requestStub.query = { currentHistoryPage: "2" };
        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        const viewData = responseStub.render.firstCall
          .args[1] as unknown as Record<string, unknown>;
        const historyRows = viewData.historyRows as Array<unknown>;
        assert.equal(historyRows.length, 10);
        assert.partialDeepStrictEqual(viewData.historyPagination, {
          currentPage: 2,
          totalPages: 3,
          items: [
            {
              text: "1",
              href: "?currentHistoryPage=1#history",
              selected: false,
            },
            {
              text: "2",
              href: "?currentHistoryPage=2#history",
              selected: true,
            },
            {
              text: "3",
              href: "?currentHistoryPage=3#history",
              selected: false,
            },
          ],
        });
      });

      it("passes the correct number of history rows on the final page and sets the correct pagination information", async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves(
          Array.from({ length: 25 }, () => ({
            timestamp: "2026-05-21T10:00:00.000Z",
            actor: "System",
            eventReference: "EVT-BUS-APP-001",
            eventData: null,
          })),
        );

        requestStub.query = { currentHistoryPage: "3" };
        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        const viewData = responseStub.render.firstCall
          .args[1] as unknown as Record<string, unknown>;
        const historyRows = viewData.historyRows as Array<unknown>;
        assert.equal(historyRows.length, 5);
        assert.partialDeepStrictEqual(viewData.historyPagination, {
          currentPage: 3,
          totalPages: 3,
          items: [
            {
              text: "1",
              href: "?currentHistoryPage=1#history",
              selected: false,
            },
            {
              text: "2",
              href: "?currentHistoryPage=2#history",
              selected: false,
            },
            {
              text: "3",
              href: "?currentHistoryPage=3#history",
              selected: true,
            },
          ],
        });
      });

      it("sets correct previous and next page links when on the first page of history events", async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves(
          Array.from({ length: 25 }, () => ({
            timestamp: "2026-05-21T10:00:00.000Z",
            actor: "System",
            eventReference: "EVT-BUS-APP-001",
            eventData: null,
          })),
        );

        requestStub.query = { currentHistoryPage: "1" };
        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        const viewData = responseStub.render.firstCall
          .args[1] as unknown as Record<string, unknown>;
        const historyRows = viewData.historyRows as Array<unknown>;
        assert.equal(historyRows.length, 10);
        assert.partialDeepStrictEqual(viewData.historyPagination, {
          next: { text: "2", href: "?currentHistoryPage=2#history" },
          previous: undefined,
        });
      });

      it("sets correct previous and next page links when on the last page of history events", async () => {
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves(
          Array.from({ length: 25 }, () => ({
            timestamp: "2026-05-21T10:00:00.000Z",
            actor: "System",
            eventReference: "EVT-BUS-APP-001",
            eventData: null,
          })),
        );

        requestStub.query = { currentHistoryPage: "3" };
        await applicationAdaptor.renderApplicationPage(
          requestStub,
          responseStub,
          "123",
        );

        const viewData = responseStub.render.firstCall
          .args[1] as unknown as Record<string, unknown>;
        const historyRows = viewData.historyRows as Array<unknown>;
        assert.equal(historyRows.length, 5);
        assert.partialDeepStrictEqual(viewData.historyPagination, {
          next: undefined,
          previous: { text: "2", href: "?currentHistoryPage=2#history" },
        });
      });
    });

    describe("submitHistoryNote", () => {
      let addHistoryNoteUseCaseStub: StubbedInstance<AddHistoryNoteUseCase>;

      beforeEach(() => {
        addHistoryNoteUseCaseStub = stubInterface<AddHistoryNoteUseCase>();
        sessionHelperStub = stubInterface<SessionHelper>();
        viewApplicationAdaptorStub.getApplication.resolves(application);
        viewApplicationAdaptorStub.getApplicationHistory.resolves([]);
        applicationAdaptor = new ApplicationAdaptor(
          viewApplicationAdaptorStub,
          buildApplicationClaimsViewUseCaseStub,
          sessionHelperStub,
          undefined,
          undefined,
          addHistoryNoteUseCaseStub,
          new AddHistoryNoteValidator(),
        );
      });

      it("re-renders with validation error when note is empty", async () => {
        requestStub.body = { "note-text": "" };

        await applicationAdaptor.submitHistoryNote(
          requestStub,
          responseStub,
          "123",
        );

        assert.equal(responseStub.render.callCount, 1);
        const renderArgs = responseStub.render.getCall(0).args;
        assert.equal(renderArgs[0], "application/application-overview");
        const viewData = renderArgs[1] as unknown as Record<string, unknown>;
        assert.deepEqual(viewData.errorSummaries, [
          {
            text: en.pages.applicationOverview.history.validationErrors.empty,
            href: "#note-text",
          },
        ]);
        assert.equal(viewData.noteText, "");
        assert.equal(addHistoryNoteUseCaseStub.execute.callCount, 0);
      });

      it("re-renders with validation error when note contains only whitespace", async () => {
        requestStub.body = { "note-text": "   " };

        await applicationAdaptor.submitHistoryNote(
          requestStub,
          responseStub,
          "123",
        );

        const renderArgs = responseStub.render.getCall(0).args;
        const viewData = renderArgs[1] as unknown as Record<string, unknown>;
        assert.deepEqual(viewData.errorSummaries, [
          {
            text: en.pages.applicationOverview.history.validationErrors.empty,
            href: "#note-text",
          },
        ]);
        assert.equal(viewData.noteText, "   ");
      });

      it("re-renders with validation error when note exceeds 10,000 characters", async () => {
        requestStub.body = { "note-text": "a".repeat(10005) };

        await applicationAdaptor.submitHistoryNote(
          requestStub,
          responseStub,
          "123",
        );

        const renderArgs = responseStub.render.getCall(0).args;
        const viewData = renderArgs[1] as unknown as Record<string, unknown>;
        assert.deepEqual(viewData.errorSummaries, [
          {
            text: en.pages.applicationOverview.history.validationErrors.tooLong,
            href: "#note-text",
          },
        ]);
        assert.equal(viewData.noteText, "a".repeat(10005));
      });

      it("sends LF line breaks to the use case without trimming the note", async () => {
        requestStub.body = { "note-text": "  First line\r\nSecond line  " };
        addHistoryNoteUseCaseStub.execute.resolves({
          status: "SUCCESS",
          data: undefined,
        });

        await applicationAdaptor.submitHistoryNote(
          requestStub,
          responseStub,
          "123",
        );

        assert.equal(addHistoryNoteUseCaseStub.execute.callCount, 1);
        assert.equal(
          addHistoryNoteUseCaseStub.execute.firstCall.args[0].noteText,
          "  First line\nSecond line  ",
        );
        assert.equal(responseStub.render.callCount, 0);
      });

      it("accepts a multiline note at exactly 10,000 browser characters", async () => {
        const noteText = `${"a".repeat(4999)}\n${"b".repeat(5000)}`;
        requestStub.body = {
          "note-text": noteText.replaceAll("\n", "\r\n"),
        };
        addHistoryNoteUseCaseStub.execute.resolves({
          status: "SUCCESS",
          data: undefined,
        });

        await applicationAdaptor.submitHistoryNote(
          requestStub,
          responseStub,
          "123",
        );

        assert.equal(addHistoryNoteUseCaseStub.execute.callCount, 1);
        assert.equal(
          addHistoryNoteUseCaseStub.execute.firstCall.args[0].noteText,
          noteText,
        );
        assert.equal(responseStub.render.callCount, 0);
        assert.equal(
          responseStub.redirect.firstCall.args[0],
          "/applications/123/overview",
        );
      });

      it("rejects a multiline note one character over the limit and retains normalized text", async () => {
        const noteText = `${"a".repeat(5000)}\n${"b".repeat(5000)}`;
        requestStub.body = {
          "note-text": noteText.replaceAll("\n", "\r\n"),
        };

        await applicationAdaptor.submitHistoryNote(
          requestStub,
          responseStub,
          "123",
        );

        assert.equal(addHistoryNoteUseCaseStub.execute.callCount, 0);
        assert.equal(responseStub.render.callCount, 1);
        const viewData: unknown = responseStub.render.firstCall.args[1];
        assert.ok(typeof viewData === "object" && viewData !== null);
        assert.ok("errorSummaries" in viewData);
        assert.deepEqual(viewData.errorSummaries, [
          {
            text: en.pages.applicationOverview.history.validationErrors.tooLong,
            href: "#note-text",
          },
        ]);
        assert.ok("noteText" in viewData);
        assert.equal(viewData.noteText, noteText);
      });

      it("redirects and sets session flash when use case succeeds", async () => {
        requestStub.body = { "note-text": "This is a valid note" };
        addHistoryNoteUseCaseStub.execute.resolves({
          status: "SUCCESS",
          data: undefined,
        });

        await applicationAdaptor.submitHistoryNote(
          requestStub,
          responseStub,
          "123",
        );

        assert.equal(responseStub.redirect.callCount, 1);
        assert.equal(
          responseStub.redirect.getCall(0).args[0],
          "/applications/123/overview",
        );
        assert.equal(sessionHelperStub.setFlash.callCount, 1);
        assert.deepEqual(sessionHelperStub.setFlash.getCall(0).args, [
          requestStub,
          "history",
          "note-added",
        ]);
        assert.equal(responseStub.render.callCount, 0);
      });

      it("re-renders with save error and retained text when use case fails", async () => {
        requestStub.body = { "note-text": "A valid note" };
        addHistoryNoteUseCaseStub.execute.resolves({
          status: "INVALID_INPUT",
          message: "Unable to save note",
        });

        await applicationAdaptor.submitHistoryNote(
          requestStub,
          responseStub,
          "123",
        );

        const renderArgs = responseStub.render.getCall(0).args;
        const viewData = renderArgs[1] as unknown as Record<string, unknown>;
        assert.deepEqual(viewData.errorSummaries, [
          {
            text: en.pages.applicationOverview.history.validationErrors
              .saveFailed,
            href: "#note-text",
          },
        ]);
        assert.equal(viewData.noteText, "A valid note");
      });
    });
  });
});
