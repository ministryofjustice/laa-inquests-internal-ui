import { BrowserContext, Page } from "playwright";
import { test, expect } from "../../fixtures/index.js";
import { TEST_CONFIG } from "../../playwright.config.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import {
  continueToNextPage,
  validateGovForm,
  validateGovPage,
  validateSubmitButton,
} from "../../utils/govuk-validators.js";
import { copy } from "../../utils/copy.js";
import { startFreshTestSession } from "../../utils/testSession.js";

const meritsLocale = en.pages.decision.merits;
const certificateStartDateLocale = en.pages.decision.certificateStartDate;
const confirmationLocale = en.pages.decision.confirmation;
const successLocale = en.pages.decision.success;
const overviewLocale = en.pages.applicationOverview;

const laaReference = "INQ-YYY-002";
const makeADecisionPage = `/applications/${laaReference}/decision`;
const makeADecisionFromCheckAnswersPage = `${makeADecisionPage}?from=check-your-answers`;
const overviewPage = `/applications/${laaReference}/overview`;
const successPage = `/applications/${laaReference}/decision/success`;
const certificateStartDatePage = `/applications/${laaReference}/decision/certificate-start-date`;
const certificateStartDateFromCheckAnswersPage = `${certificateStartDatePage}?from=check-your-answers`;
const checkYourAnswersPage = `/applications/${laaReference}/decision/confirmation`;
const certificateUrl = `/applications/${laaReference}/certificate`;

const startDate = { day: "1", month: "1", year: "2020" };
const formattedStartDate = "01 January 2020";

async function fillStartDate(
  page: Page,
  { day, month, year }: { day: string; month: string; year: string },
): Promise<void> {
  const form = page.getByTestId("certificate-start-date");
  await form.getByLabel("Day", { exact: true }).fill(day);
  await form.getByLabel("Month", { exact: true }).fill(month);
  await form.getByLabel("Year", { exact: true }).fill(year);
}

