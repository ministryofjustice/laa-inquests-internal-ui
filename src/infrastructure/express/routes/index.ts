import express from "express";
import type { NextFunction, Request, Response } from "express";
import { ConfidentialClientApplication } from "@azure/msal-node";

import createApplicationRouter from "#src/infrastructure/express/routes/application.router.js";
import { createApplicationDecisionRouter } from "#src/infrastructure/express/routes/applicationDecision.router.js";
import { createPublicAuthorityRouter } from "#src/infrastructure/express/routes/publicAuthority.router.js";
import { createAuthRouter } from "#src/infrastructure/express/routes/auth.router.js";
import { ApplicationAdaptor } from "#src/adaptors/presenters/applications/Application.adaptor.js";
import { ClaimAssessmentAdaptor } from "#src/adaptors/presenters/applications/ClaimAssessment.adaptor.js";
import { ConfirmProfitCostsAdaptor } from "#src/adaptors/presenters/applications/ConfirmProfitCosts/ConfirmProfitCosts.adaptor.js";
import { ApplicationDecisionAdaptor } from "#src/adaptors/presenters/applications/ApplicationDecision/ApplicationDecision.adaptor.js";
import { ConfirmDisbursementCostsAdaptor } from "#src/adaptors/presenters/applications/ConfirmDisbursementCosts/ConfirmDisbursementCosts.adaptor.js";
import { CheckYourAnswersAdaptor } from "#src/adaptors/presenters/applications/CheckYourAnswers/CheckYourAnswers.adaptor.js";
import { PublicAuthorityAdaptor } from "#src/adaptors/presenters/applications/PublicAuthority/PublicAuthority.adaptor.js";
import { ApplicationAPIAdaptor } from "#src/adaptors/source/inquests-api/applications/ApplicationAPI/ApplicationAPI.adaptor.js";
import { ClaimsAPIAdaptor } from "#src/adaptors/source/inquests-api/claims/ClaimsAPI/ClaimsAPI.adaptor.js";
import { AuthAdaptor } from "#src/adaptors/presenters/auth/Auth.adaptor.js";
import { EntraAuthAdaptor } from "#src/adaptors/source/auth/EntraAuth.adaptor.js";
import { requireAuth } from "#src/infrastructure/express/middleware/auth/requireAuth.js";
import { captureAnalyticsBasePath } from "#src/infrastructure/express/middleware/nunjucks/setupAnalyticsPagePath.js";
import axios from "axios";
import { SessionHelper } from "#src/infrastructure/express/session/SessionHelper.js";
import config from "#src/infrastructure/config/config.js";
import { ApplicationDecisionValidator } from "#src/adaptors/presenters/applications/ApplicationDecision/ApplicationDecision.validator.js";
import { ClaimAssessmentValidator } from "#src/adaptors/presenters/applications/ClaimAssessment.validator.js";
import { ConfirmProfitCostsValidator } from "#src/adaptors/presenters/applications/ConfirmProfitCosts/ConfirmProfitCosts.validator.js";
import { ConfirmDisbursementCostsValidator } from "#src/adaptors/presenters/applications/ConfirmDisbursementCosts/ConfirmDisbursementCosts.validator.js";
import { PublicAuthorityValidator } from "#src/adaptors/presenters/applications/PublicAuthority/PublicAuthority.validator.js";
import { PrepareDecisionFormUseCase } from "#src/use-cases/applications/decision/PrepareDecisionForm.useCase.js";
import { ProcessDecisionSelectionUseCase } from "#src/use-cases/applications/decision/ProcessDecisionSelection.useCase.js";
import { ProcessJustificationUseCase } from "#src/use-cases/applications/decision/ProcessJustification.useCase.js";
import { ProcessCertificateStartDateUseCase } from "#src/use-cases/applications/decision/ProcessCertificateStartDate.useCase.js";
import { PrepareConfirmationViewUseCase } from "#src/use-cases/applications/decision/PrepareConfirmationView.useCase.js";
import { RefuseDecisionUseCase } from "#src/use-cases/applications/decision/RefuseDecision.useCase.js";
import { GrantDecisionUseCase } from "#src/use-cases/applications/decision/GrantDecision.useCase.js";
import { BuildApplicationOverviewViewUseCase } from "#src/use-cases/applications/overview/BuildApplicationOverviewView.useCase.js";
import { GetApplicationUseCase } from "#src/use-cases/applications/overview/GetApplication.useCase.js";
import { BuildApplicationClaimsViewUseCase } from "#src/use-cases/applications/claims/BuildApplicationClaimsView.useCase.js";
import { BuildClaimAssessmentViewUseCase } from "#src/use-cases/applications/claims/BuildClaimAssessmentView.useCase.js";
import { ProcessClaimAssessmentUseCase } from "#src/use-cases/applications/claims/ProcessClaimAssessment.useCase.js";
import { ProcessNilBillAndPOAPayInFullDecisionUseCase } from "#src/use-cases/applications/claims/ProcessNilBillAndPOAPayInFullDecision.useCase.js";
import { RejectClaimUseCase } from "#src/use-cases/applications/claims/RejectClaim.useCase.js";
import { BuildClaimRejectionViewUseCase } from "#src/use-cases/applications/claims/BuildClaimRejectionView.useCase.js";
import { GetClaimEvidenceUseCase } from "#src/use-cases/applications/claims/GetClaimEvidence.useCase.js";
import { BuildCertificateViewUseCase } from "#src/use-cases/applications/overview/BuildCertificateView.useCase.js";
import { AllApplicationsAdaptor } from "#src/adaptors/presenters/home/AllApplications.adaptor.js";
import { HomeAdaptor } from "#src/adaptors/presenters/home/Home.adaptor.js";
import { BuildApplicationsListViewUseCase } from "#src/use-cases/home/BuildApplicationsListView.useCase.js";
import { AddHistoryNoteUseCase } from "#src/use-cases/applications/history/AddHistoryNote.useCase.js";
import { ReportsAdaptor } from "#src/adaptors/presenters/reports/Reports.adaptor.js";
import { CookiesAdaptor } from "#src/adaptors/presenters/cookies/Cookies.adaptor.js";
import { createReportsRouter } from "#src/infrastructure/express/routes/reports.router.js";
import { ReportsAPIAdaptor } from "#src/adaptors/source/inquests-api/reports/ReportsAPI/ReportsAPI.adaptor.js";
import { DownloadApplicationsBacklogReportUseCase } from "#src/use-cases/reports/DownloadApplicationsBacklogReport.useCase.js";
import { DownloadClaimsBacklogReportUseCase } from "#src/use-cases/reports/DownloadClaimsBacklogReport.useCase.js";
import { DownloadCostEstimationReportUseCase } from "#src/use-cases/reports/DownloadCostEstimationReport.useCase.js";
import { DownloadDateRangeReportUseCase } from "#src/use-cases/reports/DownloadDateRangeReport.useCase.js";
import { DateRangeReportValidator } from "#src/adaptors/presenters/reports/DateRangeReport/DateRangeReport.validator.js";
import { CertificateAdaptor } from "#src/adaptors/presenters/applications/Certificate.adaptor.js";
import { PreparePublicAuthorityFormUseCase } from "#src/use-cases/applications/publicAuthority/PreparePublicAuthorityForm.useCase.js";
import { ProcessPublicAuthoritySelectionUseCase } from "#src/use-cases/applications/publicAuthority/ProcessPublicAuthoritySelection.useCase.js";
import { PrepareConfirmPublicAuthorityViewUseCase } from "#src/use-cases/applications/publicAuthority/PrepareConfirmPublicAuthorityView.useCase.js";
import { ConfirmPublicAuthorityUpdateUseCase } from "#src/use-cases/applications/publicAuthority/ConfirmPublicAuthorityUpdate.useCase.js";
import { GetPublicBodiesUseCase } from "#src/use-cases/applications/publicAuthority/GetPublicBodies.useCase.js";
import { AddHistoryNoteValidator } from "#src/adaptors/presenters/applications/AddHistoryNote.validator.js";
import { BuildCheckYourAnswersViewUseCase } from "#src/use-cases/applications/claims/BuildCheckYourAnswersView.useCase.js";
import { PayInFullClaimUseCase } from "#src/use-cases/applications/claims/PayInFullClaim.useCase.js";
import { BuildClaimPaidInFullViewUseCase } from "#src/use-cases/applications/claims/BuildClaimPaidInFullView.useCase.js";
import { GetCoronersLetterDocumentUseCase } from "#src/use-cases/applications/documents/GetCoronersLetterDocument.useCase.js";
import { SearchApplicationAdaptor } from "#src/adaptors/presenters/applications/SearchApplication/SearchApplication.adaptor.js";
import { SearchApplicationValidator } from "#src/adaptors/presenters/applications/SearchApplication/SearchApplication.validator.js";
import { RetrieveApplicationReferenceUseCase } from "#src/use-cases/applications/claims/RetrieveApplicationReference.useCase.js";
import createClaimRouter from "#src/infrastructure/express/routes/claim.router.js";
import { SearchClaimAdaptor } from "#src/adaptors/presenters/applications/SearchClaim/SearchClaim.adaptor.js";
import { SearchClaimValidator } from "#src/adaptors/presenters/applications/SearchClaim/SearchClaim.validator.js";
import { createCookiesRouter } from "#src/infrastructure/express/routes/cookies.router.js";
import { createAccessibilityStatementRouter } from "#src/infrastructure/express/routes/accessibilityStatement.router.js";
import { AccessibilityStatementAdaptor } from "#src/adaptors/presenters/footer/AccessibilityStatement.adaptor.js";
import { createHelpRouter } from "#src/infrastructure/express/routes/help.router.js";
import { HelpAdaptor } from "#src/adaptors/presenters/footer/Help.adaptor.js";
import { createClaimsAssessmentRouter } from "./claimsAssessment.router.js";
import {
  applicationDecisionJourneyGuard,
  claimDecisionJourneyGuard,
  publicAuthorityJourneyGuard,
} from "../middleware/accessControl/journeyGuard.js";

