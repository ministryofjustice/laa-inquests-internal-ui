import { TEST_CONFIG } from "#tests/playwright/playwright.config.js";
import { http, HttpResponse } from "msw";
import {
  GRANTED_DECISION,
  HISTORY_EVENT_REFERENCE,
  REFUSED_DECISION,
  SUBMITTED_DECISION,
} from "#src/infrastructure/locales/constants.js";

/**
 * Application summaries returned by GET /applications/.
 * Shape matches the snake_case payload the real API returns for the list.
 */
const applicationSummaries = [
  {
    laa_reference: "INQ-YYY-001",
    created_at: "2026-05-18T15:49:07.455255",
    status: "LIVE",
    overall_decision: SUBMITTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-002",
    created_at: "2026-05-19T15:49:07.455255",
    status: "LIVE",
    overall_decision: SUBMITTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-003",
    created_at: "2026-07-13T09:00:00.000000",
    status: "LIVE",
    overall_decision: SUBMITTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-004",
    created_at: "2026-07-14T09:00:00.000000",
    status: "LIVE",
    overall_decision: SUBMITTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-005",
    created_at: "2026-07-15T09:00:00.000000",
    status: "LIVE",
    overall_decision: GRANTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-006",
    created_at: "2026-07-16T09:00:00.000000",
    status: "LIVE",
    overall_decision: GRANTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-007",
    created_at: "2026-07-17T09:00:00.000000",
    status: "LIVE",
    overall_decision: GRANTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-008",
    created_at: "2026-07-18T09:00:00.000000",
    status: "LIVE",
    overall_decision: GRANTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-009",
    created_at: "2026-07-19T09:00:00.000000",
    status: "LIVE",
    overall_decision: "Submitted",
  },
  {
    laa_reference: "INQ-YYY-010",
    created_at: "2026-07-20T09:00:00.000000",
    status: "LIVE",
    overall_decision: SUBMITTED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-011",
    created_at: "2026-07-21T09:00:00.000000",
    status: "LIVE",
    overall_decision: null,
  },
  {
    laa_reference: "INQ-YYY-012",
    created_at: "2026-07-22T09:00:00.000000",
    status: "LIVE",
    overall_decision: REFUSED_DECISION,
  },
  {
    laa_reference: "INQ-YYY-013",
    created_at: "2026-07-23T09:00:00.000000",
    status: "LIVE",
    overall_decision: "UNEXPECTED_STATUS",
  },
];

/**
 * Full application returned by GET /applications/:id.
 * Shape matches the camelCase payload the real API returns for a single application.
 */
