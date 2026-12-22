import axios, { type AxiosResponse, type AxiosStatic } from "axios";
import type {
  Application,
  HistoryEvent,
} from "#src/adaptors/models/application.types.js";
import {
  ApplicationSchema,
  HistoryEventSchema,
} from "#src/adaptors/models/application.schema.js";
import {
  GRANTED_DECISION,
  REFUSED_DECISION,
  SUBMITTED_DECISION,
} from "#src/infrastructure/locales/constants.js";
import { logger } from "#src/infrastructure/logging/logger.js";
import { buildInquestsApiHeaders } from "#src/adaptors/source/inquests-api/utils.js";
import {
  APPLICATION_ERROR_TYPES,
  ApplicationError,
} from "#src/use-cases/common/applicationError.js";
import {
  classifyApplicationApiHttpFailure,
  getUpstreamStatusContext,
} from "#src/adaptors/source/inquests-api/applications/ApplicationAPI/applicationApiFailure.js";

interface ApplicationApiRequest {
  http: AxiosStatic;
  baseUrl: string;
  laaReference: string;
  accessToken: string | undefined;
}

interface CoronersLetterApiRequest {
  http: AxiosStatic;
  baseUrl: string;
  coronersLetterId: string;
  accessToken: string | undefined;
}

interface OperationMetadata {
  operation: string;
  method: string;
  route: string;
}

const GET_APPLICATION = {
  operation: "get_application",
  method: "GET",
  route: "/applications/:id",
};

const GET_APPLICATION_HISTORY = {
  operation: "get_application_history",
  method: "GET",
  route: "/applications/:id/history",
};

const GET_CORONERS_LETTER = {
  operation: "get_coroners_letter",
  method: "GET",
  route: "/applications/coroners-letter/:coronersLetterId",
};

function requireAccessToken(
  accessToken: string | undefined,
  identifier: string,
  metadata: OperationMetadata,
  startedAt: number,
  identifierKey: "laa_reference" | "coroners_letter_id" = "laa_reference",
): string {
  if (typeof accessToken === "string" && accessToken !== "") {
    return accessToken;
  }

  logger.logError({
    functionName: "application_api_adaptor",
    message: "Inquests API request is missing credentials",
    extraContext: {
      event: "outbound_api_request_failed",
      operation: metadata.operation,
      upstream_method: metadata.method,
      upstream_route: metadata.route,
      failure_reason: "missing_credentials",
      retryable: false,
      duration_ms: Date.now() - startedAt,
      [identifierKey]: identifier,
    },
  });
  throw new ApplicationError(
    APPLICATION_ERROR_TYPES.AUTHENTICATION_REQUIRED,
    metadata.operation,
    false,
  );
}

function logSuccess(
  message: string,
  identifier: string,
  metadata: OperationMetadata,
  startedAt: number,
  identifierKey: "laa_reference" | "coroners_letter_id" = "laa_reference",
): void {
  logger.logInfo({
    functionName: "application_api_adaptor",
    message,
    extraContext: {
      event: "outbound_api_call",
      operation: metadata.operation,
      upstream_method: metadata.method,
      upstream_route: metadata.route,
      [identifierKey]: identifier,
      duration_ms: Date.now() - startedAt,
    },
  });
}

function throwTechnicalFailure(
  error: unknown,
  message: string,
  identifier: string,
  metadata: OperationMetadata,
  startedAt: number,
  identifierKey: "laa_reference" | "coroners_letter_id" = "laa_reference",
): never {
  if (error instanceof ApplicationError) {
    throw error;
  } else if (!axios.isAxiosError(error)) {
    if (error instanceof Error) {
      throw error;
    }
    throw new ApplicationError(
      APPLICATION_ERROR_TYPES.UPSTREAM_REJECTED,
      metadata.operation,
      false,
    );
  }

  const failure = classifyApplicationApiHttpFailure(error);
  if (failure.outcome === "NOT_FOUND") {
    logger.logWarn({
      functionName: "application_api_adaptor",
      message: "Inquests API resource not found upstream",
      extraContext: {
        event: "outbound_api_not_found",
        operation: metadata.operation,
        upstream_method: metadata.method,
        upstream_route: metadata.route,
        upstream_status_code: failure.status,
        duration_ms: Date.now() - startedAt,
        [identifierKey]: identifier,
      },
    });
    throw new ApplicationError(
      APPLICATION_ERROR_TYPES.NOT_FOUND,
      metadata.operation,
      false,
    );
  }

  logger.logError({
    functionName: "application_api_adaptor",
    message,
    err: error,
    extraContext: {
      event: "outbound_api_request_failed",
      operation: metadata.operation,
      upstream_method: metadata.method,
      upstream_route: metadata.route,
      ...getUpstreamStatusContext(failure.status),
      failure_reason: failure.failureReason,
      retryable: failure.retryable,
      duration_ms: Date.now() - startedAt,
      [identifierKey]: identifier,
    },
  });
  throw new ApplicationError(
    failure.type,
    metadata.operation,
    failure.retryable,
  );
}

