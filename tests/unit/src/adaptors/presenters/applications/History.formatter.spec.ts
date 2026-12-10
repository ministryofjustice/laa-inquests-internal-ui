import { expect } from "chai";

import { formatHistoryRows } from "#src/adaptors/presenters/applications/History.formatter.js";
import { HISTORY_EVENT_REFERENCE } from "#src/infrastructure/locales/constants.js";
import { initializeI18nextSync } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import { copy } from "#tests/unit/helpers/copy.js";

const eventCopy = (
  key: string,
  values: Record<string, string | number> = {},
): string => copy(`pages.applicationOverview.history.events.${key}`, values);

const claimLink = (claimReference: string): string =>
  `<a href="/applications/INQ-001/claims/${claimReference}">${claimReference}</a>`;

describe("HistoryFormatter", () => {
  const laaReference = "INQ-001";

  before(() => {
    initializeI18nextSync();
  });

  it("displays a summer history event in British Summer Time", () => {
    const [row] = formatHistoryRows(
      [
        {
          timestamp: "2026-07-01T15:00:00",
          actor: "Caseworker",
          eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_001,
        },
      ],
      laaReference,
    );

    expect(row?.[0]?.text).to.equal("1 Jul 2026 16:00");
  });

  it("displays a winter history event in Greenwich Mean Time", () => {
    const [row] = formatHistoryRows(
      [
        {
          timestamp: "2026-01-01T15:00:00Z",
          actor: "Caseworker",
          eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_001,
        },
      ],
      laaReference,
    );

    expect(row?.[0]?.text).to.equal("1 Jan 2026 15:00");
  });

  it("displays the correct time when the clocks go forward", () => {
    const [before, after] = formatHistoryRows(
      [
        {
          timestamp: "2026-03-29T00:59:00Z",
          actor: "Caseworker",
          eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_001,
        },
        {
          timestamp: "2026-03-29T01:00:00Z",
          actor: "Caseworker",
          eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_001,
        },
      ],
      laaReference,
    );

    expect(before?.[0]?.text).to.equal("29 Mar 2026 00:59");
    expect(after?.[0]?.text).to.equal("29 Mar 2026 02:00");
  });

  it("displays the correct time when the clocks go back", () => {
    const [before, after] = formatHistoryRows(
      [
        {
          timestamp: "2026-10-25T00:59:00Z",
          actor: "Caseworker",
          eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_001,
        },
        {
          timestamp: "2026-10-25T01:00:00Z",
          actor: "Caseworker",
          eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_001,
        },
      ],
      laaReference,
    );

    expect(before?.[0]?.text).to.equal("25 Oct 2026 01:59");
    expect(after?.[0]?.text).to.equal("25 Oct 2026 01:00");
  });

  describe("escapeHtmlValue()", () => {
    it("formats numeric values correctly", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_003,
            eventData: {
              laaReference: 12345,
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("certificateCreated")}</strong><br /><a href="/applications/12345/certificate">${copy("pages.applicationOverview.details.viewCertificate")}</a>`,
      );
    });

    it("formats string values correctly", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_003,
            eventData: {
              claimReference: "ABC123",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("poaClaimAutoApproved", { claimReference: claimLink("ABC123") })}</strong>`,
      );
    });

    it("throws an error when value is not a string or number", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_003,
            eventData: {
              claimReference: { nested: "object" },
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("formatError")}</strong>`,
      );
    });

    it("Displays an error when value eventData can't be formatted", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_003,
            eventData: {
              claimReference: null,
            },
          },
        ],
        laaReference,
      );

      expect(row?.[0]?.text).to.contain("17 Aug 2026");
      expect(row?.[1]?.text).to.equal("Caseworker");
      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("formatError")}</strong>`,
      );
    });

    it("Still displays other events when an event cannot be formatted", () => {
      const [row1, row2] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_003,
            eventData: {
              claimReference: null,
            },
          },
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_003,
            eventData: {
              claimReference: "ABC123",
            },
          },
        ],
        laaReference,
      );

      expect(row1?.[2]?.html).to.equal(
        `<strong>${eventCopy("formatError")}</strong>`,
      );
      expect(row2?.[2]?.html).to.equal(
        `<strong>${eventCopy("poaClaimAutoApproved", { claimReference: claimLink("ABC123") })}</strong>`,
      );
    });
  });

  describe("History note event formatting", () => {
    it("formats a note event with the note text", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-27T10:00:00.000Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_X_001,
            eventData: {
              noteText: "This is a case note",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("caseworkerNoteAdded")}</strong><br />This is a case note`,
      );
    });

    it("preserves line breaks in note text", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-27T10:00:00.000Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_X_001,
            eventData: {
              noteText: "First line\n\r\nSecond line\rThird line",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("caseworkerNoteAdded")}</strong><br />First line<br /><br />Second line<br />Third line`,
      );
    });

    it("escapes HTML in note text", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-27T10:00:00.000Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_X_001,
            eventData: {
              noteText: '<b>bold</b> & "quoted"',
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.not.contain("<b>");
      expect(row?.[2]?.html).to.contain("&lt;b&gt;bold&lt;/b&gt;");
      expect(row?.[2]?.html).to.contain("&amp;");
      expect(row?.[2]?.html).to.contain("&quot;quoted&quot;");
    });
  });

  describe("Claim event formatting", () => {
    it("renders the claim reference as a hyperlink in the claim submitted message", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_001,
            eventData: {
              claimType: "PAYMENT_ON_ACCOUNT",
              claimReference: "INQC-0010-0010",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("claimReceived", { claimType: "Payment on account", claimReference: claimLink("INQC-0010-0010") })}</strong>`,
      );
    });

    it("renders the claim reference as a hyperlink in the claim assessment complete message", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_002,
            eventData: {
              claimType: "FINAL_BILL",
              claimDecision: "REJECTED",
              claimReference: "INQC-0010-0010",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("claimRejected", { claimType: "Final bill", claimReference: claimLink("INQC-0010-0010") })}</strong>`,
      );
    });

    it("renders the rejection reason instead of the claim reference for a rejected claim", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_002,
            eventData: {
              claimType: "FINAL_BILL",
              claimDecision: "REJECTED",
              claimReference: "INQC-0010-0010",
              decisionJustification: "Insufficient supporting information",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("claimRejectedWithReason", { claimType: "Final bill" })}</strong><p class="govuk-body govuk-!-margin-top-2">Insufficient supporting information</p>`,
      );
    });

    it("renders the claim reference as a hyperlink in the POA auto-rejected message", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "System",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_004,
            eventData: {
              claimReference: "ABC123",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("poaClaimAutoRejected", { claimReference: claimLink("ABC123") })}</strong>`,
      );
    });

    it("renders translated auto-rejection reasons beneath the existing heading", () => {
      const reasons = [
        "MAX_POA_CLAIMS_EXCEEDED",
        "PROFIT_COST_POA_CLAIM_SUBMITTED_TOO_EARLY",
        "CLAIM_EXCEEDS_SUBSTANTIVE_COST_LIMIT",
        "MAX_COUNSEL_POA_CLAIMS_EXCEEDED",
        "COUNSEL_FEE_POA_CLAIM_SUBMITTED_TOO_EARLY",
      ];
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "System",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_004,
            eventData: { claimReference: "ABC123", rejectionReasons: reasons },
          },
        ],
        laaReference,
      );

      const detail = [
        copy("common.codes.autoRejectionReason.MAX_POA_CLAIMS_EXCEEDED"),
        copy(
          "common.codes.autoRejectionReason.PROFIT_COST_POA_CLAIM_SUBMITTED_TOO_EARLY",
        ),
        copy(
          "common.codes.autoRejectionReason.CLAIM_EXCEEDS_SUBSTANTIVE_COST_LIMIT",
        ).replaceAll("'", "&#39;"),
        copy(
          "common.codes.autoRejectionReason.MAX_COUNSEL_POA_CLAIMS_EXCEEDED",
        ),
        copy(
          "common.codes.autoRejectionReason.COUNSEL_FEE_POA_CLAIM_SUBMITTED_TOO_EARLY",
        ),
      ].join("<br /><br />");
      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("poaClaimAutoRejected", { claimReference: claimLink("ABC123") })}</strong><p class="govuk-body govuk-!-margin-top-2">${detail}</p>`,
      );
    });

    it("renders a single auto-rejection reason", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "System",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_004,
            eventData: {
              claimReference: "ABC123",
              rejectionReasons: ["MAX_POA_CLAIMS_EXCEEDED"],
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("poaClaimAutoRejected", { claimReference: claimLink("ABC123") })}</strong><p class="govuk-body govuk-!-margin-top-2">${copy("common.codes.autoRejectionReason.MAX_POA_CLAIMS_EXCEEDED")}</p>`,
      );
    });

    it("escapes unrecognised reasons and does not treat inherited keys as labels", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "System",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_004,
            eventData: {
              claimReference: "ABC123",
              rejectionReasons: ["<script>unknown</script>", "constructor"],
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.contain(
        "&lt;script&gt;unknown&lt;/script&gt;<br /><br />constructor",
      );
      expect(row?.[2]?.html).not.to.contain("<script>");
    });

    it("reports auto-rejection reasons that are not an array", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "System",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_004,
            eventData: {
              claimReference: "ABC123",
              rejectionReasons: "not an array",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("formatError")}</strong>`,
      );
    });

    it("reports invalid auto-rejection reason entries", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "System",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_004,
            eventData: {
              claimReference: "ABC123",
              rejectionReasons: ["MAX_POA_CLAIMS_EXCEEDED", null],
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("formatError")}</strong>`,
      );
    });

    it("errors when the claim reference is absent from the claim submitted event", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_001,
            eventData: {
              claimType: "PAYMENT_ON_ACCOUNT",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("formatError")}</strong>`,
      );
    });

    it("errors when the claim reference is absent from the claim assessment complete event", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_002,
            eventData: {
              claimType: "FINAL_BILL",
              claimDecision: "REJECTED",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("formatError")}</strong>`,
      );
    });

    it("displays the claim reference exactly as stored", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_001,
            eventData: {
              claimType: "PAYMENT_ON_ACCOUNT",
              claimReference: "iNqC-0010-0010",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.contain(">iNqC-0010-0010</a>");
      expect(row?.[2]?.html).to.contain(
        'href="/applications/INQ-001/claims/iNqC-0010-0010"',
      );
    });

    it("escapes HTML in the claim reference", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_001,
            eventData: {
              claimType: "PAYMENT_ON_ACCOUNT",
              claimReference: '<script>"x"</script>',
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.not.contain("<script>");
      expect(row?.[2]?.html).to.contain("&lt;script&gt;");
      expect(row?.[2]?.html).to.contain("&quot;x&quot;");
    });

    it("URL-encodes the claim reference in the link", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_001,
            eventData: {
              claimType: "PAYMENT_ON_ACCOUNT",
              claimReference: "../x?a=1#' onmouseover='alert(1)",
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.contain(
        'href="/applications/INQ-001/claims/..%2Fx%3Fa%3D1%23&#39;%20onmouseover%3D&#39;alert(1)"',
      );
    });
  });

  describe("Application decision event formatting", () => {
    const decisionRow = (eventData: Record<string, unknown>) =>
      formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_002,
            eventData,
          },
        ],
        laaReference,
      )[0];

    it("describes a granted application whatever the case of the decision", () => {
      expect(decisionRow({ meritsDecision: "GRANTED" })?.[2]?.html).to.equal(
        `<strong>${eventCopy("applicationGranted")}</strong>`,
      );
    });

    it("describes a refused application with the refusal reason and justification", () => {
      expect(
        decisionRow({
          meritsDecision: "REFUSED",
          refusalReason: "NOT_IN_SCOPE",
          refusalJustification: "Outside of scope",
        })?.[2]?.html,
      ).to.equal(
        `<strong>${eventCopy("applicationRefused")}</strong><br />Not in scope<br />Outside of scope`,
      );
    });

    it("uses a generic description for an unrecognised decision instead of showing the code", () => {
      expect(decisionRow({ meritsDecision: "WITHDRAWN" })?.[2]?.html).to.equal(
        `<strong>${eventCopy("applicationDecisionUnknown")}</strong>`,
      );
    });
  });

  describe("Claim assessment event formatting", () => {
    const assessmentRow = (claimDecision: string) =>
      formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_002,
            eventData: {
              claimType: "FINAL_BILL",
              claimDecision,
              claimReference: "INQC-0010-0010",
            },
          },
        ],
        laaReference,
      )[0];

    it("describes an approved claim", () => {
      expect(assessmentRow("APPROVED")?.[2]?.html).to.equal(
        `<strong>${eventCopy("claimApproved", { claimType: "Final bill", claimReference: claimLink("INQC-0010-0010") })}</strong>`,
      );
    });

    it("uses a generic description for an unrecognised claim decision instead of showing the code", () => {
      expect(assessmentRow("PAID")?.[2]?.html).to.equal(
        `<strong>${eventCopy("claimAssessed", { claimType: "Final bill", claimReference: claimLink("INQC-0010-0010") })}</strong>`,
      );
    });
  });

  describe("Interested parties event formatting", () => {
    it("lists the old and new interested parties", () => {
      const [row] = formatHistoryRows(
        [
          {
            timestamp: "2026-08-17T08:35:24.110277Z",
            actor: "Caseworker",
            eventReference: HISTORY_EVENT_REFERENCE.EVT_BUS_APP_004,
            eventData: {
              oldPublicBodies: ["Cabinet Office"],
              newPublicBodies: ["Cabinet Office", "Ministry of Justice"],
            },
          },
        ],
        laaReference,
      );

      expect(row?.[2]?.html).to.equal(
        `<strong>${eventCopy("interestedPartiesUpdated", { oldPublicBodies: "Cabinet Office", newPublicBodies: "Cabinet Office, Ministry of Justice" })}</strong>`,
      );
    });
  });

  describe("Communication event formatting", () => {
    const communicationEvents: Array<[string, string]> = [
      [
        HISTORY_EVENT_REFERENCE.EVT_COM_APP_001,
        "applicationSubmissionConfirmationSent",
      ],
      [HISTORY_EVENT_REFERENCE.EVT_COM_APP_002, "applicationGrantedEmailSent"],
      [HISTORY_EVENT_REFERENCE.EVT_COM_APP_003, "applicationGrantedLetterSent"],
      [HISTORY_EVENT_REFERENCE.EVT_COM_APP_004, "applicationRefusedEmailSent"],
      [
        HISTORY_EVENT_REFERENCE.EVT_COM_CLM_001,
        "claimSubmissionConfirmationSent",
      ],
      [HISTORY_EVENT_REFERENCE.EVT_COM_CLM_002, "claimApprovedEmailSent"],
      [HISTORY_EVENT_REFERENCE.EVT_COM_CLM_003, "claimRejectionEmailSent"],
    ];

    communicationEvents.forEach(([eventReference, key]) => {
      it(`describes ${eventReference} from ${key}`, () => {
        const [row] = formatHistoryRows(
          [
            {
              timestamp: "2026-08-17T08:35:24.110277Z",
              actor: "System",
              eventReference,
              eventData: null,
            },
          ],
          laaReference,
        );

        expect(row?.[2]?.html).to.equal(`<strong>${eventCopy(key)}</strong>`);
      });
    });
  });
});