const router = express.Router();
const SUCCESSFUL_REQUEST = 200;
const UNSUCCESSFUL_REQUEST = 500;

/**
 * Adapters and Clients
 */

function createAuthSource(): EntraAuthAdaptor {
  const entraClient = new ConfidentialClientApplication({
    auth: {
      clientId: config.AUTH_CLIENT_ID,
      authority: config.AUTH_DIRECTORY_URL,
      clientSecret: config.AUTH_CLIENT_SECRET,
    },
  });
  return new EntraAuthAdaptor(entraClient);
}

const viewApplicationAdaptor = new ApplicationAPIAdaptor(
  axios,
  config.INQUESTS_API_URL,
);
const reportsApiAdaptor = new ReportsAPIAdaptor(axios, config.INQUESTS_API_URL);
const claimsAdaptor = new ClaimsAPIAdaptor(axios, config.INQUESTS_API_URL);
const buildApplicationOverviewViewUseCase =
  new BuildApplicationOverviewViewUseCase(viewApplicationAdaptor);
const buildApplicationClaimsViewUseCase = new BuildApplicationClaimsViewUseCase(
  claimsAdaptor,
);
const buildClaimAssessmentViewUseCase = new BuildClaimAssessmentViewUseCase(
  viewApplicationAdaptor,
  claimsAdaptor,
);
const prepareDecisionFormUseCase = new PrepareDecisionFormUseCase();
const processDecisionSelectionUseCase = new ProcessDecisionSelectionUseCase();
const processJustificationUseCase = new ProcessJustificationUseCase();
const processCertificateStartDateUseCase =
  new ProcessCertificateStartDateUseCase();