const fullApplications = [
  {
    laaReference: "INQ-YYY-001",
    createdAt: "2026-05-18T15:49:07.455255",
    updatedAt: "2026-05-18T15:49:07.455279",
    status: "LIVE",
    usedDelegatedFunctions: true,
    applicationType: "INITIAL",
    autoGrant: true,
    overallDecision: SUBMITTED_DECISION,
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
      meritsDecision: SUBMITTED_DECISION,
    },
    publicBodies: [
      {
        publicBodyId: "Department for Transport",
        publicBodyDescription: "Department for Transport",
      },
    ],
    provider: {
      firmName: "Test Firm Ltd",
      officeId: "0KA123",
      emailAddress: "testfirm@example.com",
      officeAddress: {
        addressLine1: "Test Office Address",
        addressLine2: null,
        townOrCity: "London",
        county: null,
        postcode: "SW1A 1AA",
      },
    },
    correspondenceRecipient: null,
    client: {
      clientId: 1,
      clientFirstName: "Test",
      clientLastName: "Surname",
      clientLastNameAtBirth: "Birthname",
      dateOfBirth: "01-01-1990",
      nationalInsuranceNumber: "PC123456C",
      correspondenceAddressSource: "USE_CLIENT_HOME_ADDRESS",
      correspondenceAddress: null,
      homeAddress: {
        addressLine1: "1 High Street",
        addressLine2: null,
        townOrCity: "London",
        county: "Greater London",
        postcode: "SW1A 1AA",
      },
      previousApplicationAnswer: "YES",
      prevApplicationReference: "INQ-YYY-099",
      hasNoFixedAbode: false,
      isClientCorrespondenceRecipient: true,
    },
    deceased: {
      deceasedId: 1,
      deceasedFirstName: "Bob",
      deceasedLastName: "Boberton",
      deceasedDateOfBirth: "01-01-2000",
      deceasedDateOfDeath: "01-01-2025",
      coronersReference: "123456",
      furtherInformation: "Test information",
      clientRelationshipToDeceased: "Guardian",
    },
    coronersLetter: {
      coronersLetterId: "11111111-1111-4111-8111-111111111111",
      fileName: "coroners_letter.png",
    },
  },
  {
    laaReference: "INQ-YYY-003",
    createdAt: "2026-05-18T15:49:07.455255",
    updatedAt: "2026-05-18T15:49:07.455279",
    status: "LIVE",
    usedDelegatedFunctions: true,
    applicationType: "INITIAL",
    autoGrant: true,
    overallDecision: SUBMITTED_DECISION,
    proceeding: {
      proceedingId: "PC049",
      proceedingName: "CAPA",
      proceedingDescription: "CAPA",
      categoryOfLaw: "INQUESTS",
      certificateType: "SUBSTANTIVE",
      levelOfService: "FULL_REPRESENTATION",
      matterType: "INQUESTS",
      scopeLimitationHeading: "FINAL_HEARING",
      scopeDescription: "This is the scope description",
      substantiveCostLimitation: 10000,
      clientInvolvementType: "RESPONDENT",
      meritsDecision: SUBMITTED_DECISION,
    },
    publicBodies: [
      {
        publicBodyId: "Department for Transport",
        publicBodyDescription: "Department for Transport",
      },
    ],
    provider: {
      firmName: "Test Firm Ltd",
      officeId: "0KA123",
      emailAddress: "testfirm@example.com",
    },
    correspondenceRecipient: null,
    client: {
      clientId: 1,
      clientFirstName: "Test",
      clientLastName: "Surname",
      clientLastNameAtBirth: "Birthname",
      dateOfBirth: "01-01-1990",
      nationalInsuranceNumber: "PC123456C",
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
      deceasedId: 1,
      deceasedFirstName: "Bob",
      deceasedLastName: "Boberton",
      deceasedDateOfBirth: "01-01-2000",
      deceasedDateOfDeath: "01-01-2025",
      coronersReference: "123456",
      furtherInformation: "Test information",
      clientRelationshipToDeceased: "Guardian",
    },
    coronersLetter: {
      coronersLetterId: "33333333-3333-4333-8333-333333333333",
      fileName: "coroners_letter.png",
    },
  },
];

