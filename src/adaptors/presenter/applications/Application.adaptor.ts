import type { Request, Response } from "express";
import type { ClaimSummary } from "#src/adaptors/models/claim.types.js";
import type { ApplicationPort } from "#src/ports/inquests-api/applications/ApplicationAPI/ApplicationAPI.port.js";
import { logger } from "#src/infrastructure/logging/logger.js";
import { BuildApplicationOverviewViewUseCase } from "#src/use-cases/applications/overview/BuildApplicationOverviewView.useCase.js";
import type { BuildApplicationClaimsViewUseCase } from "#src/use-cases/applications/claims/BuildApplicationClaimsView.useCase.js";
import { BuildApplicationHistoryViewUseCase } from "#src/use-cases/applications/history/BuildApplicationHistoryView.useCase.js";
import { AddHistoryNoteUseCase } from "#src/use-cases/applications/history/AddHistoryNote.useCase.js";
import { formatCurrency } from "#src/utils/formatter.js";
import { formatDate } from "#src/utils/dateFormatter.js";
import { getClaimCost, mapClaimType } from "#src/utils/claim.js";
import {
  CLAIM_STATUSES,
  CLAIM_STATUS_TAG_CLASSES,
  PROTECTED_APPLICATION_FINAL_STATES,
  HISTORY_ITEMS_PER_PAGE,
} from "#src/infrastructure/locales/constants.js";
import { HTTP_BAD_REQUEST } from "#src/infrastructure/express/errorConstants.js";
import { HTTP_NOT_FOUND } from "#src/infrastructure/express/errorConstants.js";
import {
  hasPermission,
  PERMISSIONS,
} from "#src/infrastructure/config/accessControl.js";
import { formatHistoryRows } from "#src/adaptors/presenter/applications/History.formatter.js";
import {
  getHomeAddressDisplay,
  getCorrespondenceDisplay,
  mapApplication,
  mapProceeding,
} from "#src/adaptors/presenter/applications/Application.formatter.js";
import type { SessionHelper } from "#src/infrastructure/express/session/SessionHelper.js";
import { AddHistoryNoteValidator } from "#src/adaptors/presenter/applications/AddHistoryNote.validator.js";
import type { AddHistoryNoteForm } from "#src/adaptors/presenter/models/form.types.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import { GetCoronersLetterDocumentUseCase } from "#src/use-cases/applications/documents/GetCoronersLetterDocument.useCase.js";
import { formatAddressToHtml } from "#src/utils/addressFormatter.js";

const {
  pages: {
    applicationOverview: {
      history: {
        validationErrors: { saveFailed: SAVE_FAILED_ERROR },
      },
    },
  },
} = en;

interface NoteState {
  errorSummaries?: Array<{ text: string; href: string }>;
  noteText?: string;
  noteSuccessBanner?: boolean;
}

export class ApplicationAdaptor {
  viewApplicationAdaptor: ApplicationPort;

  private readonly sessionHelper?: SessionHelper;

  private readonly buildApplicationOverviewViewUseCase: BuildApplicationOverviewViewUseCase;

  private readonly buildApplicationClaimsViewUseCase: BuildApplicationClaimsViewUseCase;

  private readonly buildApplicationHistoryViewUseCase: BuildApplicationHistoryViewUseCase;

  private readonly addHistoryNoteUseCase: AddHistoryNoteUseCase;

  private readonly addHistoryNoteValidator: AddHistoryNoteValidator;

  private readonly getCoronersLetterDocumentUseCase: GetCoronersLetterDocumentUseCase;