const prepareConfirmationViewUseCase = new PrepareConfirmationViewUseCase();
const submitDecisionUseCase = new RefuseDecisionUseCase(viewApplicationAdaptor);
const grantDecisionUseCase = new GrantDecisionUseCase(viewApplicationAdaptor);
const buildApplicationsListViewUseCase = new BuildApplicationsListViewUseCase(
  viewApplicationAdaptor,
);
const buildCertificateViewUseCase = new BuildCertificateViewUseCase(
  viewApplicationAdaptor,
);
const getCoronersLetterDocumentUseCase = new GetCoronersLetterDocumentUseCase(
  viewApplicationAdaptor,
);
const applicationDisplayAdaptor = new ApplicationAdaptor(
  viewApplicationAdaptor,
  buildApplicationClaimsViewUseCase,
  new SessionHelper(),
  buildApplicationOverviewViewUseCase,
  undefined,
  new AddHistoryNoteUseCase(viewApplicationAdaptor),
  new AddHistoryNoteValidator(),
  getCoronersLetterDocumentUseCase,
);
const claimAssessmentAdaptor = new ClaimAssessmentAdaptor(
  new SessionHelper(),
  buildClaimAssessmentViewUseCase,
  new RejectClaimUseCase(claimsAdaptor),
  new BuildClaimRejectionViewUseCase(claimsAdaptor),
  new GetClaimEvidenceUseCase(claimsAdaptor),
  new ProcessNilBillAndPOAPayInFullDecisionUseCase(claimsAdaptor),
  new ClaimAssessmentValidator(),
  new ProcessClaimAssessmentUseCase(),
);
const certificateDisplayAdaptor = new CertificateAdaptor(
  buildCertificateViewUseCase,
);
const confirmProfitCostsAdaptor = new ConfirmProfitCostsAdaptor(
  new SessionHelper(),
  new ConfirmProfitCostsValidator(),
);
const confirmDisbursementCostsAdaptor = new ConfirmDisbursementCostsAdaptor(
  new SessionHelper(),
  new ConfirmDisbursementCostsValidator(),
);
const checkYourAnswersAdaptor = new CheckYourAnswersAdaptor(
  new SessionHelper(),
  new BuildCheckYourAnswersViewUseCase(claimsAdaptor),
  new PayInFullClaimUseCase(claimsAdaptor),
  new BuildClaimPaidInFullViewUseCase(claimsAdaptor),
);
const allApplicationsAdaptor = new AllApplicationsAdaptor(
  new SessionHelper(),
  buildApplicationsListViewUseCase,
);
const homeAdaptor = new HomeAdaptor(new SessionHelper());
const accessibilityStatementAdaptor = new AccessibilityStatementAdaptor();
const helpAdaptor = new HelpAdaptor();

