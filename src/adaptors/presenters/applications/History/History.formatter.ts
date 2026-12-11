import { escapeHtml } from "#src/utils/addressFormatter.js";
import { t } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import {
  labelForCode,
  refusalReasonLabel,
} from "#src/adaptors/presenters/utils/codeLabel.js";
import { HISTORY_EVENT_REFERENCE } from "#src/infrastructure/locales/constants.js";
import type { HistoryEvent } from "#src/adaptors/models/application.types.js";

const EVENT_COPY_PREFIX = "pages.applicationOverview.history.events";

// Interpolated values must already be HTML-escaped: the result is rendered as HTML.
function eventText(key: string, values?: Record<string, string>): string {
  return t(`${EVENT_COPY_PREFIX}.${key}`, values);
}

const APPLICATION_DECISION_HEADING_KEYS = new Map([
  ["granted", "applicationGranted"],
  ["refused", "applicationRefused"],
]);

const CLAIM_DECISION_HEADING_KEYS = new Map([
  ["APPROVED", "claimApproved"],
  ["REJECTED", "claimRejected"],
]);

/**
 * Type definition for event formatter functions.
 * Event formatters take optional eventData and return a heading (always bold) and an
 * optional detail (rendered below the heading, not bold).
 */
export type EventFormatter = (
  eventData: Record<string, unknown> | null | undefined,
  laaReference: string,
) => {
  heading: string;
  detail?: string;
  detailIsParagraph?: boolean;
};

/**
 * Registry of history event formatters.
 * Each event reference maps to a formatter function that returns the event description.
 * Dynamic events extract and interpolate data from eventData; static events return fixed strings.
 *
 * To add a new event formatter:
 * 1. Add the event reference from HISTORY_EVENT_REFERENCE as a key
 * 2. Return { heading } for simple events
 * 3. For events that also require a body, extract and format fields from eventData, then return { heading, detail }
 */
export const HISTORY_EVENT_FORMATTERS: Partial<Record<string, EventFormatter>> =
  {
    [HISTORY_EVENT_REFERENCE.EVT_BUS_APP_001]: () => ({
      heading: eventText("applicationReceived"),
    }),
    [HISTORY_EVENT_REFERENCE.EVT_BUS_APP_002]: (eventData) => {
      const decision = escapeHtmlValue(eventData?.meritsDecision).toLowerCase();
      const heading = eventText(
        APPLICATION_DECISION_HEADING_KEYS.get(decision) ??
          "applicationDecisionUnknown",
      );
      if (decision !== "refused") {
        return { heading };
      }

      const formattedRefusalReason = escapeHtml(
        refusalReasonLabel(textValue(eventData?.refusalReason)),
      );
      const formattedRefusalJustification = escapeHtmlValue(
        eventData?.refusalJustification,
      );

      return {
        heading,
        detail: `${formattedRefusalReason}<br />${formattedRefusalJustification}`,
      };
    },
    [HISTORY_EVENT_REFERENCE.EVT_BUS_APP_003]: (eventData) => {
      const encodedLaaReference = encodedPathSegment(eventData?.laaReference);
      return {
        heading: eventText("certificateCreated"),
        detail: `<a href="/applications/${encodedLaaReference}/certificate">${t("pages.applicationOverview.details.viewCertificate")}</a>`,
      };
    },
    [HISTORY_EVENT_REFERENCE.EVT_BUS_APP_004]: (eventData) => {
      const oldPublicBodies = escapeHtmlValue(
        Array.isArray(eventData?.oldPublicBodies)
          ? eventData.oldPublicBodies.join(", ")
          : eventData?.oldPublicBodies,
      );
      const newPublicBodies = escapeHtmlValue(
        Array.isArray(eventData?.newPublicBodies)
          ? eventData.newPublicBodies.join(", ")
          : eventData?.newPublicBodies,
      );
      return {
        heading: eventText("interestedPartiesUpdated", {
          oldPublicBodies,
          newPublicBodies,
        }),
      };
    },
    [HISTORY_EVENT_REFERENCE.EVT_BUS_X_001]: (eventData) => ({
      heading: eventText("caseworkerNoteAdded"),
      detail: formatCaseworkerNote(eventData?.noteText),
    }),
    [HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_001]: (eventData, laaReference) => {
      const claimType = formatClaimType(eventData?.claimType);
      const claimReference = claimReferenceLink(
        laaReference,
        eventData?.claimReference,
      );
      return {
        heading: eventText("claimReceived", { claimType, claimReference }),
      };
    },
    [HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_002]: (eventData, laaReference) => {
      const claimType = formatClaimType(eventData?.claimType);
      const decision = textValue(eventData?.claimDecision).toUpperCase();
      const rejectionReason = formatClaimRejectionReason(
        eventData?.decisionJustification,
      );
      if (decision === "REJECTED" && rejectionReason !== undefined) {
        return {
          heading: eventText("claimRejectedWithReason", { claimType }),
          detail: rejectionReason,
          detailIsParagraph: true,
        };
      }

      const claimReference = claimReferenceLink(
        laaReference,
        eventData?.claimReference,
      );
      return {
        heading: eventText(
          CLAIM_DECISION_HEADING_KEYS.get(decision) ?? "claimAssessed",
          { claimType, claimReference },
        ),
      };
    },
    [HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_003]: (eventData, laaReference) => ({
      heading: eventText("poaClaimAutoApproved", {
        claimReference: claimReferenceLink(
          laaReference,
          eventData?.claimReference,
        ),
      }),
    }),
    [HISTORY_EVENT_REFERENCE.EVT_BUS_CLM_004]: (eventData, laaReference) => {
      const heading = eventText("poaClaimAutoRejected", {
        claimReference: claimReferenceLink(
          laaReference,
          eventData?.claimReference,
        ),
      });
      const reasons = eventData?.rejectionReasons;
      if (reasons === undefined || reasons === null) {
        return { heading };
      }
      if (!Array.isArray(reasons)) {
        throw new Error("Invalid auto-rejection reasons in history event");
      }
      const detail = reasons
        .map((reason: unknown) => {
          if (typeof reason !== "string" || reason.trim() === "") {
            throw new Error("Invalid auto-rejection reason in history event");
          }
          return escapeHtml(labelForCode("autoRejectionReason", reason));
        })
        .join("<br /><br />");
      return { heading, detail, detailIsParagraph: true };
    },

    [HISTORY_EVENT_REFERENCE.EVT_COM_APP_001]: () => ({
      heading: eventText("applicationSubmissionConfirmationSent"),
    }),
    [HISTORY_EVENT_REFERENCE.EVT_COM_APP_002]: () => ({
      heading: eventText("applicationGrantedEmailSent"),
    }),
    [HISTORY_EVENT_REFERENCE.EVT_COM_APP_003]: () => ({
      heading: eventText("applicationGrantedLetterSent"),
    }),
    [HISTORY_EVENT_REFERENCE.EVT_COM_APP_004]: () => ({
      heading: eventText("applicationRefusedEmailSent"),
    }),

    [HISTORY_EVENT_REFERENCE.EVT_COM_CLM_001]: () => ({
      heading: eventText("claimSubmissionConfirmationSent"),
    }),
    [HISTORY_EVENT_REFERENCE.EVT_COM_CLM_002]: () => ({
      heading: eventText("claimApprovedEmailSent"),
    }),
    [HISTORY_EVENT_REFERENCE.EVT_COM_CLM_003]: () => ({
      heading: eventText("claimRejectionEmailSent"),
    }),
  };

