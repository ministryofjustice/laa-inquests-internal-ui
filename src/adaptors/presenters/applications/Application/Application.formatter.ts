import {
  formatAddressToHtml,
  escapeHtml,
} from "#src/utils/addressFormatter.js";
import { t } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import type {
  Application,
  Proceeding,
} from "#src/adaptors/models/application.types.js";
import { logger } from "#src/infrastructure/logging/logger.js";
import { labelForCode } from "#src/adaptors/presenters/utils/codeLabel.js";
import { formatCurrency } from "#src/utils/formatter.js";

export function mapCertificateTypeForDisplay(certificateType: string): string {
  return labelForCode("certificateType", certificateType);
}

export function mapClientInvolvementTypeForDisplay(
  clientInvolvementType: string,
): string {
  return labelForCode("clientRole", clientInvolvementType);
}

// Undefined when the API sent no answer, so the row is left out
export function mapPreviousApplicationAnswerForDisplay(
  answer: string | null | undefined,
): string | undefined {
  if (!answer) {
    return undefined;
  }
  return labelForCode("previousApplicationAnswer", answer);
}

export function mapLevelOfServiceForDisplay(levelOfService: string): string {
  return labelForCode("levelOfService", levelOfService);
}

export function mapScopeLimitationHeadingForDisplay(
  scopeLimitationHeading: string,
): string {
  return labelForCode("scopeLimitation", scopeLimitationHeading);
}

export function mapCategoryOfLawForDisplay(categoryOfLaw: string): string {
  return labelForCode("categoryOfLaw", categoryOfLaw);
}

export function mapApplicationStatusForDisplay(status: string): string {
  return labelForCode("applicationStatus", status);
}

export function getHomeAddressDisplay(application: Application): string {
  if (application.client.hasNoFixedAbode === true) {
    return t("pages.applicationOverview.address.noFixedAbode");
  }

  if (!application.client.homeAddress) {
    return t("pages.applicationOverview.address.notProvided");
  }

  return formatAddressToHtml(application.client.homeAddress);
}

export function mapApplication(application: Application): Application {
  const applicationType = labelForCode(
    "applicationType",
    application.applicationType,
  );

  const provider = application.provider
    ? {
        ...application.provider,
        firmName: mapProviderFirmName(application.provider.firmName),
      }
    : null;

  return {
    ...application,
    applicationType,
    provider,
  };
}

export function mapProviderFirmName(firmName: string | null): string {
  if (!firmName || firmName.trim().length === 0) {
    return t("pages.applicationOverview.people.provider.fallbackFirmName");
  }

  return firmName;
}

export function mapProceeding(proceeding: Proceeding): Omit<
  Proceeding,
  "substantiveCostLimitation"
> & {
  substantiveCostLimitation: string;
} {
  return {
    ...proceeding,
    certificateType: mapCertificateTypeForDisplay(proceeding.certificateType),
    clientInvolvementType: mapClientInvolvementTypeForDisplay(
      proceeding.clientInvolvementType,
    ),
    levelOfService: mapLevelOfServiceForDisplay(proceeding.levelOfService),
    scopeLimitationHeading: mapScopeLimitationHeadingForDisplay(
      proceeding.scopeLimitationHeading,
    ),
    substantiveCostLimitation: formatCurrency(
      proceeding.substantiveCostLimitation,
    ),
  };
}

export function getCorrespondenceDisplay(
  application: Application,
  clientHomeAddressDisplay: string,
): {
  clientCorrespondenceAddressDisplay: string;
  careOfRecipientDisplay?: string;
} {
  const careOfRecipientDisplay = application.correspondenceRecipient
    ? [
        application.correspondenceRecipient.recipientType,
        application.correspondenceRecipient.recipientName,
      ]
        .filter((line) => typeof line === "string" && line.trim().length > 0)
        .map(escapeHtml)
        .join("<br>")
    : undefined;

  if (
    application.client.correspondenceAddressSource === "USE_CLIENT_HOME_ADDRESS"
  ) {
    return {
      clientCorrespondenceAddressDisplay: clientHomeAddressDisplay,
      careOfRecipientDisplay,
    };
  }

  if (
    application.client.correspondenceAddressSource === "USE_PROVIDER_ADDRESS"
  ) {
    return {
      clientCorrespondenceAddressDisplay: t(
        "pages.applicationOverview.address.providerOfficeAddress",
      ),
      careOfRecipientDisplay,
    };
  }

  if (
    application.client.correspondenceAddressSource === "USE_SPECIFIED_ADDRESS"
  ) {
    if (!application.client.correspondenceAddress) {
      logger.logWarn({
        functionName: "get_correspondence_display",
        message: "Specified correspondence address missing",
        extraContext: {
          event: "correspondence_address_missing",
          laa_reference: application.laaReference,
        },
      });

      return {
        clientCorrespondenceAddressDisplay: t(
          "pages.applicationOverview.address.notProvided",
        ),
        careOfRecipientDisplay,
      };
    }

    return {
      clientCorrespondenceAddressDisplay: formatAddressToHtml(
        application.client.correspondenceAddress,
      ),
      careOfRecipientDisplay,
    };
  }

  logger.logWarn({
    functionName: "get_correspondence_display",
    message: "Unknown correspondence address source",
    extraContext: {
      event: "correspondence_address_source_unknown",
      laa_reference: application.laaReference,
      correspondence_address_source:
        application.client.correspondenceAddressSource,
    },
  });

  return {
    clientCorrespondenceAddressDisplay: application.client.correspondenceAddress
      ? formatAddressToHtml(application.client.correspondenceAddress)
      : t("pages.applicationOverview.address.notProvided"),
    careOfRecipientDisplay,
  };
}