const reportsAdaptor = new ReportsAdaptor(
  {
    downloadApplicationsBacklogReportUseCase:
      new DownloadApplicationsBacklogReportUseCase(reportsApiAdaptor),
    downloadClaimsBacklogReportUseCase: new DownloadClaimsBacklogReportUseCase(
      reportsApiAdaptor,
    ),
    downloadCostEstimationReportUseCase:
      new DownloadCostEstimationReportUseCase(reportsApiAdaptor),
    downloadDateRangeReportUseCase: new DownloadDateRangeReportUseCase(
      reportsApiAdaptor,
    ),
  },
  new DateRangeReportValidator(),
);
const cookiesAdaptor = new CookiesAdaptor();
const applicationDecisionAdaptor = new ApplicationDecisionAdaptor(
  viewApplicationAdaptor,
  new SessionHelper(),
  new ApplicationDecisionValidator(),
  {
    prepareDecisionFormUseCase,
    processDecisionSelectionUseCase,
    processJustificationUseCase,
    processCertificateStartDateUseCase,
    prepareConfirmationViewUseCase,
    refuseDecisionUseCase: submitDecisionUseCase,
    grantDecisionUseCase,
    getApplicationUseCase: new GetApplicationUseCase(viewApplicationAdaptor),
  },
);
const publicAuthorityAdaptor = new PublicAuthorityAdaptor(
  viewApplicationAdaptor,
  new SessionHelper(),
  new PublicAuthorityValidator(),
  {
    preparePublicAuthorityFormUseCase: new PreparePublicAuthorityFormUseCase(),
    processPublicAuthoritySelectionUseCase:
      new ProcessPublicAuthoritySelectionUseCase(),
    prepareConfirmPublicAuthorityViewUseCase:
      new PrepareConfirmPublicAuthorityViewUseCase(),
    confirmPublicAuthorityUpdateUseCase:
      new ConfirmPublicAuthorityUpdateUseCase(viewApplicationAdaptor),
    getPublicBodiesUseCase: new GetPublicBodiesUseCase(viewApplicationAdaptor),
    getApplicationUseCase: new GetApplicationUseCase(viewApplicationAdaptor),
  },
);
const authAdaptor = new AuthAdaptor(
  createAuthSource(),
  config.AUTH_REDIRECT_URI,
  config.AUTH_POST_LOGOUT_URI,
  config.AUTH_SCOPES,
);

