import { test, expect } from "../../fixtures/index.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import {
  FAILED_APPLICATION_REFERENCE,
  FAILED_CORONERS_LETTER_ID,
  FAILED_CORONERS_LETTER_REFERENCE,
  FAILED_HISTORY_REFERENCE,
  FORBIDDEN_CORONERS_LETTER_ID,
  FORBIDDEN_CORONERS_LETTER_REFERENCE,
  FORBIDDEN_HISTORY_REFERENCE,
  INVALID_APPLICATION_REFERENCE,
  MISSING_CORONERS_LETTER_ID,
  MISSING_CORONERS_LETTER_REFERENCE,
  UNAUTHORISED_CORONERS_LETTER_ID,
  UNAUTHORISED_CORONERS_LETTER_REFERENCE,
  UNAUTHORISED_HISTORY_REFERENCE,
  MISSING_APPLICATION_REFERENCE,
} from "#tests/playwright/factories/handlers/applicationOverviewErrors.js";
import {
  HTTP_FOUND,
  HTTP_FORBIDDEN,
  HTTP_NOT_FOUND,
  HTTP_INTERNAL_SERVER_ERROR,
} from "#tests/playwright/constants/httpStatus.js";

const overviewPath = (laaReference: string): string =>
  `/applications/${laaReference}/overview`;

const coronersLetterPath = (
  laaReference: string,
  coronersLetterId: string,
): string =>
  `/applications/${laaReference}/coroners-letter/${coronersLetterId}`;

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Application overview errors", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/test-login");
    await page.waitForURL("/");
  });

  test("shows the generic error page when application retrieval fails", async ({
    page,
  }) => {
    const response = await page.goto(
      overviewPath(FAILED_APPLICATION_REFERENCE),
    );

    expect(response?.status()).toBe(HTTP_INTERNAL_SERVER_ERROR);
    await expect(page.getByRole("heading", { name: "500" })).toBeVisible();
    await expect(
      page.getByText(en.pages.error.internalServerError),
    ).toBeVisible();
  });

  test("does not expose validation details for malformed application data", async ({
    page,
  }) => {
    const response = await page.goto(
      overviewPath(INVALID_APPLICATION_REFERENCE),
    );

    expect(response?.status()).toBe(HTTP_INTERNAL_SERVER_ERROR);
    await expect(page.getByRole("heading", { name: "500" })).toBeVisible();
    await expect(page.getByText(/invalid_type|ZodError/)).toHaveCount(0);
  });

  test("redirects to login when history retrieval returns 401", async ({
    page,
  }) => {
    const response = await page.request.get(
      overviewPath(UNAUTHORISED_HISTORY_REFERENCE),
      { maxRedirects: 0 },
    );

    expect(response.status()).toBe(HTTP_FOUND);
    expect(response.headers().location).toBe("/auth/login?sessionExpired=true");
  });

  test("shows the forbidden page when history retrieval returns 403", async ({
    page,
  }) => {
    const response = await page.goto(overviewPath(FORBIDDEN_HISTORY_REFERENCE));
    const returnToHonePageButton = page.getByRole("button", {
      name: "Return to home page",
    });

    expect(response?.status()).toBe(HTTP_FORBIDDEN);
    await expect(returnToHonePageButton).toHaveAttribute("href", "/");
    await expect(
      page.getByRole("heading", { name: "You cannot access this page" }),
    ).toBeVisible();
  });

  test("shows the generic error page when history retrieval fails", async ({
    page,
  }) => {
    const response = await page.goto(overviewPath(FAILED_HISTORY_REFERENCE));

    expect(response?.status()).toBe(HTTP_INTERNAL_SERVER_ERROR);
    await expect(page.getByRole("heading", { name: "500" })).toBeVisible();
  });

  test("redirects to login when coroner letter retrieval returns 401", async ({
    page,
  }) => {
    const response = await page.request.get(
      coronersLetterPath(
        UNAUTHORISED_CORONERS_LETTER_REFERENCE,
        UNAUTHORISED_CORONERS_LETTER_ID,
      ),
      { maxRedirects: 0 },
    );

    expect(response.status()).toBe(HTTP_FOUND);
    expect(response.headers().location).toBe("/auth/login?sessionExpired=true");
  });

  test("shows the forbidden page when coroner letter retrieval returns 403", async ({
    page,
  }) => {
    const response = await page.goto(
      coronersLetterPath(
        FORBIDDEN_CORONERS_LETTER_REFERENCE,
        FORBIDDEN_CORONERS_LETTER_ID,
      ),
    );
    const returnToHonePageButton = page.getByRole("button", {
      name: "Return to home page",
    });

    expect(response?.status()).toBe(HTTP_FORBIDDEN);
    await expect(returnToHonePageButton).toHaveAttribute("href", "/");
    await expect(
      page.getByRole("heading", { name: "You cannot access this page" }),
    ).toBeVisible();
  });

  test("shows an accessible not-found page when the coroner letter does not exist", async ({
    page,
    checkAccessibility,
  }) => {
    const response = await page.goto(
      coronersLetterPath(
        MISSING_CORONERS_LETTER_REFERENCE,
        MISSING_CORONERS_LETTER_ID,
      ),
    );

    expect(response?.status()).toBe(HTTP_NOT_FOUND);
    await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
    await expect(
      page.getByText(
        "The coroner's letter for this application could not be found.",
      ),
    ).toBeVisible();
    await checkAccessibility();
  });

  test("shows the generic error page when coroner letter retrieval fails", async ({
    page,
  }) => {
    const response = await page.goto(
      coronersLetterPath(
        FAILED_CORONERS_LETTER_REFERENCE,
        FAILED_CORONERS_LETTER_ID,
      ),
    );

    expect(response?.status()).toBe(HTTP_INTERNAL_SERVER_ERROR);
    await expect(page.getByRole("heading", { name: "500" })).toBeVisible();
    await expect(
      page.getByText(en.pages.error.internalServerError),
    ).toBeVisible();
  });

  test("shows application not found error page when application not found", async ({
    page,
  }) => {
    const response = await page.goto(
      overviewPath(MISSING_APPLICATION_REFERENCE),
    );

    expect(response?.status()).toBe(HTTP_NOT_FOUND);
    await expect(
      page.getByRole("heading", { name: "Application not found" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "We could not find an application with the reference number you entered.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText("Check the reference number and try again."),
    ).toBeVisible();
    await expect(
      page.getByText(
        "If you believe the application exists, contact your team administrator for assistance.",
      ),
    ).toBeVisible();

    const searchAgainButton = page.getByRole("button", {
      name: "Search again",
    });
    await expect(searchAgainButton).toHaveAttribute(
      "href",
      "/applications/search",
    );
  });
});
