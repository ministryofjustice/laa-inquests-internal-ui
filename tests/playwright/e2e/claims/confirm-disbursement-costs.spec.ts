import type { Locator, Page } from "playwright";
import { expect, test } from "../../fixtures/index.js";
import {
  validateBackButton,
  validateCSRFToken,
  validateFormAttributes,
  validateSubmitButton,
} from "../../utils/govuk-validators.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };

const confirmDisbursementCostsLocale =
  en.pages.claimAssessment.confirmDisbursementCosts;
const validationErrors = confirmDisbursementCostsLocale.validationErrors;

const applicationId = "INQ-YYY-005";
const claimReference = "INQC-0010-0010";
const assessClaimPage = `/applications/${applicationId}/claims/${claimReference}`;
const confirmProfitCostsPage = `${assessClaimPage}/confirm-profit-costs`;
const confirmDisbursementCostsPage = `${assessClaimPage}/confirm-disbursement-costs`;
const checkYourAnswersPage = `${assessClaimPage}/check-your-answers`;

async function setTotals(
  form: Locator,
  { net = "", gross = "", zeroVat = "" }: Partial<Record<string, string>> = {},
): Promise<void> {
  await form.getByLabel(confirmDisbursementCostsLocale.netLabel).fill(net);
  await form.getByLabel(confirmDisbursementCostsLocale.grossLabel).fill(gross);
  await form.getByLabel(confirmDisbursementCostsLocale.zeroLabel).fill(zeroVat);
}

async function submitForm(form: Locator, page: Page): Promise<void> {
  await form
    .getByRole("button", { name: confirmDisbursementCostsLocale.continue })
    .click();
  await page.waitForLoadState("domcontentloaded");
}

