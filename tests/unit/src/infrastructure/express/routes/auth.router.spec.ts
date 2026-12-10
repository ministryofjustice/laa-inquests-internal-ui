import { strict as assert } from "assert";
import sinon from "sinon";
import express from "express";
import { stubInterface } from "ts-sinon";
import type { Request, Response } from "express";
import { createAuthRouter } from "#src/infrastructure/express/routes/auth.router.js";
import type { AuthAdaptor } from "#src/adaptors/presenters/auth/Auth.adaptor.js";
import { RECOGNISED_ROLES } from "#src/infrastructure/config/accessControl.js";
import { logger } from "#src/infrastructure/logging/logger.js";
import { hashSessionId } from "#src/infrastructure/express/session/sessionHash.js";

const TEST_SESSION_ID = "test-login-session-id";

const buildTestLoginRequest = (): Request => {
  const req = stubInterface<Request>();
  (req as unknown as { sessionID: string }).sessionID = TEST_SESSION_ID;
  return req;
};

interface RouteLayer {
  route?: {
    path: string;
    stack: { handle: (req: Request, res: Response) => void }[];
  };
}

function findRoute(
  router: express.Router,
  path: string,
): RouteLayer["route"] | undefined {
  const stack = (router as unknown as { stack: RouteLayer[] }).stack;
  return stack.find((layer) => layer.route?.path === path)?.route;
}

describe("createAuthRouter", () => {
  let authAdaptor: AuthAdaptor;
  let originalNodeEnv: string | undefined;

  beforeEach(() => {
    authAdaptor = stubInterface<AuthAdaptor>();
    originalNodeEnv = process.env.NODE_ENV;
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    sinon.restore();
  });

  describe("when NODE_ENV is test", () => {
    it("registers the /test-login route", () => {
      process.env.NODE_ENV = "test";

      const router = createAuthRouter(express.Router(), authAdaptor);

      assert.notEqual(findRoute(router, "/test-login"), undefined);
    });

    it("seeds the session user and redirects to home", () => {
      process.env.NODE_ENV = "test";
      const router = createAuthRouter(express.Router(), authAdaptor);
      const route = findRoute(router, "/test-login");
      const req = buildTestLoginRequest();
      const res = stubInterface<Response>();
      req.session = { cookie: {} } as never;

      route?.stack[0].handle(req, res);

      assert.deepEqual(req.session.user, {
        userId: "test-caseworker",
        userName: "[MOJUSER] - [INTSILAS] Internal E2E",
        accessToken: "test-access-token",
      });
      assert.deepEqual(req.session.roles, [...RECOGNISED_ROLES]);
      assert.equal(res.redirect.callCount, 1);
      assert.equal(res.redirect.firstCall.args[0], "/");
    });

    it("applies a short session expiry when tokenExpirySeconds is provided", () => {
      process.env.NODE_ENV = "test";
      const router = createAuthRouter(express.Router(), authAdaptor);
      const route = findRoute(router, "/test-login");
      const req = buildTestLoginRequest();
      const res = stubInterface<Response>();
      req.session = { cookie: {} } as never;
      req.query = { tokenExpirySeconds: "120" } as never;

      route?.stack[0].handle(req, res);

      const BUFFER_MS = 60_000;
      const TOLERANCE_MS = 2_000;
      const expectedMaxAge = 120_000 - BUFFER_MS;
      const maxAge = (req.session.cookie as { maxAge?: number }).maxAge ?? 0;
      assert.ok(
        Math.abs(maxAge - expectedMaxAge) <= TOLERANCE_MS,
        `expected maxAge ~${expectedMaxAge}, got ${maxAge}`,
      );
      assert.equal(res.redirect.firstCall.args[0], "/");
    });

    it("applies idle and absolute timeout overrides when provided", () => {
      process.env.NODE_ENV = "test";
      const router = createAuthRouter(express.Router(), authAdaptor);
      const route = findRoute(router, "/test-login");
      const req = buildTestLoginRequest();
      const res = stubInterface<Response>();
      req.session = { cookie: {} } as never;
      req.query = { idleSeconds: "5", absoluteSeconds: "30" } as never;

      route?.stack[0].handle(req, res);

      const lifetime = req.session.lifetime;
      assert.equal(lifetime?.idleTimeoutMs, 5_000);
      assert.equal(
        (lifetime?.absoluteExpiresAt ?? 0) - (lifetime?.lastActivityAt ?? 0),
        30_000,
      );
      assert.equal(req.session.cookie.maxAge, 5_000);
    });

    it("logs session creation with the test login method", () => {
      process.env.NODE_ENV = "test";
      const logAuditStub = sinon.stub(logger, "logAudit");
      const router = createAuthRouter(express.Router(), authAdaptor);
      const route = findRoute(router, "/test-login");
      const req = buildTestLoginRequest();
      const res = stubInterface<Response>();
      req.session = { cookie: {} } as never;

      route?.stack[0].handle(req, res);

      assert.equal(logAuditStub.callCount, 1);
      const { extraContext } = logAuditStub.firstCall.args[0] as {
        extraContext: Record<string, unknown>;
      };
      assert.equal(extraContext.event, "session_created");
      assert.equal(extraContext.session_hash, hashSessionId(TEST_SESSION_ID));
      assert.equal(extraContext.login_method, "test");
      assert.equal("role_count" in extraContext, false);
    });
  });

  describe("when NODE_ENV is not test", () => {
    it("does not register the /test-login route", () => {
      process.env.NODE_ENV = "production";

      const router = createAuthRouter(express.Router(), authAdaptor);

      assert.equal(findRoute(router, "/test-login"), undefined);
    });
  });
});