  constructor(
    viewApplicationAdaptor: ApplicationPort,
    buildApplicationClaimsViewUseCase: BuildApplicationClaimsViewUseCase,
    sessionHelper?: SessionHelper,
    buildApplicationOverviewViewUseCase: BuildApplicationOverviewViewUseCase = new BuildApplicationOverviewViewUseCase(
      viewApplicationAdaptor,
    ),
    buildApplicationHistoryViewUseCase: BuildApplicationHistoryViewUseCase = new BuildApplicationHistoryViewUseCase(),
    addHistoryNoteUseCase: AddHistoryNoteUseCase = new AddHistoryNoteUseCase(
      viewApplicationAdaptor,
    ),
    addHistoryNoteValidator: AddHistoryNoteValidator = new AddHistoryNoteValidator(),
    getCoronersLetterDocumentUseCase: GetCoronersLetterDocumentUseCase = new GetCoronersLetterDocumentUseCase(
      viewApplicationAdaptor,
    ),
  ) {
    this.viewApplicationAdaptor = viewApplicationAdaptor;
    this.sessionHelper = sessionHelper;
    this.buildApplicationOverviewViewUseCase =
      buildApplicationOverviewViewUseCase;
    this.buildApplicationClaimsViewUseCase = buildApplicationClaimsViewUseCase;
    this.buildApplicationHistoryViewUseCase =
      buildApplicationHistoryViewUseCase;
    this.addHistoryNoteUseCase = addHistoryNoteUseCase;
    this.addHistoryNoteValidator = addHistoryNoteValidator;
    this.getCoronersLetterDocumentUseCase = getCoronersLetterDocumentUseCase;
  }

  async renderApplicationPage(
    req: Request,
    res: Response,
    laaReference: string,
    noteState: NoteState = {},
  ): Promise<void> {
    const { buildApplicationOverviewViewUseCase } = this;

    logger.logInfo({
      functionName: "render_application_page",
      message: "Application overview requested",
      request: req,
      extraContext: {
        event: "application_overview_requested",
        laa_reference: laaReference,
      },
    });

    const overviewViewResult =
      await buildApplicationOverviewViewUseCase.execute({
        laaReference,
        accessToken: req.session.user?.accessToken,
      });

    if (overviewViewResult.status === "INVALID_INPUT") {
      logger.logWarn({
        functionName: "render_application_page",
        message: "Application overview request is invalid",
        request: req,
        extraContext: {
          event: "application_overview_invalid_input",
          laa_reference: laaReference,
          status_code: HTTP_BAD_REQUEST,
        },
      });
      res.status(HTTP_BAD_REQUEST).render("application/error", {
        status: HTTP_BAD_REQUEST,
        error: en.pages.applicationOverview.invalidRequest,
      });
      return;
    }

    const application = mapApplication(overviewViewResult.data.application);
    const isProtectedFinalState = PROTECTED_APPLICATION_FINAL_STATES.includes(
      application.overallDecision ?? "",
    );
    const proceeding = mapProceeding(application.proceeding);
    const clientHomeAddressDisplay = getHomeAddressDisplay(application);
    const { clientCorrespondenceAddressDisplay, careOfRecipientDisplay } =
      getCorrespondenceDisplay(application, clientHomeAddressDisplay);

    const providerOfficeAddressDisplay = formatAddressToHtml(
      application.provider?.officeAddress,
    );

    const claims = await this.#buildClaimsView(
      req,
      laaReference,
      overviewViewResult.data.application.proceeding.substantiveCostLimitation,
    );

    const { historyRows, historyPagination, historyError } =
      await this.#buildHistoryView(req, laaReference);

    const flashMessage = this.sessionHelper?.consumeFlash(
      req,
      "publicAuthority",
    );

    const noteFlash = this.sessionHelper?.consumeFlash(req, "history");