test.describe("Confirm the total disbursement costs page", () => {
  test("renders the confirm disbursement costs form", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(confirmDisbursementCostsPage);

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: confirmDisbursementCostsLocale.heading,
      }),
    ).toBeVisible();

    await expect(page).not.toHaveTitle(/^Error:/v);
    await expect(
      page.getByText(confirmDisbursementCostsLocale.intro2),
    ).toBeVisible();

    // Verify 0% VAT section appears before 20% VAT section
    const vat0Heading = page.getByRole("heading", {
      level: 3,
      name: confirmDisbursementCostsLocale.vat0Heading,
    });
    const vat20Heading = page.getByRole("heading", {
      level: 3,
      name: confirmDisbursementCostsLocale.vat20Heading,
    });
    await expect(vat0Heading).toBeVisible();
    await expect(vat20Heading).toBeVisible();

    // Verify 0% VAT input appears before 20% VAT inputs by checking their positions
    const zeroVatInput = page.locator("#zero-vat-total");
    const netInput = page.locator("#net-total");
    const zeroVatLocator = await zeroVatInput.boundingBox();
    const netLocator = await netInput.boundingBox();
    if (zeroVatLocator && netLocator) {
      expect(zeroVatLocator.y).toBeLessThan(netLocator.y);
    }

    const form = page.getByTestId("confirm-disbursement-costs");
    await validateFormAttributes(form, confirmDisbursementCostsPage);
    await validateCSRFToken(form);

    await expect(
      form.getByLabel(confirmDisbursementCostsLocale.netLabel),
    ).toBeVisible();
    await expect(
      form.getByLabel(confirmDisbursementCostsLocale.grossLabel),
    ).toBeVisible();
    await expect(
      form.getByLabel(confirmDisbursementCostsLocale.zeroLabel),
    ).toBeVisible();

    for (const label of [
      confirmDisbursementCostsLocale.netLabel,
      confirmDisbursementCostsLocale.grossLabel,
      confirmDisbursementCostsLocale.zeroLabel,
    ]) {
      await expect(form.getByLabel(label)).toHaveAttribute(
        "autocomplete",
        "off",
      );
    }

    await expect(form.getByRole("textbox")).toHaveCount(3);
    for (const input of await form.getByRole("textbox").all()) {
      await expect(input).toHaveAccessibleName(/, in pounds$/);
    }

    await validateSubmitButton(form, confirmDisbursementCostsLocale.continue);
    await validateBackButton(page, confirmProfitCostsPage);

    await checkAccessibility();
  });

  test("shows an inline error on every field and an error page title when all totals are empty", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form);
    await submitForm(form, page);

    await expect(page).toHaveURL(confirmDisbursementCostsPage);
    await expect(page).toHaveTitle(
      /^Error: Confirm the total disbursement costs/v,
    );
    const summaryLink = page
      .locator(".govuk-error-summary")
      .getByRole("link", { name: validationErrors.totalRequired });
    await expect(summaryLink).toHaveCount(1);
    await expect(summaryLink).toHaveAttribute("href", "#zero-vat-total");

    for (const fieldId of ["zero-vat-total", "net-total", "gross-total"]) {
      await expect(page.locator(`#${fieldId}-error`)).toContainText(
        validationErrors.totalRequired,
      );
      await expect(page.locator(`#${fieldId}`)).toHaveClass(
        /govuk-input--error/v,
      );
    }

    await checkAccessibility();
  });

  test("rejects a zero VAT total longer than 35 characters", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");
    const amount = "0".repeat(36);
    const message =
      "Total for disbursement costs charged at 0% VAT must be 35 characters or fewer";

    await setTotals(form, { zeroVat: amount });
    await submitForm(form, page);

    await expect(page).toHaveURL(confirmDisbursementCostsPage);
    await expect(page.locator("#zero-vat-total-error")).toContainText(message);
    await expect(
      page.locator(".govuk-error-summary").getByRole("link", { name: message }),
    ).toHaveAttribute("href", "#zero-vat-total");
    await expect(
      form.getByLabel(confirmDisbursementCostsLocale.zeroLabel),
    ).toHaveValue(amount);
    await checkAccessibility();
  });

  test("rejects a net total longer than 35 characters", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");
    const amount = "0".repeat(36);
    const message =
      "Net total for disbursement costs excluding VAT must be 35 characters or fewer";

    await setTotals(form, { net: amount, gross: "1" });
    await submitForm(form, page);

    await expect(page).toHaveURL(confirmDisbursementCostsPage);
    await expect(page.locator("#net-total-error")).toContainText(message);
    await expect(
      page.locator(".govuk-error-summary").getByRole("link", { name: message }),
    ).toHaveAttribute("href", "#net-total");
    await expect(
      form.getByLabel(confirmDisbursementCostsLocale.netLabel),
    ).toHaveValue(amount);
    await checkAccessibility();
  });

  test("rejects a gross total longer than 35 characters", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");
    const amount = "0".repeat(35) + "1";
    const message =
      "Gross total for disbursement costs including VAT must be 35 characters or fewer";

    await setTotals(form, { net: "0", gross: amount });
    await submitForm(form, page);

    await expect(page).toHaveURL(confirmDisbursementCostsPage);
    await expect(page.locator("#gross-total-error")).toContainText(message);
    await expect(
      page.locator(".govuk-error-summary").getByRole("link", { name: message }),
    ).toHaveAttribute("href", "#gross-total");
    await expect(
      form.getByLabel(confirmDisbursementCostsLocale.grossLabel),
    ).toHaveValue(amount);
    await checkAccessibility();
  });

  test("shows the net missing error when only the gross total is filled in", async ({
    page,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { gross: "360" });
    await submitForm(form, page);

    await expect(
      form.locator(".govuk-error-message", {
        hasText: validationErrors.netMissing,
      }),
    ).toBeVisible();
  });

  test("shows the gross missing error when only the net total is filled in", async ({
    page,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { net: "300" });
    await submitForm(form, page);

    await expect(
      form.locator(".govuk-error-message", {
        hasText: validationErrors.grossMissing,
      }),
    ).toBeVisible();
  });

  test("shows a format error for a non-numeric value", async ({ page }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { net: "abc", gross: "360" });
    await submitForm(form, page);

    await expect(
      form.locator(".govuk-error-message", {
        hasText: validationErrors.netFormat,
      }),
    ).toBeVisible();
  });

  test("shows the gross-not-greater-than-net error when gross is not more than net", async ({
    page,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { net: "400", gross: "360" });
    await submitForm(form, page);

    await expect(
      form.locator(".govuk-error-message", {
        hasText: validationErrors.grossLessThanNet,
      }),
    ).toBeVisible();
  });

  test("shows the gross-not-greater-than-net error when gross is 0 and net is positive", async ({
    page,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { net: "10", gross: "0" });
    await submitForm(form, page);

    await expect(page).toHaveURL(confirmDisbursementCostsPage);
    await expect(
      form.locator(".govuk-error-message", {
        hasText: validationErrors.grossLessThanNet,
      }),
    ).toBeVisible();
  });

  for (const { scenario, gross } of [
    { scenario: "less than", gross: "20" },
    { scenario: "equal to", gross: "40" },
  ]) {
    test(`shows a gross error and retains all values when gross is ${scenario} the net and 0% VAT totals combined`, async ({
      page,
    }) => {
      await page.goto(confirmDisbursementCostsPage);
      const form = page.getByTestId("confirm-disbursement-costs");
      const errorMessage = validationErrors.grossLessThanNetAndZeroVat;

      await setTotals(form, { net: "10", gross, zeroVat: "30" });
      await submitForm(form, page);

      await expect(page).toHaveURL(confirmDisbursementCostsPage);
      await expect(
        page
          .locator(".govuk-error-summary")
          .getByRole("link", { name: errorMessage }),
      ).toHaveAttribute("href", "#gross-total");
      await expect(
        form.locator(".govuk-error-message", { hasText: errorMessage }),
      ).toBeVisible();
      await expect(
        form.getByLabel(confirmDisbursementCostsLocale.netLabel),
      ).toHaveValue("10");
      await expect(
        form.getByLabel(confirmDisbursementCostsLocale.grossLabel),
      ).toHaveValue(gross);
      await expect(
        form.getByLabel(confirmDisbursementCostsLocale.zeroLabel),
      ).toHaveValue("30");
    });
  }

  test("redirects to the check your answers page when net and gross totals are valid", async ({
    page,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { net: "300", gross: "360" });
    await submitForm(form, page);

    await expect(page).toHaveURL(checkYourAnswersPage);
  });

  test("redirects to the check your answers page when only the 0% VAT total is valid", async ({
    page,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { zeroVat: "100.50" });
    await submitForm(form, page);

    await expect(page).toHaveURL(checkYourAnswersPage);
  });

  test("allows a nil bill where the net and gross totals are both 0", async ({
    page,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { net: "0", gross: "0" });
    await submitForm(form, page);

    await expect(page).toHaveURL(checkYourAnswersPage);
  });

  test("continues to the check your answers page when net, gross and 0% VAT totals are all filled in", async ({
    page,
  }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { net: "300", gross: "460", zeroVat: "100" });
    await submitForm(form, page);

    await expect(page).toHaveURL(checkYourAnswersPage);
  });

  test("retains entered values when validation fails", async ({ page }) => {
    await page.goto(confirmDisbursementCostsPage);
    const form = page.getByTestId("confirm-disbursement-costs");

    await setTotals(form, { net: "400", gross: "360" });
    await submitForm(form, page);

    await expect(page).toHaveURL(confirmDisbursementCostsPage);
    await expect(
      form.getByLabel(confirmDisbursementCostsLocale.netLabel),
    ).toHaveValue("400");
    await expect(
      form.getByLabel(confirmDisbursementCostsLocale.grossLabel),
    ).toHaveValue("360");
  });
});