const certificate = {
  laaReference: "INQ-YYY-001",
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
  status: "LIVE",
  effectiveDate: "2025-09-05",
  endDate: "Not applicable",
  reinstatementDate: "Not applicable",
  costLimitation: 10000,
  costLimitationEffectiveDate: "Not applicable",
  certificateLimitation: "Not applicable",
  proceedingName: "Description of proceeding",
  proceedingDescription: "Description of proceeding",
  categoryOfLaw: "INQUESTS",
  currentProceedingStatus: "LIVE",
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

const toBeAssessedClaims = [
  {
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
  },
  {
    claimReference: "INQC-0012-0012",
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

const assessedClaims = [
  {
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
  },
  {
    claimReference: "INQC-0017-0017",
    claimTypeId: "PAYMENT_ON_ACCOUNT",
    submissionDate: "2026-06-01T09:00:00.000000",
    totalProfitCostNet: "1000.00",
    totalProfitCostGross: "1200.00",
    totalProfitCostVatZero: null,
    totalAmount: "1200.00",
    totalFundsRemainingAfterClaim: "8000.00",
    poaTypeId: "PROFIT_COST",
    statusId: "REJECTED",
    claimDecisionStatus: "REJECTED",
  },
];

export const claimDetail = {
  claimReference: "INQC-0010-0010",
  claimTypeId: "PAYMENT_ON_ACCOUNT",
  submissionDate: "2026-08-10T13:37:56.629563",
  totalProfitCostNet: "1000.00",
  totalProfitCostGross: "1200.00",
  totalProfitCostVatZero: null,
  totalAmount: "1200.00",
  totalFundsRemainingAfterClaim: "8800.00",
  poaTypeId: "PROFIT_COST",
  substantiveCostLimitation: 10000,
  inquestOutcomes: ["UNLAWFUL_OR_LAWFUL_KILLING"],
  hasAlternativeFunding: false,
  numberOfCounselInstructed: 2,
  claimEvidence: [
    {
      claimEvidenceId: "test_evidence_1",
      fileName: "claim-evidence-1.pdf",
      fileSize: 104448,
    },
    {
      claimEvidenceId: "test_evidence_2",
      fileName: "claim-evidence-2.pdf",
    },
  ],
  claimDecision: null,
};

export const submittedClaimDetail = {
  ...claimDetail,
  claimDecision: null,
};

const claimDetailWithoutEvidence = {
  ...claimDetail,
  claimReference: "INQC-0011-0011",
  claimEvidence: [],
};

const claimDetailVatZeroOnly = {
  ...claimDetail,
  claimReference: "INQC-0012-0012",
  totalProfitCostNet: null,
  totalProfitCostGross: null,
  totalProfitCostVatZero: "800.00",
  totalAmount: "800.00",
};

const finalBillClaimDetail = {
  ...submittedClaimDetail,
  claimReference: "INQC-0013-0013",
  claimTypeId: "FINAL_BILL",
  claimCostTemplateFile: {
    claimCostTemplateFileId: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    claimCostTemplateFileName: "final_bill_costs.xlsx",
    fileSize: 20480,
  },
  claimEvidence: [
    {
      claimEvidenceId: "test_evidence_1",
      fileName: "claim-evidence-1.pdf",
    },
    {
      claimEvidenceId: "test_evidence_2",
      fileName: "claim-evidence-2.pdf",
    },
  ],
  hasCounselBeenPaid: true,
  lastWorkingDate: "2026-05-02",
  hasAlternativeFunding: true,
  hasRecoveryCostsAwarded: false,
  financialRecoveryPreviousPreCertificateCosts: "250.00",
  financialRecoveryCost: null,
  financialRecoveryDamages: "500.00",
  financialRecoveryInterest: null,
  payingParty: "Ministry of Justice",
};

const nilBillClaimDetail = {
  ...submittedClaimDetail,
  claimReference: "INQC-0014-0014",
  claimTypeId: "NIL_BILL",
  totalProfitCostNet: null,
  totalProfitCostGross: null,
  totalProfitCostVatZero: null,
  totalAmount: "0.00",
  claimCostTemplateFile: {
    claimCostTemplateFileId: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    claimCostTemplateFileName: "nil_bill_costs.xlsx",
  },
  claimEvidence: [
    {
      claimEvidenceId: "test_evidence_1",
      fileName: "claim-evidence-1.pdf",
    },
  ],
  hasCounselBeenPaid: true,
  hasAlternativeFunding: false,
  hasRecoveryCostsAwarded: false,
  financialRecoveryPreviousPreCertificateCosts: null,
  financialRecoveryCost: null,
  financialRecoveryDamages: null,
  financialRecoveryInterest: null,
  payingParty: null,
};

export const ASSESSED_PAY_IN_FULL_CLAIM_REFERENCE = "INQC-0030-0030";
export const ASSESSED_REJECTED_CLAIM_REFERENCE = "INQC-0031-0031";
export const ASSESSED_ZERO_VAT_CLAIM_REFERENCE = "INQC-0032-0032";
export const ASSESSED_PROFIT_POA_CLAIM_REFERENCE = "INQC-0033-0033";
export const ASSESSED_DISBURSEMENT_POA_CLAIM_REFERENCE = "INQC-0034-0034";

const assessedPayInFullClaimDetail = {
  ...claimDetail,
  claimReference: ASSESSED_PAY_IN_FULL_CLAIM_REFERENCE,
  claimTypeId: "FINAL_BILL",
  submissionDate: "2026-07-01T09:00:00.000000",
  totalProfitCostNet: "1000.00",
  totalProfitCostGross: "1200.00",
  totalProfitCostVatZero: null,
  totalAmount: "1320.00",
  totalFundsRemainingAfterClaim: "8680.00",
  claimDecision: {
    claimDecisionId: 124,
    decision: "PAY_IN_FULL",
    decisionReasons: [],
    decisionAmount: {
      profitCostNet: "1000.00",
      profitCostGross: "1200.00",
      profitCostVatZero: null,
      disbursementNet: "100.00",
      disbursementGross: "120.00",
      disbursementVatZero: null,
    },
  },
};

const assessedZeroVatClaimDetail = {
  ...claimDetail,
  claimReference: ASSESSED_ZERO_VAT_CLAIM_REFERENCE,
  claimTypeId: "FINAL_BILL",
  submissionDate: "2026-07-03T09:00:00.000000",
  totalProfitCostNet: null,
  totalProfitCostGross: null,
  totalProfitCostVatZero: "800.00",
  totalAmount: "800.00",
  totalFundsRemainingAfterClaim: "9200.00",
  claimDecision: {
    claimDecisionId: 126,
    decision: "PAY_IN_FULL",
    decisionReasons: [],
    decisionAmount: {
      profitCostNet: null,
      profitCostGross: null,
      profitCostVatZero: "800.00",
      disbursementNet: null,
      disbursementGross: null,
      disbursementVatZero: "50.00",
    },
  },
};

const assessedRejectedClaimDetail = {
  ...claimDetail,
  claimReference: ASSESSED_REJECTED_CLAIM_REFERENCE,
  claimTypeId: "FINAL_BILL",
  submissionDate: "2026-07-02T09:00:00.000000",
  totalProfitCostNet: "170.00",
  totalProfitCostGross: null,
  totalProfitCostVatZero: null,
  totalAmount: "170.00",
  totalFundsRemainingAfterClaim: "10000.00",
  claimCostTemplateFile: {
    claimCostTemplateFileId: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    claimCostTemplateFileName: "final_bill_costs.xlsx",
    fileSize: 20480,
  },
  claimEvidence: [
    {
      claimEvidenceId: "test_evidence_1",
      fileName: "claim-evidence-1.pdf",
      fileSize: 1572864,
    },
    {
      claimEvidenceId: "test_evidence_2",
      fileName: "claim-evidence-2.pdf",
    },
  ],
  claimDecision: {
    claimDecisionId: 125,
    decision: "REJECT",
    decisionReasons: [
      { reasonCode: "MANUAL_REJECTION", justification: "Not allowed" },
    ],
    decisionAmount: null,
  },
};

const assessedProfitPoaClaimDetail = {
  ...claimDetail,
  claimReference: ASSESSED_PROFIT_POA_CLAIM_REFERENCE,
  claimTypeId: "PAYMENT_ON_ACCOUNT",
  submissionDate: "2026-07-04T09:00:00.000000",
  totalProfitCostNet: "1000.00",
  totalProfitCostGross: "1200.00",
  totalProfitCostVatZero: null,
  totalAmount: "1200.00",
  totalFundsRemainingAfterClaim: "8800.00",
  poaTypeId: "PROFIT_COST",
  claimDecision: {
    claimDecisionId: 127,
    decision: "PAY_IN_FULL",
    decisionReasons: [],
    decisionAmount: {
      profitCostNet: "1000.00",
      profitCostGross: "1200.00",
      profitCostVatZero: null,
      disbursementNet: null,
      disbursementGross: null,
      disbursementVatZero: null,
    },
  },
};

const assessedDisbursementPoaClaimDetail = {
  ...claimDetail,
  claimReference: ASSESSED_DISBURSEMENT_POA_CLAIM_REFERENCE,
  claimTypeId: "PAYMENT_ON_ACCOUNT",
  submissionDate: "2026-07-05T09:00:00.000000",
  totalProfitCostNet: "100.00",
  totalProfitCostGross: "120.00",
  totalProfitCostVatZero: null,
  totalAmount: "120.00",
  totalFundsRemainingAfterClaim: "8880.00",
  poaTypeId: "EXPERT_COST",
  claimDecision: {
    claimDecisionId: 128,
    decision: "PAY_IN_FULL",
    decisionReasons: [],
    decisionAmount: {
      profitCostNet: null,
      profitCostGross: null,
      profitCostVatZero: null,
      disbursementNet: "100.00",
      disbursementGross: "120.00",
      disbursementVatZero: null,
    },
  },
};

const submittedPoaClaimDetail = {
  ...claimDetail,
  claimReference: "INQC-0015-0015",
  claimDecision: null,
};

/**
 * Public bodies reference data returned by GET /applications/public-bodies.
 */
const publicBodies = [
  {
    publicBodyId: "Attorney General's Office",
    publicBodyDescription: "Attorney General's Office",
  },
  {
    publicBodyId: "Cabinet Office",
    publicBodyDescription: "Cabinet Office",
  },
  {
    publicBodyId: "Department for Transport",
    publicBodyDescription: "Department for Transport",
  },
  {
    publicBodyId: "Home Office",
    publicBodyDescription: "Home Office",
  },
  {
    publicBodyId: "Ministry of Defence",
    publicBodyDescription: "Ministry of Defence",
  },
];

/**
 * Application history events returned by GET /applications/:id/history.
 */
const applicationHistory = [
  {
    timestamp: "2026-05-18T15:49:07.455255",
    actor: "System",
    eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_001,
    eventData: null,
  },
  {
    timestamp: "2026-05-19T09:00:00.000000",
    actor: "Jane Smith",
    eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_002,
    eventData: { meritsDecision: "granted" },
  },
  {
    timestamp: "2026-05-20T11:30:00.000000",
    actor: "Caseworker",
    eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_X_001,
    eventData: { noteText: "A".repeat(1000) },
  },
  {
    timestamp: "2026-05-21T09:00:00.000000",
    actor: "System",
    eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_001,
    eventData: {
      claimType: "PAYMENT_ON_ACCOUNT",
      claimReference: "INQC-0010-0010",
    },
  },
  {
    timestamp: "2026-05-22T09:00:00.000000",
    actor: "Caseworker",
    eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_002,
    eventData: {
      claimType: "FINAL_BILL",
      claimDecision: "REJECTED",
      claimReference: "INQC-0020-0020",
      decisionJustification: "Insufficient supporting information",
    },
  },
];

export const PAYMENT_EXTRACT_CSV =
  "Claim Reference,Firm Account Number,Amount,Paid Date\n" +
  "INQC-0001-0001,1473,1200.00,2025-04-10\n";

const DONT_KNOW_PREVIOUS_APPLICATION_REFERENCE = "INQ-YYY-013";

const duplicateApplicationReferences: Record<string, string[]> = {
  "INQ-YYY-001": ["INQ-YYY-006", "INQ-YYY-010"],
  "INQ-YYY-002": ["INQ-YYY-004"],
  "INQ-YYY-003": ["INQ-YYY-004"],
  "INQ-YYY-004": ["INQ-YYY-002", "INQ-YYY-003", "INQ-YYY-012"],
  "INQ-YYY-006": ["INQ-YYY-001"],
  "INQ-YYY-010": ["INQ-YYY-001"],
  "INQ-YYY-012": ["INQ-YYY-004"],
};

export const applicationHandlers = [
  http.get(`${TEST_CONFIG.INQUESTS_API_URL}/applications/`, () => {
    return HttpResponse.json(applicationSummaries);
  }),

  http.get(`${TEST_CONFIG.INQUESTS_API_URL}/applications/public-bodies`, () => {
    return HttpResponse.json(publicBodies);
  }),

  http.get(`${TEST_CONFIG.INQUESTS_API_URL}/applications/:id`, ({ params }) => {
    let fullApplication;
    if (params.id == "INQ-YYY-003") {
      fullApplication = fullApplications[1];
    } else {
      fullApplication = fullApplications[0];
    }

    const appToReturn = { ...fullApplication };
    if (params.id === DONT_KNOW_PREVIOUS_APPLICATION_REFERENCE) {
      appToReturn.client = {
        ...appToReturn.client,
        previousApplicationAnswer: "DONT_KNOW",
        prevApplicationReference: null,
      };
    }
    const matchingSummary = applicationSummaries.find(
      (applicationSummary) => applicationSummary.laa_reference === params.id,
    );
    const decision = matchingSummary?.overall_decision ?? SUBMITTED_DECISION;
    appToReturn.overallDecision = decision;
    appToReturn.proceeding!.meritsDecision = decision;
    appToReturn.laaReference = params.id as string;

    return HttpResponse.json({
      ...appToReturn,
      potentialDuplicateApplications: (
        duplicateApplicationReferences[params.id as string] ?? []
      ).map((reference) => ({
        laaReference: reference,
        status:
          applicationSummaries.find(
            (summary) => summary.laa_reference === reference,
          )?.overall_decision ?? SUBMITTED_DECISION,
      })),
      overallDecision: matchingSummary
        ? matchingSummary.overall_decision
        : decision,
    });
  }),

  http.patch(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/refuse-decision`,
    ({ params }) => {
      const matchingSummary = applicationSummaries.find(
        (applicationSummary) => applicationSummary.laa_reference === params.id,
      );
      if (matchingSummary) {
        matchingSummary.overall_decision = REFUSED_DECISION;
      }
      return new HttpResponse(null, { status: 204 });
    },
  ),

  http.patch(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/grant-decision`,
    ({ params }) => {
      const matchingSummary = applicationSummaries.find(
        (applicationSummary) => applicationSummary.laa_reference === params.id,
      );
      if (matchingSummary) {
        matchingSummary.overall_decision = GRANTED_DECISION;
      }
      return new HttpResponse(null, { status: 204 });
    },
  ),

  http.get(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/coroners-letter/:coronersLetterId`,
    ({ params }) => {
      // Return a fake PNG image (1x1 transparent pixel)
      const fakeImageBuffer = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64",
      );
      return new HttpResponse(fakeImageBuffer, {
        status: 200,
        headers: {
          "Content-Type": "image/png",
        },
      });
    },
  ),

  http.get(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/certificate`,
    ({ params }) => {
      if (params.id === "INQ-YYY-999") {
        return new HttpResponse(null, { status: 404 });
      }
      return HttpResponse.json(certificate);
    },
  ),

  http.get(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/history`,
    ({ params }) => {
      if (params.id === "INQ-EVE-NTS") {
        // Return multiple pages of history events for this specific application ID
        return HttpResponse.json(
          applicationHistory
            .concat(applicationHistory)
            .concat(applicationHistory),
        );
      }
      return HttpResponse.json(applicationHistory);
    },
  ),

  http.post(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/note`,
    () => new HttpResponse(null, { status: 204 }),
  ),

  http.get(
    `${TEST_CONFIG.INQUESTS_API_URL}/claims/evidence/:claimEvidenceId`,
    ({ params, request }) => {
      const url = new URL(request.url);
      const disposition = url.searchParams.get("disposition");

      if (
        (params.claimEvidenceId === "test_evidence_1" ||
          params.claimEvidenceId === "test_evidence_2") &&
        (disposition === "inline" || disposition === "attachment")
      ) {
        const fileName = `claim-evidence-${params.claimEvidenceId}.pdf`;
        const fakeEvidenceBuffer = Buffer.from("%PDF-1.4 mock evidence");
        return new HttpResponse(fakeEvidenceBuffer, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `${disposition}; filename="${fileName}"`,
          },
        });
      }

      if (
        params.claimEvidenceId === "3fa85f64-5717-4562-b3fc-2c963f66afa6" &&
        (disposition === "inline" || disposition === "attachment")
      ) {
        const fakeCostBreakdownBuffer = Buffer.from("PK mock cost breakdown");
        return new HttpResponse(fakeCostBreakdownBuffer, {
          status: 200,
          headers: {
            "Content-Type":
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition": `${disposition}; filename="final_bill_costs.xlsx"`,
          },
        });
      }

      return new HttpResponse(null, { status: 404 });
    },
  ),

  http.get(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/claims/:claimReference`,
    ({ params }) => {
      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === "INQC-0010-0010"
      ) {
        return HttpResponse.json(submittedClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === "INQC-0011-0011"
      ) {
        return HttpResponse.json(claimDetailWithoutEvidence);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === "INQC-0012-0012"
      ) {
        return HttpResponse.json(claimDetailVatZeroOnly);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === "INQC-0013-0013"
      ) {
        return HttpResponse.json(finalBillClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === "INQC-0014-0014"
      ) {
        return HttpResponse.json(nilBillClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === "INQC-0015-0015"
      ) {
        return HttpResponse.json(submittedPoaClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === ASSESSED_PAY_IN_FULL_CLAIM_REFERENCE
      ) {
        return HttpResponse.json(assessedPayInFullClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === "INQC-0017-0017"
      ) {
        return HttpResponse.json({
          ...claimDetail,
          ...assessedClaims[1],
          claimReference: "INQC-0017-0017",
          claimDecision: null,
        });
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === ASSESSED_REJECTED_CLAIM_REFERENCE
      ) {
        return HttpResponse.json(assessedRejectedClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === ASSESSED_ZERO_VAT_CLAIM_REFERENCE
      ) {
        return HttpResponse.json(assessedZeroVatClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === ASSESSED_PROFIT_POA_CLAIM_REFERENCE
      ) {
        return HttpResponse.json(assessedProfitPoaClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === ASSESSED_DISBURSEMENT_POA_CLAIM_REFERENCE
      ) {
        return HttpResponse.json(assessedDisbursementPoaClaimDetail);
      }

      if (
        params.id === "INQ-YYY-005" &&
        params.claimReference === "INQC-0016-0016"
      ) {
        return HttpResponse.json({
          ...claimDetail,
          ...assessedClaims[0],
          claimReference: "INQC-0016-0016",
          claimDecision: null,
        });
      }

      return new HttpResponse(null, { status: 404 });
    },
  ),

  http.patch(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/claims/:claimReference/reject`,
    () => new HttpResponse(null, { status: 204 }),
  ),

  http.patch(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/claims/:claimReference/pay-in-full`,
    () => new HttpResponse(null, { status: 204 }),
  ),

  http.get(
    `${TEST_CONFIG.INQUESTS_API_URL}/reports/applications/backlog`,
    () => {
      const backlogCsv = Buffer.from(
        "Application / Case Reference Number,Current Application Status,Application Received Date,Firm Name,Firm Account Number,Proceeding Code,Matter Type\n" +
          "1,SUBMITTED,2026-07-27 08:49:34,YOUNG SWISTAK,1473,IQ011,INQUESTS\n" +
          "2,SUBMITTED,2026-07-27 10:18:22,YOUNG SWISTAK,1473,IQ012,INQUESTS\n" +
          "10,SUBMITTED,2026-07-28 13:48:32,SWITALSKI'S SOLICITORS LTD,3637,IQ012,INQUESTS\n",
      );
      return new HttpResponse(backlogCsv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv",
        },
      });
    },
  ),

  http.get(`${TEST_CONFIG.INQUESTS_API_URL}/reports/claims/backlog`, () => {
    const claimsBacklogCsv = Buffer.from(
      "Application / Case Reference Number,Current Application Status,Application Received Date,Firm Name,Firm Account Number,Proceeding Code,Matter Type\n" +
        "1,SUBMITTED,2026-07-27 08:49:34,YOUNG SWISTAK,1473,IQ011,INQUESTS\n" +
        "2,SUBMITTED,2026-07-27 10:18:22,YOUNG SWISTAK,1473,IQ012,INQUESTS\n" +
        "10,SUBMITTED,2026-07-28 13:48:32,SWITALSKI'S SOLICITORS LTD,3637,IQ012,INQUESTS\n",
    );

    return new HttpResponse(claimsBacklogCsv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
      },
    });
  }),

  http.get(
    `${TEST_CONFIG.INQUESTS_API_URL}/reports/payment-extract`,
    ({ request }) => {
      const { searchParams } = new URL(request.url);
      const from = searchParams.get("from") ?? "";
      const to = searchParams.get("to") ?? "";

      return new HttpResponse(Buffer.from(PAYMENT_EXTRACT_CSV), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename=payment_extract_${from}_${to}.csv`,
        },
      });
    },
  ),

  http.get(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/claims`,
    ({ params, request }) => {
      // Simulate an upstream failure so the Claims tab can degrade gracefully.
      if (params.id === "INQ-YYY-998") {
        return new HttpResponse(null, { status: 500 });
      }

      const url = new URL(request.url);
      const assessed = url.searchParams.get("assessed") === "true";

      // id 7: no claims at all (empty state).
      if (params.id === "INQ-YYY-007") {
        return HttpResponse.json([]);
      }

      // id 6: only claims to be assessed (no assessed claims).
      if (params.id === "INQ-YYY-006") {
        return HttpResponse.json(assessed ? [] : toBeAssessedClaims);
      }

      // id 8: only assessed claims (nothing to be assessed).
      if (params.id === "INQ-YYY-008") {
        return HttpResponse.json(assessed ? assessedClaims : []);
      }

      // Default (e.g. id 5): both lists populated.
      return HttpResponse.json(assessed ? assessedClaims : toBeAssessedClaims);
    },
  ),

  http.patch(
    `${TEST_CONFIG.INQUESTS_API_URL}/applications/:id/public-bodies`,
    ({ params }) => {
      const matchingSummary = applicationSummaries.find(
        (applicationSummary) => applicationSummary.laa_reference === params.id,
      );
      if (!matchingSummary) {
        return new HttpResponse(null, { status: 404 });
      }
      return new HttpResponse(null, { status: 204 });
    },
  ),
];
