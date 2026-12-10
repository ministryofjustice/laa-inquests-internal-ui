import type { Request, Response, Router } from "express";
import type { ApplicationDecisionAdaptor } from "#src/adaptors/presenters/applications/ApplicationDecision/ApplicationDecision.adaptor.js";
import type { IdParams, TypedRequest } from "../api.types.js";
import type {
  ApplicationDecisionForm,
  JustificationForm,
  CertificateStartDateForm,
} from "#src/adaptors/presenters/applications/ApplicationDecision/models/form.types.js";

export function createApplicationDecisionRouter(
  applicationDecisionRouter: Router,
  applicationDecisionAdaptor: ApplicationDecisionAdaptor,
): Router {
  applicationDecisionRouter.get(
    "/:laaReference/decision",
    async (req: Request, res: Response): Promise<void> => {
      await applicationDecisionAdaptor.renderApplicationDecisionForm(req, res);
    },
  );

  applicationDecisionRouter.post(
    "/:laaReference/decision",
    async (req: Request, res: Response): Promise<void> => {
      await applicationDecisionAdaptor.processApplicationDecisionForm(
        req as unknown as TypedRequest<ApplicationDecisionForm, IdParams>,
        res,
      );
    },
  );

  applicationDecisionRouter.get(
    "/:laaReference/decision/justification",
    (req: Request, res: Response): void => {
      applicationDecisionAdaptor.renderJustificationForm(req, res);
    },
  );

  applicationDecisionRouter.post(
    "/:laaReference/decision/justification",
    (req: Request, res: Response): void => {
      applicationDecisionAdaptor.processJustificationForm(
        req as unknown as TypedRequest<JustificationForm, IdParams>,
        res,
      );
    },
  );

  applicationDecisionRouter.get(
    "/:laaReference/decision/certificate-start-date",
    (req: Request, res: Response): void => {
      applicationDecisionAdaptor.renderCertificateStartDateForm(req, res);
    },
  );

  applicationDecisionRouter.post(
    "/:laaReference/decision/certificate-start-date",
    (req: Request, res: Response): void => {
      applicationDecisionAdaptor.processCertificateStartDateForm(
        req as unknown as TypedRequest<CertificateStartDateForm, IdParams>,
        res,
      );
    },
  );

  applicationDecisionRouter.get(
    "/:laaReference/decision/confirmation",
    (req: Request, res: Response): void => {
      applicationDecisionAdaptor.renderConfirmationPage(req, res);
    },
  );

  applicationDecisionRouter.post(
    "/:laaReference/decision/confirmation",
    async (req: Request, res: Response): Promise<void> => {
      await applicationDecisionAdaptor.processConfirmationForm(req, res);
    },
  );

  applicationDecisionRouter.get(
    "/:laaReference/decision/success",
    (req: Request, res: Response): void => {
      applicationDecisionAdaptor.renderDecisionSuccessPage(req, res);
    },
  );

  return applicationDecisionRouter;
}
