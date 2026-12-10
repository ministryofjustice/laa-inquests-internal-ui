import type { NextFunction, Request, Response, Router } from "express";
import type { AuthAdaptor } from "#src/adaptors/presenters/auth/Auth.adaptor.js";
import { logger } from "#src/infrastructure/logging/logger.js";
import { startSessionLifetime } from "#src/infrastructure/express/session/sessionExpiry.js";
import { logSessionCreated } from "#src/infrastructure/express/session/sessionAudit.js";
import { RECOGNISED_ROLES } from "#src/infrastructure/config/accessControl.js";
import {
  SESSION_ABSOLUTE_TIMEOUT_MS,
  SESSION_EXPIRY_BUFFER_MS,
  SESSION_IDLE_TIMEOUT_MS,
} from "#src/infrastructure/locales/constants.js";

const MILLISECONDS_IN_A_SECOND = 1000;

export function createAuthRouter(
  authRouter: Router,
  authAdaptor: AuthAdaptor,
): Router {
  authRouter.get(
    "/login",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        logger.logInfo({
          functionName: "auth_route",
          message: "Login requested",
          request: req,
          extraContext: {
            event: "auth_login_requested",
          },
        });
        await authAdaptor.login(req, res);
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  authRouter.get(
    "/callback",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        logger.logInfo({
          functionName: "auth_route",
          message: "Auth callback received",
          request: req,
          extraContext: {
            event: "auth_callback_received",
            has_code:
              typeof req.query.code === "string" && req.query.code !== "",
          },
        });
        await authAdaptor.callback(req, res);
      } catch (err: unknown) {
        next(err);
      }
    },
  );

  authRouter.get(
    "/logout",
    (req: Request, res: Response, next: NextFunction): void => {
      logger.logInfo({
        functionName: "auth_route",
        message: "Logout requested",
        request: req,
        extraContext: {
          event: "auth_logout_requested",
        },
      });
      authAdaptor.logout(req, res, next);
    },
  );

  // Test-only login endpoint that seeds a session without hitting Entra ID.
  // Never mounted outside the test environment.
  if (process.env.NODE_ENV === "test") {
    authRouter.get("/test-login", (req: Request, res: Response): void => {
      logger.logInfo({
        functionName: "auth_route",
        message: "Test login requested",
        request: req,
        extraContext: {
          event: "auth_test_login_requested",
        },
      });
      req.session.user = {
        userId: "test-caseworker",
        userName: "[MOJUSER] - [INTSILAS] Internal E2E",
        accessToken: "test-access-token",
      };
      // Optional override of roles for testing rbac behaviour in E2E tests.
      const overrideRoles =
        typeof req.query.overrideRoles === "string"
          ? req.query.overrideRoles
          : "";
      req.session.roles =
        overrideRoles.length > 0
          ? overrideRoles.split(",")
          : [...RECOGNISED_ROLES];

      if (
        typeof req.query.journeyStep === "string" &&
        typeof req.query.journeyType === "string"
      ) {
        const stepIndex = Number(req.query.journeyStep);
        const journeyType = Number(req.query.journeyType);
        if (!Number.isNaN(stepIndex) && !Number.isNaN(journeyType)) {
          req.session.lastCompletedStepIndex = stepIndex;
          // eslint-disable-next-line @typescript-eslint/no-unsafe-enum-assignment -- need looser assignment
          req.session.journeyType = journeyType;
        }
      }

      // Optional overrides to exercise session-expiry behaviour in E2E tests.
      const now = Date.now();
      const secondsOr = (value: unknown, fallbackMs: number): number => {
        if (typeof value !== "string" || value === "") {
          return fallbackMs;
        }
        const seconds = Number(value);
        if (Number.isNaN(seconds)) {
          return fallbackMs;
        }
        return seconds * MILLISECONDS_IN_A_SECOND;
      };
      const absoluteTimeoutMs = secondsOr(
        req.query.absoluteSeconds,
        SESSION_ABSOLUTE_TIMEOUT_MS,
      );
      startSessionLifetime(
        req.session,
        new Date(
          now +
            secondsOr(
              req.query.tokenExpirySeconds,
              absoluteTimeoutMs + SESSION_EXPIRY_BUFFER_MS,
            ),
        ),
        now,
        {
          idleTimeoutMs: secondsOr(
            req.query.idleSeconds,
            SESSION_IDLE_TIMEOUT_MS,
          ),
          absoluteTimeoutMs,
        },
      );
      logSessionCreated(req, "auth_route", "test");

      res.redirect("/");
    });
  }

  return authRouter;
}