function formatClaimRejectionReason(reason: unknown): string | undefined {
  if (typeof reason !== "string" || reason.trim().length === 0) {
    return undefined;
  }

  return escapeHtml(reason);
}

function textValue(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    return String(value);
  }

  throw new Error(`Couldn't format history event eventData`);
}

function escapeHtmlValue(value: unknown): string {
  return escapeHtml(textValue(value));
}

function formatClaimType(claimType: unknown): string {
  return escapeHtml(labelForCode("claimType", textValue(claimType)));
}

function encodedPathSegment(value: unknown): string {
  escapeHtmlValue(value);
  return escapeHtml(encodeURIComponent(String(value)));
}

function claimReferenceLink(
  laaReference: string,
  claimReference: unknown,
): string {
  const escapedClaimReference = escapeHtmlValue(claimReference);
  const encodedClaimReference = encodedPathSegment(claimReference);
  const encodedLaaReference = encodedPathSegment(laaReference);
  return `<a href="/applications/${encodedLaaReference}/claims/${encodedClaimReference}">${escapedClaimReference}</a>`;
}

function formatCaseworkerNote(noteText: unknown): string {
  return escapeHtmlValue(noteText).replaceAll(/\r\n|\r|\n/gv, "<br />");
}

function formatHistoryEventUpdate(
  eventReference: string,
  eventData: Record<string, unknown> | null | undefined,
  laaReference: string,
): string {
  // eslint-disable-next-line @typescript-eslint/prefer-destructuring -- Dynamic property access requires bracket notation
  const formatter = HISTORY_EVENT_FORMATTERS[eventReference];

  try {
    const { heading, detail, detailIsParagraph } = formatter
      ? formatter(eventData, laaReference)
      : { heading: escapeHtml(eventReference) };

    const detailHtml = detail
      ? detailIsParagraph === true
        ? `<p class="govuk-body govuk-!-margin-top-2">${detail}</p>`
        : `<br />${detail}`
      : "";

    return `<strong>${heading}</strong>${detailHtml}`;
  } catch (error) {
    console.error(
      `Error formatting history event for reference ${eventReference}:`,
      error,
    );
    return `<strong>${eventText("formatError")}</strong>`;
  }
}

function formatHistoryTimestamp(timestamp: string): string {
  const hasOffset = /(?:Z|[+\-]\d{2}:?\d{2})$/iv.test(timestamp);
  const date = new Date(hasOffset ? timestamp : `${timestamp}Z`);

  if (isNaN(date.getTime())) {
    return timestamp;
  }

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map(({ type, value }) => [type, value]),
  );

  return `${parts.day} ${parts.month} ${parts.year} ${parts.hour}:${parts.minute}`;
}

export function formatHistoryRows(
  history: HistoryEvent[],
  laaReference: string,
): Array<Array<{ text?: string; html?: string }>> {
  return history.map((event) => {
    const timestamp = formatHistoryTimestamp(event.timestamp);
    const update = formatHistoryEventUpdate(
      event.eventReference,
      event.eventData,
      laaReference,
    );

    // event.actor is rendered via a "text:" table field, which nunjucks auto-escapes on render, so we don't need to escape it here.
    // However, we do need to escape the update, which is rendered via an "html:" table field.
    return [{ text: timestamp }, { text: event.actor }, { html: update }];
  });
}