test.describe.serial("Grant application journey", () => {
  let sharedContext: BrowserContext;
  let sharedPage: Page;

  test.beforeAll(async ({ browser }) => {
    sharedContext = await browser.newContext({
      baseURL: TEST_CONFIG.BASE_URL,
    });
    sharedPage = await sharedContext.newPage();
    await startFreshTestSession(sharedPage);
  });

  test.afterEach(async ({ checkPageAccessibility }) => {
    await checkPageAccessibility(sharedPage);
  });

  test.afterAll(async () => {
    await sharedContext.close();
  });

  test("caseworker selects Grant and continues to certificate start date page", async () => {
    await sharedPage.goto(overviewPage);
    await expect(
      sharedPage.locator("#application-details .govuk-tag"),
    ).toHaveText("Submitted");
    await expect(sharedPage.locator("h1 + .govuk-tag")).toHaveCount(0);
    await sharedPage.goto(makeADecisionPage);

    const form = sharedPage.getByTestId("make-a-decision");
    await form
      .getByRole("radio", { name: meritsLocale.radio.grantLabel })
      .check();
    await continueToNextPage(form, sharedPage);

    await expect(sharedPage).toHaveURL(certificateStartDatePage);
  });

  test("caseworker views the Certificate start date page with radio options", async () => {
    await validateGovPage(sharedPage, {
      headerText: certificateStartDateLocale.header,
      backUrl: makeADecisionPage,
    });

    const form = sharedPage.getByTestId("certificate-start-date");
    await validateGovForm(form, { action: certificateStartDatePage });

    const radioGroup = form.getByRole("group", {
      name: certificateStartDateLocale.radio.hint,
      exact: true,
    });
    await expect(radioGroup).toHaveJSProperty("tagName", "FIELDSET");
    await expect(radioGroup.locator(":scope > legend")).toHaveText(
      certificateStartDateLocale.radio.hint,
    );
    await expect(
      radioGroup.getByRole("radio", { name: "Today" }),
    ).toBeVisible();
    await expect(
      radioGroup.getByRole("radio", { name: "Another date" }),
    ).toBeVisible();
  });

  test("caseworker sees no pre-selected option and date fields are hidden", async () => {
    const form = sharedPage.getByTestId("certificate-start-date");

    await expect(form.getByRole("radio", { name: "Today" })).not.toBeChecked();
    await expect(
      form.getByRole("radio", { name: "Another date" }),
    ).not.toBeChecked();
  });

  test("caseworker sees no pre-populated date fields and they are hidden", async () => {
    const form = sharedPage.getByTestId("certificate-start-date");

    await expect(form.getByLabel("Day", { exact: true })).toHaveValue("");
    await expect(form.getByLabel("Month", { exact: true })).toHaveValue("");
    await expect(form.getByLabel("Year", { exact: true })).toHaveValue("");

    await expect(form.getByLabel("Day", { exact: true })).not.toBeVisible();
    await expect(form.getByLabel("Month", { exact: true })).not.toBeVisible();
    await expect(form.getByLabel("Year", { exact: true })).not.toBeVisible();
  });

  test("caseworker sees a validation error when no option is selected", async () => {
    const form = sharedPage.getByTestId("certificate-start-date");
    await continueToNextPage(form, sharedPage);

    await expect(sharedPage).toHaveURL(certificateStartDatePage);

    const errorSummary = sharedPage.locator(".govuk-error-summary");
    const errorText = copy(
      "pages.decision.certificateStartDate.validationErrors.optionNotEmpty",
    );
    await expect(errorSummary).toBeVisible();
    await expect(
      errorSummary.getByRole("link", { name: errorText }),
    ).toHaveAttribute("href", "#start-date-option");
    await expect(form.locator(".govuk-error-message")).toHaveText(
      `${copy("common.error")}: ${errorText}`,
    );
  });

  test("caseworker selects Another date and sees date input fields revealed", async () => {
    const form = sharedPage.getByTestId("certificate-start-date");

    const anotherDateRadio = form.locator(
      'input[name="start-date-option"][value="another-date"]',
    );

    await expect(anotherDateRadio).toHaveAccessibleName(
      /^Another date\s+\.\s+Selecting this option will reveal fields for the certificate start date\.$/,
    );

    await anotherDateRadio.check();

    // Date fields should now be visible
    await expect(form.getByLabel("Day", { exact: true })).toBeVisible();
    await expect(form.getByLabel("Month", { exact: true })).toBeVisible();
    await expect(form.getByLabel("Year", { exact: true })).toBeVisible();

    const dateGroup = form.getByRole("group", {
      name: certificateStartDateLocale.legend,
      exact: true,
    });
    await expect(dateGroup).toHaveJSProperty("tagName", "FIELDSET");
    await expect(dateGroup).toHaveAttribute(
      "aria-describedby",
      "start-date-hint",
    );
    await expect(dateGroup).toHaveAccessibleDescription(
      certificateStartDateLocale.hint,
    );
    await expect(dateGroup.getByLabel("Day", { exact: true })).toBeVisible();
    await expect(dateGroup.getByLabel("Month", { exact: true })).toBeVisible();
    await expect(dateGroup.getByLabel("Year", { exact: true })).toBeVisible();
  });

  test("caseworker sees a validation error when Another date is selected but fields are empty", async () => {
    const form = sharedPage.getByTestId("certificate-start-date");
    await form.getByRole("radio", { name: "Another date" }).check();
    await continueToNextPage(form, sharedPage);

    await expect(sharedPage).toHaveURL(certificateStartDatePage);

    const errorSummary = sharedPage.locator(".govuk-error-summary");
    await expect(errorSummary).toBeVisible();
    await expect(errorSummary.getByRole("link").first()).toHaveAttribute(
      "href",
      "#start-date",
    );
    await expect(form.locator(".govuk-error-message")).toBeVisible();

    const dateGroup = form.getByRole("group", {
      name: certificateStartDateLocale.legend,
      exact: true,
    });
    await expect(dateGroup).toHaveAttribute(
      "aria-describedby",
      "start-date-hint start-date-error",
    );
    await expect(dateGroup).toHaveAccessibleDescription(
      `${certificateStartDateLocale.hint} ${copy("common.error")}: ${copy("pages.decision.certificateStartDate.validationErrors.notEmpty")}`,
    );
  });

  for (const { name, date, message } of [
    {
      name: "the date is in the future",
      date: {
        day: "1",
        month: "1",
        year: String(new Date().getFullYear() + 1),
      },
      message: copy(
        "pages.decision.certificateStartDate.validationErrors.future",
      ),
    },
    {
      name: "a date part is not a whole number",
      date: { day: "1.5", month: "1", year: "2020" },
      message: copy(
        "pages.decision.certificateStartDate.validationErrors.notWholeNumber",
      ),
    },
    {
      name: "the day has more than 2 digits",
      date: { day: "001", month: "1", year: "2020" },
      message: copy(
        "pages.decision.certificateStartDate.validationErrors.invalidDate",
      ),
    },
    {
      name: "the month has more than 2 digits",
      date: { day: "1", month: "001", year: "2020" },
      message: copy(
        "pages.decision.certificateStartDate.validationErrors.invalidDate",
      ),
    },
    {
      name: "the year is not 4 digits",
      date: { day: "1", month: "1", year: "100" },
      message: copy(
        "pages.decision.certificateStartDate.validationErrors.invalidYear",
      ),
    },
  ]) {
    test(`caseworker sees a validation error when ${name}`, async () => {
      const form = sharedPage.getByTestId("certificate-start-date");
      await form.getByRole("radio", { name: "Another date" }).check();

      await form.getByLabel("Day", { exact: true }).evaluate((input) => {
        input.removeAttribute("maxlength");
      });
      await form.getByLabel("Month", { exact: true }).evaluate((input) => {
        input.removeAttribute("maxlength");
      });
      await form.getByLabel("Year", { exact: true }).evaluate((input) => {
        input.removeAttribute("maxlength");
      });

      await fillStartDate(sharedPage, date);
      await continueToNextPage(form, sharedPage);

      await expect(sharedPage).toHaveURL(certificateStartDatePage);

      const errorSummary = sharedPage.locator(".govuk-error-summary");
      await expect(errorSummary).toBeVisible();
      await expect(
        errorSummary.getByRole("link", { name: message }),
      ).toHaveAttribute("href", "#start-date");
      await expect(form.locator(".govuk-error-message")).toHaveText(
        `${copy("common.error")}: ${message}`,
      );
    });
  }

  test("caseworker enters a date with surrounding spaces", async () => {
    const form = sharedPage.getByTestId("certificate-start-date");
    await form.getByRole("radio", { name: "Another date" }).check();

    await form.getByLabel("Day", { exact: true }).evaluate((input) => {
      input.removeAttribute("maxlength");
    });
    await form.getByLabel("Month", { exact: true }).evaluate((input) => {
      input.removeAttribute("maxlength");
    });
    await form.getByLabel("Year", { exact: true }).evaluate((input) => {
      input.removeAttribute("maxlength");
    });

    await fillStartDate(sharedPage, {
      day: " 1 ",
      month: " 1 ",
      year: " 2020 ",
    });
    await continueToNextPage(form, sharedPage);

    await expect(sharedPage).toHaveURL(checkYourAnswersPage);

    await sharedPage.goto(certificateStartDatePage);
    const restoredForm = sharedPage.getByTestId("certificate-start-date");
    await expect(restoredForm.getByLabel("Day", { exact: true })).toHaveValue(
      "1",
    );
    await expect(restoredForm.getByLabel("Month", { exact: true })).toHaveValue(
      "1",
    );
    await expect(restoredForm.getByLabel("Year", { exact: true })).toHaveValue(
      "2020",
    );
  });

  test("caseworker enters a valid date with Another date option and continues to confirmation page", async () => {
    const form = sharedPage.getByTestId("certificate-start-date");
    await form.getByRole("radio", { name: "Another date" }).check();
    await fillStartDate(sharedPage, startDate);
    await continueToNextPage(form, sharedPage);

    await expect(sharedPage).toHaveURL(checkYourAnswersPage);
  });

  test("caseworker views the Check your answers page for a grant", async () => {
    const form = sharedPage.getByTestId("check-your-answers");
    const summaryCard = form.locator(".govuk-summary-card");
    const cardTitle = summaryCard.locator(".govuk-summary-card__title");
    await expect(cardTitle).toHaveText(confirmationLocale.cardTitle);

    const meritsAssessmentRow = summaryCard.locator(
      ".govuk-summary-list__row",
      {
        has: sharedPage.getByText(confirmationLocale.meritsAssessmentTitle, {
          exact: true,
        }),
      },
    );
    await expect(
      meritsAssessmentRow.getByText(en.pages.decision.merits.grantedStatus, {
        exact: true,
      }),
    ).toBeVisible();
    await validateGovPage(sharedPage, {
      headerText: confirmationLocale.header,
      backUrl: certificateStartDatePage,
    });
    await expect(
      meritsAssessmentRow.getByRole("link", {
        name: new RegExp(
          `^Change ${confirmationLocale.meritsAssessmentTitle}`,
          "v",
        ),
      }),
    ).toHaveAttribute("href", makeADecisionFromCheckAnswersPage);

    const startDateRow = summaryCard.locator(".govuk-summary-list__row", {
      has: sharedPage.getByText(confirmationLocale.certificateStartDateTitle, {
        exact: true,
      }),
    });
    await expect(startDateRow.getByText(formattedStartDate)).toBeVisible();
    await expect(
      startDateRow.getByRole("link", { name: /change/i }),
    ).toHaveAttribute("href", certificateStartDateFromCheckAnswersPage);

    await validateSubmitButton(form, confirmationLocale.submitButton);
  });

  test("caseworker clicks Change on the certificate start date row and returns to the date page", async () => {
    const form = sharedPage.getByTestId("check-your-answers");
    const summaryCard = form.locator(".govuk-summary-card");

    const startDateRow = summaryCard.locator(".govuk-summary-list__row", {
      has: sharedPage.getByText(confirmationLocale.certificateStartDateTitle, {
        exact: true,
      }),
    });
    await startDateRow.getByRole("link", { name: /change/i }).click();
    await sharedPage.waitForLoadState("domcontentloaded");

    await expect(sharedPage).toHaveURL(
      certificateStartDateFromCheckAnswersPage,
    );
  });

  test("caseworker uses back from certificate start date and returns to Check your answers", async () => {
    await sharedPage.getByRole("link", { name: "Back", exact: true }).click();
    await sharedPage.waitForLoadState("domcontentloaded");

    await expect(sharedPage).toHaveURL(checkYourAnswersPage);
  });

  test("caseworker clicks Change on merits assessment and returns to Check your answers on continue", async () => {
    const form = sharedPage.getByTestId("check-your-answers");
    const summaryCard = form.locator(".govuk-summary-card");

    const meritsAssessmentRow = summaryCard.locator(
      ".govuk-summary-list__row",
      {
        has: sharedPage.getByText(confirmationLocale.meritsAssessmentTitle, {
          exact: true,
        }),
      },
    );
    await meritsAssessmentRow.getByRole("link", { name: /change/i }).click();
    await sharedPage.waitForLoadState("domcontentloaded");

    await expect(sharedPage).toHaveURL(makeADecisionFromCheckAnswersPage);

    const decisionForm = sharedPage.getByTestId("make-a-decision");
    await decisionForm
      .getByRole("radio", { name: meritsLocale.radio.grantLabel })
      .check();
    await continueToNextPage(decisionForm, sharedPage);

    await expect(sharedPage).toHaveURL(checkYourAnswersPage);
  });

  test("caseworker sees pre-populated data on the certificate start date page", async () => {
    const confirmationForm = sharedPage.getByTestId("check-your-answers");
    const summaryCard = confirmationForm.locator(".govuk-summary-card");

    const startDateRow = summaryCard.locator(".govuk-summary-list__row", {
      has: sharedPage.getByText(confirmationLocale.certificateStartDateTitle, {
        exact: true,
      }),
    });
    await startDateRow.getByRole("link", { name: /change/i }).click();
    await sharedPage.waitForLoadState("domcontentloaded");

    await expect(sharedPage).toHaveURL(
      certificateStartDateFromCheckAnswersPage,
    );

    const form = sharedPage.getByTestId("certificate-start-date");

    // Verify "Another date" option is still selected
    await expect(
      form.getByRole("radio", { name: "Another date" }),
    ).toBeChecked();

    // Verify date fields are visible and pre-populated
    await expect(form.getByLabel("Day", { exact: true })).toBeVisible();
    await expect(form.getByLabel("Day", { exact: true })).toHaveValue(
      startDate.day,
    );
    await expect(form.getByLabel("Month", { exact: true })).toHaveValue(
      startDate.month,
    );
    await expect(form.getByLabel("Year", { exact: true })).toHaveValue(
      startDate.year,
    );
  });

  test("caseworker selects Today and continues to confirmation page", async () => {
    const form = sharedPage.getByTestId("certificate-start-date");
    await form.getByRole("radio", { name: "Today" }).check();
    await continueToNextPage(form, sharedPage);

    await expect(sharedPage).toHaveURL(checkYourAnswersPage);
  });

  test("caseworker sees today's date on the confirmation page", async () => {
    const form = sharedPage.getByTestId("check-your-answers");
    const summaryCard = form.locator(".govuk-summary-card");

    // Get today's date formatted as expected
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = today.toLocaleString("en-GB", { month: "long" });
    const year = today.getFullYear();
    const formattedToday = `${day} ${month} ${year}`;

    const startDateRow = summaryCard.locator(".govuk-summary-list__row", {
      has: sharedPage.getByText(confirmationLocale.certificateStartDateTitle, {
        exact: true,
      }),
    });
    await expect(startDateRow.getByText(formattedToday)).toBeVisible();
  });

  test("caseworker clicks Change and sees Today option still selected", async () => {
    const form = sharedPage.getByTestId("check-your-answers");
    const summaryCard = form.locator(".govuk-summary-card");

    const startDateRow = summaryCard.locator(".govuk-summary-list__row", {
      has: sharedPage.getByText(confirmationLocale.certificateStartDateTitle, {
        exact: true,
      }),
    });
    await startDateRow.getByRole("link", { name: /change/i }).click();
    await sharedPage.waitForLoadState("domcontentloaded");

    await expect(sharedPage).toHaveURL(
      certificateStartDateFromCheckAnswersPage,
    );

    const dateForm = sharedPage.getByTestId("certificate-start-date");
    await expect(dateForm.getByRole("radio", { name: "Today" })).toBeChecked();

    await continueToNextPage(dateForm, sharedPage);
    await expect(sharedPage).toHaveURL(checkYourAnswersPage);
  });

  test("caseworker submits the decision and is taken to the success page", async () => {
    const form = sharedPage.getByTestId("check-your-answers");
    await continueToNextPage(form, sharedPage);

    await expect(sharedPage).toHaveURL(successPage);
    await expect(sharedPage.locator(".govuk-panel br")).toHaveCount(0);
    await expect(
      sharedPage.getByRole("heading", { name: successLocale.header }),
    ).toBeVisible();
    await expect(
      sharedPage.getByText(successLocale.referenceLabel),
    ).toBeVisible();
    await expect(
      sharedPage.getByText(laaReference, { exact: true }),
    ).toBeVisible();
    await expect(
      sharedPage.getByRole("heading", { name: successLocale.whatHappensNext }),
    ).toBeVisible();
    await expect(
      sharedPage.getByText(successLocale.whatHappensNextBody),
    ).toBeVisible();
    const button = await sharedPage.getByRole("button", {
      name: successLocale.applicationOverviewReturnButton,
    });
    await expect(button).toHaveAttribute("href", overviewPage);
  });

  test("caseworker sees updated merits and certificate statuses after granting and refreshing", async () => {
    const button = await sharedPage.getByRole("button", {
      name: successLocale.applicationOverviewReturnButton,
    });
    await button.click();
    await sharedPage.waitForLoadState("domcontentloaded");
    await expect(sharedPage).toHaveURL(overviewPage);

    const meritsTag = sharedPage.locator("#application-details .govuk-tag");
    const certificateTag = sharedPage.locator("h1 + .govuk-tag");
    await expect(meritsTag).toHaveText(en.pages.decision.merits.grantedStatus);
    await expect(certificateTag).toHaveText("Live");
    await expect(
      sharedPage.locator("#application-details .govuk-tag", {
        hasText: "Submitted",
      }),
    ).toHaveCount(0);
    await sharedPage.reload();
    await expect(meritsTag).toHaveText(en.pages.decision.merits.grantedStatus);
    await expect(certificateTag).toHaveText("Live");
    await expect(
      sharedPage.locator("#application-details .govuk-tag", {
        hasText: "Submitted",
      }),
    ).toHaveCount(0);

    const viewCertificateLink = await sharedPage.getByRole("link", {
      name: overviewLocale.details.viewCertificate,
    });

    await expect(viewCertificateLink).toBeVisible();
    await viewCertificateLink.click();
    await sharedPage.waitForLoadState("domcontentloaded");
    await expect(sharedPage).toHaveURL(certificateUrl);
  });
});