/**
 * Routes
 */

if (config.ENVIRONMENT === "dev" || config.ENVIRONMENT === "local") {
  router.get(
    "/dev/all-applications",
    requireAuth,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        await allApplicationsAdaptor.renderHomePage(req, res);
      } catch (err: unknown) {
        next(err);
      }
    },
  );
}

router.get(
  "/",
  requireAuth,
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      homeAdaptor.renderHome(req, res);
    } catch (err: unknown) {
      next(err);
    }
  },
);

// liveness and readiness probes for Helm deployments
router.get("/status", (req: Request, res: Response): void => {
  res.status(SUCCESSFUL_REQUEST).send("OK");
});

router.get("/health", (req: Request, res: Response): void => {
  res.status(SUCCESSFUL_REQUEST).send("Healthy");
});

router.get("/error", (req: Request, res: Response): void => {
  // Simulate an error
  res
    .set("X-Error-Tag", "TEST_500_ALERT")
    .status(UNSUCCESSFUL_REQUEST)
    .send("Internal Server Error");
});

router.use(
  "/auth",
  captureAnalyticsBasePath,
  createAuthRouter(express.Router(), authAdaptor),
);

router.use(
  "/reports",
  captureAnalyticsBasePath,
  requireAuth,
  createReportsRouter(express.Router(), reportsAdaptor),
);

router.use(
  "/help",
  captureAnalyticsBasePath,
  requireAuth,
  createHelpRouter(express.Router(), helpAdaptor),
);
router.use(
  "/cookies",
  captureAnalyticsBasePath,
  requireAuth,
  createCookiesRouter(express.Router(), cookiesAdaptor),
);

router.use(
  "/accessibility-statement",
  captureAnalyticsBasePath,
  createAccessibilityStatementRouter(
    express.Router(),
    accessibilityStatementAdaptor,
  ),
);

router.use("/claims", captureAnalyticsBasePath, requireAuth, [
  createClaimRouter(
    express.Router(),
    new SearchClaimAdaptor(
      new SearchClaimValidator(),
      new RetrieveApplicationReferenceUseCase(claimsAdaptor),
    ),
  ),
]);

router.use("/applications", captureAnalyticsBasePath, requireAuth, [
  createApplicationRouter(
    express.Router(),
    applicationDisplayAdaptor,
    certificateDisplayAdaptor,
    new SearchApplicationAdaptor(new SearchApplicationValidator()),
  ),
  createApplicationDecisionRouter(
    express.Router().use(applicationDecisionJourneyGuard),
    applicationDecisionAdaptor,
  ),
  createPublicAuthorityRouter(
    express.Router().use(publicAuthorityJourneyGuard),
    publicAuthorityAdaptor,
  ),
]);

router.use(
  "/applications/:laaReference/claims",
  captureAnalyticsBasePath,
  requireAuth,
  [
    createClaimsAssessmentRouter(
      express.Router({ mergeParams: true }).use(claimDecisionJourneyGuard),
      claimAssessmentAdaptor,
      confirmProfitCostsAdaptor,
      confirmDisbursementCostsAdaptor,
      checkYourAnswersAdaptor,
    ),
  ],
);

export default router;
