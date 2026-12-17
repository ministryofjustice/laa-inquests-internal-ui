import { codeLabel, copy } from "../../utils/copy.js";
import { BrowserContext, Page } from "playwright";
import { test, expect } from "../../fixtures/index.js";
import { TEST_CONFIG } from "../../playwright.config.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import {
  continueToNextPage,
  validateCSRFToken,
  validateGovForm,
  validateGovPage,
  validateSubmitButton,
} from "../../utils/govuk-validators.js";
import { startFreshTestSession } from "../../utils/testSession.js";

const meritsLocale = en.pages.decision.merits;
const justificationLocale = en.pages.decision.justification;
const confirmationLocale = en.pages.decision.confirmation;
const successLocale = en.pages.decision.success;
const overviewLocale = en.pages.applicationOverview;

const laaReference = "INQ-YYY-003";
const makeADecisionPage = `/applications/${laaReference}/decision`;
const makeADecisionFromCheckAnswersPage = `${makeADecisionPage}?from=check-your-answers`;
const overviewPage = `/applications/${laaReference}/overview`;
const justificationPage = `/applications/${laaReference}/decision/justification`;
const justificationFromCheckAnswersPage = `${justificationPage}?from=check-your-answers`;
const confirmationPage = `/applications/${laaReference}/decision/confirmation`;
const successPage = `/applications/${laaReference}/decision/success`;
const justificationText = "Test note";

