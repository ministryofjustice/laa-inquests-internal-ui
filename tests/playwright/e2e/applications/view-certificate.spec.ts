import { validateGovPage } from "#tests/playwright/utils/govuk-validators.js";
import { test, expect } from "../../fixtures/index.js";
import { codeLabel, copy, copyGroup } from "../../utils/copy.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import {
  FAILED_CERTIFICATE_REFERENCE,
  FORBIDDEN_CERTIFICATE_REFERENCE,
  INVALID_CERTIFICATE_REFERENCE,
  MISSING_CERTIFICATE_REFERENCE,
  UNAUTHORISED_CERTIFICATE_REFERENCE,
} from "#tests/playwright/factories/handlers/certificateErrors.js";
import {
  HTTP_FOUND,
  HTTP_FORBIDDEN,
  HTTP_NOT_FOUND,
  HTTP_INTERNAL_SERVER_ERROR,
} from "#tests/playwright/constants/httpStatus.js";

const laaReference = "INQ-YYY-001";
const certificateLocale = en.pages.applicationCertificate;
const certificateHeader = copyGroup("pages.applicationCertificate.header");
const certificateHeadings = copyGroup("pages.applicationCertificate.headings");
const certificateLabels = copyGroup("pages.applicationCertificate.labels");
const certificateNotices = copyGroup("pages.applicationCertificate.notices");

