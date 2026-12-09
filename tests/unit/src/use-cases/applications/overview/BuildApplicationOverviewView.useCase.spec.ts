import { strict as assert } from "assert";
import { stubInterface } from "ts-sinon";
import { BuildApplicationOverviewViewUseCase } from "#src/use-cases/applications/overview/BuildApplicationOverviewView.useCase.js";
import type { ApplicationPort } from "#src/ports/inquests-api/applications/ApplicationAPI/ApplicationAPI.port.js";
import {
  APPLICATION_ERROR_TYPES,
  ApplicationError,
} from "#src/use-cases/common/applicationError.js";

describe("BuildApplicationOverviewViewUseCase", () => {
  const application = {
    laaReference: "123",
    createdAt: "2026-05-21T08:46:36.793278",
    updatedAt: "2026-05-21T08:46:36.793294",
    status: "Live",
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
      previousApplicationAnswer: "NO",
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
  } as any;

  it("returns SUCCESS with application data from the source port", async () => {
    const applicationPortStub = stubInterface<ApplicationPort>();
    applicationPortStub.getApplication.resolves(application as any);
    const useCase = new BuildApplicationOverviewViewUseCase(
      applicationPortStub,
    );

    const result = await useCase.execute({
      laaReference: "123",
      accessToken: "access-token-123",
    });

    assert.equal(result.status, "SUCCESS");
    assert.deepEqual(result.data.application, application);
    assert.equal(applicationPortStub.getApplication.callCount, 1);
    assert.deepEqual(applicationPortStub.getApplication.getCall(0).args, [
      "123",
      "access-token-123",
    ]);
  });

  it("identifies live certificates only for granted decisions", async () => {
    const applicationPortStub = stubInterface<ApplicationPort>();
    const useCase = new BuildApplicationOverviewViewUseCase(
      applicationPortStub,
    );
    const decisions = [
      { overallDecision: "GRANTED", hasLiveCertificate: true },
      { overallDecision: "Granted", hasLiveCertificate: true },
      { overallDecision: "granted", hasLiveCertificate: true },
      { overallDecision: "SUBMITTED", hasLiveCertificate: false },
      { overallDecision: "REFUSED", hasLiveCertificate: false },
      { overallDecision: null, hasLiveCertificate: false },
      { overallDecision: undefined, hasLiveCertificate: false },
    ];

    for (const { overallDecision, hasLiveCertificate } of decisions) {
      applicationPortStub.getApplication.resolves({
        ...application,
        overallDecision,
      });

      const result = await useCase.execute({ laaReference: "123" });

      assert.partialDeepStrictEqual(result, {
        status: "SUCCESS",
        data: { hasLiveCertificate },
      });
    }
  });

  it("only presents retained potential duplicates for submitted applications", async () => {
    const applicationPortStub = stubInterface<ApplicationPort>();
    const useCase = new BuildApplicationOverviewViewUseCase(
      applicationPortStub,
    );
    const potentialDuplicateApplications = [
      { laaReference: "INQ-YYY-004", status: "SUBMITTED" },
    ];
    const decisions = [
      {
        overallDecision: "SUBMITTED",
        expectedDuplicates: potentialDuplicateApplications,
      },
      { overallDecision: "GRANTED", expectedDuplicates: [] },
      { overallDecision: "REFUSED", expectedDuplicates: [] },
    ];

    for (const { overallDecision, expectedDuplicates } of decisions) {
      applicationPortStub.getApplication.resolves({
        ...application,
        overallDecision,
        potentialDuplicateApplications,
      });

      const result = await useCase.execute({ laaReference: "123" });

      if (result.status !== "SUCCESS") {
        throw new Error("Expected application overview data");
      }

      assert.deepEqual(
        result.data.potentialDuplicateApplications,
        expectedDuplicates,
      );
      assert.deepEqual(
        result.data.application.potentialDuplicateApplications,
        potentialDuplicateApplications,
      );
    }
  });

  it("returns INVALID_INPUT without calling the port when input is incomplete", async () => {
    const applicationPortStub = stubInterface<ApplicationPort>();
    const useCase = new BuildApplicationOverviewViewUseCase(
      applicationPortStub,
    );

    const result = await useCase.execute({
      laaReference: "",
    });

    assert.deepEqual(result, { status: "INVALID_INPUT" });
    assert.equal(applicationPortStub.getApplication.callCount, 0);
  });

  it("propagates application errors from the port unchanged", async () => {
    const applicationPortStub = stubInterface<ApplicationPort>();
    const error = new ApplicationError(
      APPLICATION_ERROR_TYPES.UPSTREAM_UNAVAILABLE,
      "get_application",
      true,
    );
    applicationPortStub.getApplication.rejects(error);
    const useCase = new BuildApplicationOverviewViewUseCase(
      applicationPortStub,
    );

    await assert.rejects(
      useCase.execute({
        laaReference: "123",
      }),
      (thrown: unknown) => thrown === error,
    );
  });
});