    res.render("application/application-overview", {
      application,
      isProtectedFinalState,
      potentialDuplicateApplications:
        overviewViewResult.data.potentialDuplicateApplications,
      hasLiveCertificate: overviewViewResult.data.hasLiveCertificate,
      proceeding,
      clientHomeAddressDisplay,
      clientCorrespondenceAddressDisplay,
      providerOfficeAddressDisplay,
      careOfRecipientDisplay,
      claims,
      historyRows,
      historyPagination,
      historyError,
      backUrl: "/",
      ...(flashMessage && { successFlash: flashMessage }),
      ...(noteFlash === "note-added" && { noteSuccessBanner: true }),
      ...noteState,
    });
  }

  async #buildClaimsView(
    req: Request,
    laaReference: string,
    substantiveCertificate: number,
  ): Promise<ClaimsViewModel | undefined> {
    const { buildApplicationClaimsViewUseCase } = this;

    if (!hasPermission(req.session.roles ?? [], PERMISSIONS.VIEW_CLAIMS_TAB)) {
      return undefined;
    }

    const claimsViewResult = await buildApplicationClaimsViewUseCase.execute({
      laaReference,
      substantiveCertificate,
      accessToken: req.session.user?.accessToken,
    });

    if (claimsViewResult.status === "INVALID_INPUT") {
      logger.logWarn({
        functionName: "build_claims_view",
        message: "Application claims request is invalid",
        request: req,
        extraContext: {
          event: "application_claims_view_invalid_input",
          laa_reference: laaReference,
        },
      });
      return { unavailable: true };
    }

    const { data } = claimsViewResult;

    return {
      hasClaims: data.hasClaims,
      substantiveCertificate: formatCurrency(data.substantiveCertificate),
      totalRemaining: formatCurrency(data.totalRemaining),
      toBeAssessed: data.toBeAssessedClaims.map((claim) =>
        mapClaimRow(claim, laaReference),
      ),
      assessed: data.assessedClaims.map((claim) =>
        mapClaimRow(claim, laaReference),
      ),
    };
  }

  async #buildHistoryView(
    req: Request,
    laaReference: string,
  ): Promise<{
    historyRows: Array<Array<{ text?: string; html?: string }>>;
    historyPagination: {
      currentPage: number;
      totalPages: number;
      items: Array<{ text?: string; html?: string; selected?: boolean }>;
    };
    historyError: boolean;
  }> {
    const { viewApplicationAdaptor, buildApplicationHistoryViewUseCase } = this;

    const currentHistoryPage =
      parseInt(req.query.currentHistoryPage as string, 10) || 1;

    const historyViewResult = await buildApplicationHistoryViewUseCase.execute({
      laaReference,
      applicationPort: viewApplicationAdaptor,
      accessToken: req.session.user?.accessToken,
    });

    if (historyViewResult.status === "INVALID_INPUT") {
      logger.logWarn({
        functionName: "build_history_view",
        message: "Application history request is invalid",
        request: req,
        extraContext: {
          event: "application_history_view_invalid_input",
          laa_reference: laaReference,
        },
      });
      return {
        historyRows: [],
        historyPagination: { currentPage: 0, totalPages: 0, items: [] },
        historyError: true,
      };
    }

    const historyRows = formatHistoryRows(
      historyViewResult.data.history,
      laaReference,
    );

    const visibleHistoryRows = historyRows.slice(
      HISTORY_ITEMS_PER_PAGE * (currentHistoryPage - 1),
      HISTORY_ITEMS_PER_PAGE * currentHistoryPage,
    );

    const totalPages = this.#getTotalPages(historyRows.length);
    const paginationItems = this.#buildHistoryPaginationItems(
      totalPages,
      currentHistoryPage,
    );

    return {
      historyRows: visibleHistoryRows,
      historyPagination: {
        currentPage: currentHistoryPage,
        totalPages,
        items: paginationItems,
      },
      historyError: false,
    };
  }

  #getTotalPages(totalHistoryRows: number): number {
    return Math.ceil(totalHistoryRows / HISTORY_ITEMS_PER_PAGE);
  }

  #buildHistoryPaginationItems(
    totalPages: number,
    currentPage: number,
  ): Array<{ text?: string; html?: string; selected?: boolean }> {
    const items = Array.from({ length: totalPages }, (_, i) => ({
      text: (i + 1).toString(),
      href: `?currentHistoryPage=${i + 1}`,
      selected: i + 1 === currentPage,
    }));
    return items;
  }

  async serveCoronersLetterDocument(
    req: Request,
    res: Response,
    laaReference: string,
  ): Promise<void> {
    logger.logInfo({
      functionName: "serve_coroners_letter_document",
      message: "Coroner letter requested",
      request: req,
      extraContext: {
        event: "coroners_letter_requested",
        laa_reference: laaReference,
      },
    });

    const result = await this.getCoronersLetterDocumentUseCase.execute({
      laaReference,
      accessToken: req.session.user?.accessToken,
    });

    if (result.status === "INVALID_INPUT") {
      logger.logWarn({
        functionName: "serve_coroners_letter_document",
        message: "Coroner letter request is invalid",
        request: req,
        extraContext: {
          event: "coroners_letter_invalid_input",
          laa_reference: laaReference,
          status_code: HTTP_BAD_REQUEST,
        },
      });
      res.status(HTTP_BAD_REQUEST).render("application/error", {
        status: HTTP_BAD_REQUEST,
        error: en.pages.applicationOverview.documentError.invalidRequest,
      });
    } else if (result.status === "NOT_FOUND") {
      logger.logWarn({
        functionName: "serve_coroners_letter_document",
        message: "Coroner letter not found",
        request: req,
        extraContext: {
          event: "coroners_letter_not_found",
          laa_reference: laaReference,
          status_code: HTTP_NOT_FOUND,
        },
      });
      res.status(HTTP_NOT_FOUND).render("application/error", {
        status: HTTP_NOT_FOUND,
        error: en.pages.applicationOverview.documentError.notFound,
      });
    } else {
      res.setHeader("Content-Type", result.data.contentType);
      res.setHeader("Content-Disposition", "inline");
      res.send(result.data.data);
    }
  }

  async submitHistoryNote(
    req: Request,
    res: Response,
    laaReference: string,
  ): Promise<void> {
    const form = req.body as AddHistoryNoteForm;
    const noteText = form["note-text"].replaceAll(/\r\n/gv, "\n");

    logger.logInfo({
      functionName: "submit_history_note",
      message: "History note submission requested",
      request: req,
      extraContext: {
        event: "history_note_submission_requested",
        laa_reference: laaReference,
      },
    });

    const validationResult =
      this.addHistoryNoteValidator.validateAddHistoryNoteForm({
        "note-text": noteText,
      });

    if (Object.keys(validationResult.errors).length > 0) {
      const errorSummaries = Object.values(validationResult.errors).map(
        (error) => ({
          text: error.text,
          href: "#note-text",
        }),
      );

      await this.renderApplicationPage(req, res, laaReference, {
        errorSummaries,
        noteText,
      });
      return;
    }

    const result = await this.addHistoryNoteUseCase.execute({
      laaReference,
      noteText,
      accessToken: req.session.user?.accessToken,
    });

    if (result.status !== "SUCCESS") {
      await this.renderApplicationPage(req, res, laaReference, {
        errorSummaries: [
          {
            text: SAVE_FAILED_ERROR,
            href: "#note-text",
          },
        ],
        noteText,
      });
      return;
    }

    logger.logInfo({
      functionName: "add_history_note",
      message: "History note added",
      request: req,
      extraContext: {
        event: "history_note_added",
        laa_reference: laaReference,
      },
    });

    this.sessionHelper?.setFlash(req, "history", "note-added");
    res.redirect(`/applications/${laaReference}/overview`);
  }
}