export async function getApplication(
  request: ApplicationApiRequest,
): Promise<Application> {
  const { http, baseUrl, laaReference } = request;
  const startedAt = Date.now();
  const accessToken = requireAccessToken(
    request.accessToken,
    laaReference,
    GET_APPLICATION,
    startedAt,
  );

  try {
    const { data }: AxiosResponse<Application> = await http.get(
      `${baseUrl}/applications/${laaReference}`,
      { headers: buildInquestsApiHeaders(accessToken) },
    );
    const result = ApplicationSchema.safeParse(data);
    if (!result.success) {
      logger.logError({
        functionName: "application_api_adaptor",
        message: "Application response validation failed",
        extraContext: {
          event: "outbound_api_request_failed",
          operation: GET_APPLICATION.operation,
          upstream_method: GET_APPLICATION.method,
          upstream_route: GET_APPLICATION.route,
          failure_reason: "invalid_response",
          retryable: false,
          duration_ms: Date.now() - startedAt,
          laa_reference: laaReference,
        },
      });

      throw new ApplicationError(
        APPLICATION_ERROR_TYPES.INVALID_UPSTREAM_RESPONSE,
        GET_APPLICATION.operation,
        false,
      );
    }

    const { data: application } = result;
    const { overallDecision } = application;
    const hasRecognisedMeritsStatus = [
      GRANTED_DECISION,
      REFUSED_DECISION,
      SUBMITTED_DECISION,
    ].includes(overallDecision?.toUpperCase() ?? "");

    if (!hasRecognisedMeritsStatus) {
      logger.logError({
        functionName: "application_api_adaptor",
        message: "Application merits status is unavailable",
        extraContext: {
          event: "application_merits_status_unavailable",
          operation: GET_APPLICATION.operation,
          upstream_method: GET_APPLICATION.method,
          upstream_route: GET_APPLICATION.route,
          failure_reason: overallDecision
            ? "unexpected_status"
            : "missing_status",
          duration_ms: Date.now() - startedAt,
          laa_reference: laaReference,
        },
      });
    }

    logSuccess(
      "Application retrieved upstream",
      laaReference,
      GET_APPLICATION,
      startedAt,
    );
    return {
      ...application,
      overallDecision: hasRecognisedMeritsStatus ? overallDecision : null,
    };
  } catch (error) {
    throwTechnicalFailure(
      error,
      "Application request failed",
      laaReference,
      GET_APPLICATION,
      startedAt,
    );
  }
}

export async function getApplicationHistory(
  request: ApplicationApiRequest,
): Promise<HistoryEvent[]> {
  const { http, baseUrl, laaReference } = request;
  const startedAt = Date.now();
  const accessToken = requireAccessToken(
    request.accessToken,
    laaReference,
    GET_APPLICATION_HISTORY,
    startedAt,
  );

  try {
    const { data }: AxiosResponse<HistoryEvent[]> = await http.get(
      `${baseUrl}/applications/${laaReference}/history`,
      { headers: buildInquestsApiHeaders(accessToken) },
    );
    const result = HistoryEventSchema.array().safeParse(data);
    if (!result.success) {
      logger.logError({
        functionName: "application_api_adaptor",
        message: "Application history response validation failed",
        extraContext: {
          event: "outbound_api_request_failed",
          operation: GET_APPLICATION_HISTORY.operation,
          upstream_method: GET_APPLICATION_HISTORY.method,
          upstream_route: GET_APPLICATION_HISTORY.route,
          failure_reason: "invalid_response",
          retryable: false,
          duration_ms: Date.now() - startedAt,
          laa_reference: laaReference,
        },
      });
      throw new ApplicationError(
        APPLICATION_ERROR_TYPES.INVALID_UPSTREAM_RESPONSE,
        GET_APPLICATION_HISTORY.operation,
        false,
      );
    }

    logSuccess(
      "Application history retrieved upstream",
      laaReference,
      GET_APPLICATION_HISTORY,
      startedAt,
    );
    return result.data;
  } catch (error) {
    throwTechnicalFailure(
      error,
      "Application history request failed",
      laaReference,
      GET_APPLICATION_HISTORY,
      startedAt,
    );
  }
}

export async function getCoronersLetterDocument(
  request: CoronersLetterApiRequest,
): Promise<{ data: Buffer; contentType: string } | undefined> {
  const { http, baseUrl, coronersLetterId } = request;
  const startedAt = Date.now();
  const accessToken = requireAccessToken(
    request.accessToken,
    coronersLetterId,
    GET_CORONERS_LETTER,
    startedAt,
    "coroners_letter_id",
  );

  try {
    const response: AxiosResponse<ArrayBuffer> = await http.get(
      `${baseUrl}/applications/coroners-letter/${encodeURIComponent(coronersLetterId)}`,
      {
        responseType: "arraybuffer",
        headers: buildInquestsApiHeaders(accessToken),
      },
    );
    logSuccess(
      "Coroner letter document retrieved upstream",
      coronersLetterId,
      GET_CORONERS_LETTER,
      startedAt,
      "coroners_letter_id",
    );
    const { headers, data } = response;
    const { "content-type": contentType } = headers;
    return {
      data: Buffer.from(data),
      contentType:
        typeof contentType === "string"
          ? contentType
          : "application/octet-stream",
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const failure = classifyApplicationApiHttpFailure(error);
      if (failure.outcome === "NOT_FOUND") {
        logger.logWarn({
          functionName: "application_api_adaptor",
          message: "Coroner letter not found upstream",
          extraContext: {
            event: "outbound_api_not_found",
            operation: GET_CORONERS_LETTER.operation,
            upstream_method: GET_CORONERS_LETTER.method,
            upstream_route: GET_CORONERS_LETTER.route,
            upstream_status_code: failure.status,
            duration_ms: Date.now() - startedAt,
            coroners_letter_id: coronersLetterId,
          },
        });
        return undefined;
      }
    }

    throwTechnicalFailure(
      error,
      "Coroner letter request failed",
      coronersLetterId,
      GET_CORONERS_LETTER,
      startedAt,
      "coroners_letter_id",
    );
  }
}