test.describe.serial("Refuse application journey", () => {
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

  test("caseworker views the Make a decision page", async () => {
    await sharedPage.goto(overviewPage);
    await expect(
      sharedPage.locator("#application-details .govuk-tag"),
    ).toHaveText("Submitted");
    await sharedPage.goto(makeADecisionPage);

    const form = sharedPage.getByTestId("make-a-decision");

    await expect(sharedPage).toHaveTitle(
      `${meritsLocale.header} – Manage inquest legal aid – GOV.UK`,
    );
    await validateGovPage(sharedPage, {
      headerText: meritsLocale.header,
      backUrl: overviewPage,
    });
    await validateGovForm(form, { action: makeADecisionPage });

    const referenceLabel = form.getByRole("heading", {
      name: laaReference,
      level: 2,
    });
    await expect(referenceLabel).toBeVisible();

    const paragraphText = meritsLocale.extraDetail;
    await expect(form.getByText(paragraphText)).toBeVisible();

    const firstCard = form.locator(".govuk-summary-card").filter({
      has: sharedPage.getByRole("heading", {
        name: meritsLocale.proceedingsOverview.title,
      }),
    });
    await expect(
      firstCard.getByText(
        meritsLocale.proceedingsOverview.certificateTypeTitle,
      ),
    ).toBeVisible();
    await expect(
      firstCard.getByText(codeLabel("certificateType", "SUBSTANTIVE")),
    ).toBeVisible();
    await expect(
      firstCard.getByText(
        meritsLocale.proceedingsOverview.meritsAssessmentTitle,
      ),
    ).toBeVisible();
    //await expect(firstCard.getByText("Refused")).toBeVisible();

    await expect(form.getByText(meritsLocale.radio.label)).toBeVisible();
    await expect(
      form.getByRole("radio", { name: meritsLocale.radio.grantLabel }),
    ).toBeVisible();
    await expect(
      form.getByRole("radio", { name: meritsLocale.radio.refuseLabel }),
    ).toBeVisible();
  });

  test("caseworker sees validation error when no overall decision selected", async () => {
    await sharedPage.goto(makeADecisionPage);

    const form = sharedPage.getByTestId("make-a-decision");
    await continueToNextPage(form, sharedPage);

    await expect(sharedPage).toHaveURL(makeADecisionPage);

    const errorSummary = sharedPage.locator(".govuk-error-summary");
    await expect(errorSummary).toBeVisible();
    await expect(
      errorSummary.getByRole("heading", {
        name: copy("common.errorSummaryTitle"),
      }),
    ).toBeVisible();
    const overallDecisionLink = errorSummary.getByRole("link", {
      name: meritsLocale.radio.validationError.notEmpty,
    });
    await expect(overallDecisionLink).toBeVisible();
    await expect(overallDecisionLink).toHaveAttribute(
      "href",
      "#overall-decision",
    );

    const errorMessage = form.locator(".govuk-error-message", {
      hasText: meritsLocale.radio.validationError.notEmpty,
    });
    await expect(errorMessage).toHaveText(
      `${copy("common.error")}: ${copy("pages.decision.merits.radio.validationError.notEmpty")}`,
    );
  });

  test("caseworker only sees grant option for application already refused", async () => {
    const refusedApplicationReference = "INQ-YYY-012";
    await sharedPage.goto(
      `/applications/${refusedApplicationReference}/decision`,
    );
    const form = sharedPage.getByTestId("make-a-decision");
    await expect(
      form.getByRole("radio", { name: meritsLocale.radio.grantLabel }),
    ).toBeVisible();
    await expect(
      form.getByRole("radio", { name: meritsLocale.radio.refuseLabel }),
    ).not.toBeVisible();
  });

  test("caseworker selects Refuse and continues to justification page", async () => {
    await sharedPage.goto(makeADecisionPage);
    const form = sharedPage.getByTestId("make-a-decision");
    await form
      .getByRole("radio", { name: meritsLocale.radio.refuseLabel })
      .check();
    await continueToNextPage(form, sharedPage);
    await expect(sharedPage).toHaveURL(justificationPage);
  });

  test("caseworker views the Select a reason for refusal page", async () => {
    await validateGovPage(sharedPage, {
      headerText: justificationLocale.header,
      backUrl: makeADecisionPage,
    });

    const form = sharedPage.getByTestId("select-reason-for-refusal");
    await validateGovForm(form, { action: justificationPage });

    await expect(form.getByText(justificationLocale.radio.label)).toBeVisible();
    await expect(
      form.getByRole("radio", { name: justificationLocale.radio.notInScope }),
    ).toBeVisible();
    await expect(
      form.getByRole("radio", {
        name: justificationLocale.radio.insufficientInformation,
      }),
    ).toBeVisible();
    await expect(
      form.getByRole("radio", {
        name: justificationLocale.radio.duplicateCase,
      }),
    ).toBeVisible();

    await expect(
      form.getByLabel(justificationLocale.textarea.label),
    ).toBeVisible();
    await expect(form.locator(".govuk-character-count__status")).toHaveText(
      "You have 1,500 characters remaining",
    );
  });

  test("caseworker sees validation errors when no reason selected and justification not provided", async () => {
    const form = sharedPage.getByTestId("select-reason-for-refusal");
    await continueToNextPage(form, sharedPage);
    await expect(sharedPage).toHaveURL(justificationPage);

    const errorSummary = sharedPage.locator(".govuk-error-summary");
    await expect(errorSummary).toBeVisible();
    await expect(
      errorSummary.getByRole("heading", {
        name: copy("common.errorSummaryTitle"),
      }),
    ).toBeVisible();
    const radioLink = errorSummary.getByRole("link", {
      name: justificationLocale.radio.validationErrors.notEmpty,
    });
    await expect(radioLink).toBeVisible();
    await expect(radioLink).toHaveAttribute("href", "#refusal-reason");
    const textareaLink = errorSummary.getByRole("link", {
      name: justificationLocale.textarea.validationErrors.notEmpty,
    });
    await expect(textareaLink).toBeVisible();
    await expect(textareaLink).toHaveAttribute("href", "#justification");

    const radioErrorMessage = form.locator(".govuk-error-message", {
      hasText: justificationLocale.radio.validationErrors.notEmpty,
    });
    await expect(radioErrorMessage).toHaveText(
      `${copy("common.error")}: ${copy("pages.decision.justification.radio.validationErrors.notEmpty")}`,
    );
    const textareaErrorMessage = form.locator(".govuk-error-message", {
      hasText: justificationLocale.textarea.validationErrors.notEmpty,
    });
    await expect(textareaErrorMessage).toHaveText(
      `${copy("common.error")}: ${copy("pages.decision.justification.textarea.validationErrors.notEmpty")}`,
    );
  });

  test("caseworker sees a validation error when the justification exceeds 1500 characters", async () => {
    const form = sharedPage.getByTestId("select-reason-for-refusal");
    await form
      .getByRole("radio", { name: justificationLocale.radio.notInScope })
      .check();
    await form
      .getByLabel(justificationLocale.textarea.label)
      .fill("a".repeat(1540));

    await expect(form.locator(".govuk-character-count__status")).toHaveText(
      "You have 40 characters too many",
    );

    await continueToNextPage(form, sharedPage);
    await expect(sharedPage).toHaveURL(justificationPage);

    const errorText = justificationLocale.textarea.validationErrors.tooLong;
    const errorSummary = sharedPage.locator(".govuk-error-summary");
    await expect(
      errorSummary.getByRole("heading", {
        name: copy("common.errorSummaryTitle"),
      }),
    ).toBeVisible();
    await expect(
      errorSummary.getByRole("link", { name: errorText }),
    ).toHaveAttribute("href", "#justification");
    await expect(
      form.locator(".govuk-error-message", { hasText: errorText }),
    ).toHaveText(`${copy("common.error")}: ${errorText}`);
  });

  test("caseworker selects a reason and continues to confirmation page", async () => {
    const form = sharedPage.getByTestId("select-reason-for-refusal");
    await form
      .getByRole("radio", { name: justificationLocale.radio.notInScope })
      .check();
    await form
      .getByLabel(justificationLocale.textarea.label)
      .fill(justificationText);
    await continueToNextPage(form, sharedPage);
    await expect(sharedPage).toHaveURL(confirmationPage);
  });

  test("caseworker views the Check your answers page", async () => {
    await validateGovPage(sharedPage, {
      headerText: confirmationLocale.header,
      backUrl: justificationPage,
    });

    const form = sharedPage.getByTestId("check-your-answers");
    await expect(form).toHaveAttribute("method", "post");
    await expect(form).toHaveAttribute("action", confirmationPage);
    await validateCSRFToken(form);

    const summaryCard = form.locator(".govuk-summary-card");
    const cardTitle = summaryCard.locator(".govuk-summary-card__title");
    await expect(cardTitle).toHaveText(confirmationLocale.cardTitle);

    await expect(
      summaryCard.getByText(confirmationLocale.certificateTypeTitle),
    ).toBeVisible();
    await expect(
      summaryCard.getByText(codeLabel("certificateType", "SUBSTANTIVE")),
    ).toBeVisible();

    const meritsAssessmentRow = summaryCard.locator(
      ".govuk-summary-list__row",
      {
        has: sharedPage.getByText(confirmationLocale.meritsAssessmentTitle, {
          exact: true,
        }),
      },
    );
    await expect(
      meritsAssessmentRow.getByText(en.pages.decision.merits.refusedStatus, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      meritsAssessmentRow.getByRole("link", {
        name: new RegExp(
          `^Change ${confirmationLocale.meritsAssessmentTitle}`,
          "v",
        ),
      }),
    ).toHaveAttribute("href", makeADecisionFromCheckAnswersPage);

    await expect(
      summaryCard.getByText(confirmationLocale.refusalReasonTitle, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      summaryCard.getByText(justificationLocale.radio.notInScope),
    ).toBeVisible();
    await expect(
      summaryCard.getByText(confirmationLocale.justificationTitle, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(summaryCard.getByText(justificationText)).toBeVisible();

    await validateSubmitButton(form, confirmationLocale.submitButton);
  });

  test("caseworker clicks Change on a justification row and is taken back to the justification page", async () => {
    const form = sharedPage.getByTestId("check-your-answers");
    const summaryCard = form.locator(".govuk-summary-card");

    const refusalReasonRow = summaryCard.locator(".govuk-summary-list__row", {
      has: sharedPage.getByText(confirmationLocale.refusalReasonTitle, {
        exact: true,
      }),
    });
    await refusalReasonRow.getByRole("link", { name: /change/i }).click();
    await sharedPage.waitForLoadState("domcontentloaded");

    await expect(sharedPage).toHaveURL(justificationFromCheckAnswersPage);
  });

  test("caseworker uses back from justification page and returns to Check your answers", async () => {
    await sharedPage.getByRole("link", { name: "Back", exact: true }).click();
    await sharedPage.waitForLoadState("domcontentloaded");

    await expect(sharedPage).toHaveURL(confirmationPage);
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
      .getByRole("radio", { name: meritsLocale.radio.refuseLabel })
      .check();
    await continueToNextPage(decisionForm, sharedPage);

    await expect(sharedPage).toHaveURL(confirmationPage);
  });

  test("caseworker sees pre-populated data on the justification page", async () => {
    const confirmationForm = sharedPage.getByTestId("check-your-answers");
    const summaryCard = confirmationForm.locator(".govuk-summary-card");

    const refusalReasonRow = summaryCard.locator(".govuk-summary-list__row", {
      has: sharedPage.getByText(confirmationLocale.refusalReasonTitle, {
        exact: true,
      }),
    });
    await refusalReasonRow.getByRole("link", { name: /change/i }).click();
    await sharedPage.waitForLoadState("domcontentloaded");

    await expect(sharedPage).toHaveURL(justificationFromCheckAnswersPage);

    const form = sharedPage.getByTestId("select-reason-for-refusal");

    await expect(
      form.getByRole("radio", { name: justificationLocale.radio.notInScope }),
    ).toBeChecked();
    await expect(
      form.getByLabel(justificationLocale.textarea.label),
    ).toHaveValue(justificationText);
  });

  test("caseworker updates the justification and returns to the Check your answers page", async () => {
    const updatedJustificationText = "Updated justification note";
    const form = sharedPage.getByTestId("select-reason-for-refusal");

    await form
      .getByLabel(justificationLocale.textarea.label)
      .fill(updatedJustificationText);
    await continueToNextPage(form, sharedPage);
    await expect(sharedPage).toHaveURL(confirmationPage);

    const summaryCard = sharedPage
      .getByTestId("check-your-answers")
      .locator(".govuk-summary-card");
    await expect(summaryCard.getByText(updatedJustificationText)).toBeVisible();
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
    await expect(button).toHaveAttribute(
      "href",
      `/applications/${laaReference}/overview`,
    );
  });

  test("caseworker sees updated merits status after refusing and refreshing", async () => {
    const button = await sharedPage.getByRole("button", {
      name: successLocale.applicationOverviewReturnButton,
    });
    await button.click();
    await sharedPage.waitForLoadState("domcontentloaded");
    await expect(sharedPage).toHaveURL(overviewPage);
    const meritsTag = sharedPage.locator("#application-details .govuk-tag");
    await expect(meritsTag).toHaveText(en.pages.decision.merits.refusedStatus);
    await expect(
      sharedPage.locator("#application-details .govuk-tag", {
        hasText: "Submitted",
      }),
    ).toHaveCount(0);
    await expect(sharedPage.locator("h1 + .govuk-tag")).toHaveCount(0);
    await sharedPage.reload();
    await expect(meritsTag).toHaveText(en.pages.decision.merits.refusedStatus);
    await expect(
      sharedPage.locator("#application-details .govuk-tag", {
        hasText: "Submitted",
      }),
    ).toHaveCount(0);
    await expect(sharedPage.locator("h1 + .govuk-tag")).toHaveCount(0);
    const viewCertificateLink = await sharedPage.getByRole("link", {
      name: overviewLocale.details.viewCertificate,
    });
    await expect(viewCertificateLink).toBeHidden();
  });
});