const applicationOverviewUrl = `/applications/${laaReference}/overview`;
const applicationCertificateUrl = `/applications/${laaReference}/certificate`;

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("View certificate page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/test-login");
    await page.waitForURL("/");
  });

  test("back button links back to applications list", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(applicationCertificateUrl);
    await validateGovPage(page, {
      headerText: certificateLocale.title,
      backUrl: applicationOverviewUrl,
    });

    await checkAccessibility();
  });

  test("should have the correct header", async ({ page }) => {
    await page.goto(applicationCertificateUrl);

    await expect(
      page.locator("strong", { hasText: certificateHeader.client }),
    ).toBeVisible();
    await expect(
      page.locator("strong", { hasText: certificateHeader.laaReference }),
    ).toBeVisible();
    await expect(
      page.locator("strong", { hasText: certificateHeader.dateCreated }),
    ).toBeVisible();
  });

  test("should have certificate details table", async ({ page }) => {
    await page.goto(applicationCertificateUrl);

    const overviewHeader = page.getByRole("heading", {
      name: certificateHeadings.overview,
      level: 2,
    });
    await expect(overviewHeader).toBeVisible();

    const certificateDetailsTitle = page.getByText(
      certificateHeadings.certificateDetails,
    );
    await expect(certificateDetailsTitle).toBeVisible();

    const certificateOverviewTable = page.locator(".govuk-summary-list", {
      hasText: certificateLabels.clientName,
    });

    await expect(
      certificateOverviewTable.getByText(certificateLabels.clientName),
    ).toBeVisible();
    await expect(
      certificateOverviewTable.getByText(certificateLabels.clientAddress),
    ).toBeVisible();
    await expect(
      certificateOverviewTable.getByText(certificateLabels.firmName),
    ).toBeVisible();
    await expect(
      certificateOverviewTable.getByText(certificateLabels.officeAddress, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      certificateOverviewTable.getByText(certificateLabels.opponentDetails),
    ).toBeVisible();
    await expect(
      certificateOverviewTable.getByText(certificateLabels.guardianName),
    ).toBeVisible();
    await expect(
      certificateOverviewTable.getByText(certificateLabels.guardianAddress),
    ).toBeVisible();
  });

  test("should have certificate summary table", async ({ page }) => {
    await page.goto(applicationCertificateUrl);

    const summaryHeader = page.getByRole("heading", {
      name: certificateHeadings.certificateSummary,
      level: 2,
    });
    await expect(summaryHeader).toBeVisible();

    const certificateSummaryTitle = page.getByText(
      certificateHeadings.certificateSummary,
      {
        exact: true,
      },
    );
    await expect(certificateSummaryTitle).toBeVisible();

    const certificateSummaryTable = page.locator(".govuk-summary-list", {
      hasText: certificateLabels.certificateType,
    });

    await expect(
      certificateSummaryTable.getByText(certificateLabels.certificateType),
    ).toBeVisible();
    await expect(
      certificateSummaryTable.getByText(certificateLabels.status, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      certificateSummaryTable.getByText(certificateLabels.effectiveDate, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      certificateSummaryTable.getByText(certificateLabels.endDate),
    ).toBeVisible();
    await expect(
      certificateSummaryTable.getByText(certificateLabels.reinstatementDate),
    ).toBeVisible();
    await expect(
      certificateSummaryTable.getByText(certificateLabels.costLimitation, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      certificateSummaryTable.getByText(
        certificateLabels.costLimitationEffectiveDate,
      ),
    ).toBeVisible();
    await expect(
      certificateSummaryTable.getByText(
        certificateLabels.certificateLimitation,
      ),
    ).toBeVisible();
    await expect(
      certificateSummaryTable
        .locator(".govuk-summary-list__row")
        .filter({ hasText: certificateLabels.reinstatementDate }),
    ).toContainText(certificateLabels.notApplicable);
    await expect(
      certificateSummaryTable
        .locator(".govuk-summary-list__row")
        .filter({ hasText: certificateLabels.status }),
    ).toContainText(codeLabel("applicationStatus", "LIVE"));
  });

  test("should display correct insert text", async ({ page }) => {
    await page.goto(applicationCertificateUrl);

    const certificateInfoInsertText = page.getByText(
      certificateNotices.certifies,
    );
    await expect(certificateInfoInsertText).toBeVisible();

    const certificateLimitationsInsertText = page.getByText(
      certificateNotices.limitations,
    );
    await expect(certificateLimitationsInsertText).toBeVisible();

    const scopeInsertText = page.getByText(certificateNotices.payment);
    await expect(scopeInsertText).toBeVisible();
    await expect(
      page.locator(".govuk-warning-text .govuk-visually-hidden"),
    ).toHaveText(copy("common.warning"));
  });

  test("should have scope table", async ({ page }) => {
    await page.goto(applicationCertificateUrl);

    const scopeHeader = page.getByRole("heading", {
      name: certificateHeadings.scope,
      level: 2,
    });
    await expect(scopeHeader).toBeVisible();

    const scopeTableHeading = page.locator(
      ".certificate-proceeding .govuk-summary-card__title",
    );
    await expect(scopeTableHeading).toBeVisible();

    const scopeTable = page.locator(".govuk-summary-list", {
      hasText: certificateLabels.description,
    });

    await expect(
      scopeTable.getByText(certificateLabels.description, { exact: true }),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.categoryOfLaw),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.currentProceedingStatus),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.dateWorkCanCommence),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.proceedingEndDate),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.clientInvolvementType),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.levelOfService, { exact: true }),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(
        certificateLabels.dateCurrentLevelOfServiceEffective,
      ),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.limitation),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.effectiveDate),
    ).toBeVisible();
    await expect(
      scopeTable.getByText(certificateLabels.endDate, { exact: true }),
    ).toBeVisible();
  });

  test("shows a not found page when the certificate does not exist", async ({
    page,
    checkAccessibility,
  }) => {
    const response = await page.goto(
      `/applications/${MISSING_CERTIFICATE_REFERENCE}/certificate`,
    );

    expect(response?.status()).toBe(HTTP_NOT_FOUND);
    await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
    await expect(
      page.getByText(
        "The certificate for this application could not be found.",
      ),
    ).toBeVisible();

    await checkAccessibility();
  });

  test("redirects to login when the certificate API returns 401", async ({
    page,
  }) => {
    const response = await page.request.get(
      `/applications/${UNAUTHORISED_CERTIFICATE_REFERENCE}/certificate`,
      { maxRedirects: 0 },
    );

    expect(response.status()).toBe(HTTP_FOUND);
    expect(response.headers().location).toBe("/auth/login?sessionExpired=true");
  });

  test("shows the forbidden page when the certificate API returns 403", async ({
    page,
  }) => {
    const response = await page.goto(
      `/applications/${FORBIDDEN_CERTIFICATE_REFERENCE}/certificate`,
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

  test("shows the generic error page when the certificate API returns 500", async ({
    page,
    checkAccessibility,
  }) => {
    const response = await page.goto(
      `/applications/${FAILED_CERTIFICATE_REFERENCE}/certificate`,
    );

    expect(response?.status()).toBe(HTTP_INTERNAL_SERVER_ERROR);
    await expect(page.getByRole("heading", { name: "500" })).toBeVisible();
    await expect(
      page.getByText(en.pages.error.internalServerError),
    ).toBeVisible();

    await checkAccessibility();
  });

  test("shows the generic error page without validation details for an invalid certificate response", async ({
    page,
  }) => {
    const response = await page.goto(
      `/applications/${INVALID_CERTIFICATE_REFERENCE}/certificate`,
    );

    expect(response?.status()).toBe(HTTP_INTERNAL_SERVER_ERROR);
    await expect(page.getByRole("heading", { name: "500" })).toBeVisible();
    await expect(
      page.getByText(en.pages.error.internalServerError),
    ).toBeVisible();
    await expect(page.getByText(/invalid_type|ZodError/)).toHaveCount(0);
  });
});
