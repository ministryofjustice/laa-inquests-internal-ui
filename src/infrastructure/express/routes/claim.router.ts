import type { NextFunction, Request, Response, Router } from "express";

import type { SearchClaimAdaptor } from "#src/adaptors/presenters/applications/SearchClaim/SearchClaim.adaptor.js";

function createClaimRouter(
  claimRouter: Router,
  searchClaimAdaptor: SearchClaimAdaptor,
): Router {
  claimRouter.get(
    "/search",
    (req: Request, res: Response, next: NextFunction): void => {
      try {
        searchClaimAdaptor.renderSearchClaimPage(req, res);
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  claimRouter.post(
    "/search",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        await searchClaimAdaptor.processSearchClaimPage(req, res);
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  return claimRouter;
}

export default createClaimRouter;
