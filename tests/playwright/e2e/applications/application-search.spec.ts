import { validateGovPage } from "#tests/playwright/utils/govuk-validators.js";
import { copy, copyGroup } from "#tests/playwright/utils/copy.js";
import { test, expect } from "../../fixtures/index.js";

const searchCopy = copyGroup("pages.applicationSearch");
const errorCopy = copyGroup("pages.applicationSearch.error");

test.describe("Application Search", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/applications/search");
  });

  test("should have the correct title and back link", async ({
    page,
    checkAccessibility,
  }) => {
    await expect(page).toHaveTitle(
      `${searchCopy.pageTitle} – Manage inquest legal aid – GOV.UK`,
    );

    await validateGovPage(page, {
      headerText: searchCopy.pageHeading,
      backUrl: "/",
    });

    await checkAccessibility();
  });

  test("renders application input with label", async ({ page }) => {
    const form = page.getByTestId("application-search-form");

    await expect(
      form.getByLabel(searchCopy.legalAidReferenceLabel),
    ).toHaveAttribute("name", "laa-reference");

    await expect(form).toBeVisible();
    await expect(
      form.getByLabel(searchCopy.legalAidReferenceLabel),
    ).toBeVisible();
    await expect(
      page.getByText(searchCopy.legalAidReferenceHint),
    ).toBeVisible();
  });

  test("renders continue button to the right of the input", async ({
    page,
  }) => {
    const form = page.getByTestId("application-search-form");
    const continueButton = form.getByRole("button", {
      name: copy("common.continue"),
    });

    await expect(continueButton).toBeVisible();
    await expect(continueButton).toHaveAttribute("type", "submit");
  });

  test("moves to correct application page when reference is searched", async ({
    page,
  }) => {
    const form = page.getByTestId("application-search-form");
    const input = form.getByLabel(searchCopy.legalAidReferenceLabel);

    await input.fill("INQ-REA-ELW");
    const continueButton = form.getByRole("button", {
      name: copy("common.continue"),
    });

    await continueButton.click();

    await expect(page).toHaveURL("/applications/INQ-REA-ELW/overview", {
      timeout: 5000,
    });
  });

  test("displays error message for invalid reference", async ({ page }) => {
    const form = page.getByTestId("application-search-form");
    const input = form.getByLabel(searchCopy.legalAidReferenceLabel);

    await input.fill("INQ-REA-ELzd");

    const continueButton = form.getByRole("button", {
      name: copy("common.continue"),
    });

    await continueButton.click();

    const errorSummary = page.locator(".govuk-error-summary");
    await expect(errorSummary).toBeVisible();
    await expect(errorSummary.getByRole("link").first()).toHaveAttribute(
      "href",
      "#laa-reference",
    );
    await expect(errorSummary).toContainText(errorCopy.format);
    await expect(form.locator(".govuk-error-message")).toContainText(
      errorCopy.format,
    );
  });

  test("displays error message for missing reference", async ({ page }) => {
    const form = page.getByTestId("application-search-form");
    const input = form.getByLabel(searchCopy.legalAidReferenceLabel);

    await input.fill("");

    const continueButton = form.getByRole("button", {
      name: copy("common.continue"),
    });

    await continueButton.click();

    const errorSummary = page.locator(".govuk-error-summary");
    await expect(errorSummary).toBeVisible();
    await expect(errorSummary.getByRole("link").first()).toHaveAttribute(
      "href",
      "#laa-reference",
    );
    await expect(errorSummary).toContainText(errorCopy.required);
    await expect(form.locator(".govuk-error-message")).toContainText(
      errorCopy.required,
    );
  });

  test("has no accessibility violations when showing a validation error", async ({
    page,
    checkAccessibility,
  }) => {
    const form = page.getByTestId("application-search-form");
    await form.getByRole("button", { name: copy("common.continue") }).click();

    await expect(page.locator(".govuk-error-summary")).toBeVisible();
    await checkAccessibility();
  });
});