interface ClaimRow {
  date: string;
  total: string;
  status: string;
  statusTag?: {
    text: string;
    classes: string;
  };
  claimType: string;
  claimReference: string;
  href: string;
}

interface ClaimsViewModel {
  unavailable?: boolean;
  hasClaims?: boolean;
  substantiveCertificate?: string;
  totalRemaining?: string;
  toBeAssessed?: ClaimRow[];
  assessed?: ClaimRow[];
}

function mapClaimRow(claim: ClaimSummary, laaReference: string): ClaimRow {
  const statusId = claim.statusId ?? claim.claimDecisionStatus;
  const status = mapClaimStatus(statusId);
  const { [statusId ?? ""]: classes } = CLAIM_STATUS_TAG_CLASSES as Partial<
    Record<string, string>
  >;

  return {
    date: formatDate(claim.submissionDate),
    total: formatCurrency(getClaimCost(claim)),
    status,
    ...(classes && { statusTag: { text: status, classes } }),
    claimType: mapClaimType(claim.claimTypeId),
    claimReference: claim.claimReference,
    href: `/applications/${encodeURIComponent(laaReference)}/claims/${encodeURIComponent(claim.claimReference)}`,
  };
}

function mapClaimStatus(status: string | null | undefined): string {
  if (!status) {
    return "";
  }

  return (CLAIM_STATUSES as Record<string, string>)[status] ?? status;
}
