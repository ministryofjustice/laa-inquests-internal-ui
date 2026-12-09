import { expect } from "@playwright/test";
import type { Locator, Page } from "playwright";
import { CASEWORKER_DISPLAY_NAME } from "#tests/playwright/constants/Caseworker.js";
import { copy } from "#tests/playwright/utils/copy.js";

export async function continueToNextPage(
  form: Locator,
  page: Page,
): Promise<void> {
  const continueButton = form.getByRole("button");
  await continueButton.click();
  await page.waitForLoadState("domcontentloaded");
}

export async function validateFormAttributes(
  form: Locator,
  action: string,
): Promise<void> {
  await expect(form).toHaveAttribute("method", "post");
  await expect(form).toHaveAttribute("action", action);
}

export async function validateSubmitButton(
  form: Locator,
  buttonText: string = copy("common.continue"),
): Promise<void> {
  const continueButton = form.getByRole("button");
  await expect(continueButton).toBeVisible();
  await expect(continueButton).toHaveText(buttonText);
  await expect(continueButton).toHaveAttribute("type", "submit");
}

export async function validateGovPage(
  page: Page,
  { headerText, backUrl }: { headerText: string; backUrl: string },
): Promise<void> {
  await validateMojHeader(page);
  await validatePageWrapper(page);
  await validateHeader(page, headerText, 1);
  await validateBackButton(page, backUrl);
}

export async function validateGovForm(
  form: Locator,
  { action }: { action: string },
): Promise<void> {
  await validateFormAttributes(form, action);
  await validateCSRFToken(form);
  await validateSubmitButton(form);
}

export async function validateMojHeader(page: Page): Promise<void> {
  await expect(page.getByRole("banner")).toHaveCount(1);
  const header = page.getByRole("banner");
  await expect(header).toBeVisible();

  const laaLink = header.getByRole("link", { name: "Legal Aid Agency" });
  await expect(laaLink).toBeVisible();

  const serviceLink = page
    .locator(".govuk-service-navigation")
    .getByRole("link", { name: "Manage inquest legal aid" });
  await expect(serviceLink).toBeVisible();

  const navigation = header.getByRole("navigation", {
    name: "Account",
    exact: true,
  });
  await expect(navigation).toBeVisible();

  const accountNameItem = navigation
    .getByRole("listitem")
    .filter({ hasText: CASEWORKER_DISPLAY_NAME });
  await expect(accountNameItem).toBeVisible();
  await expect(accountNameItem.locator("span")).toHaveText(
    CASEWORKER_DISPLAY_NAME,
  );

  const signOutLink = navigation.getByRole("link", { name: "Sign out" });
  await expect(signOutLink).toBeVisible();
}

export async function validatePageWrapper(page: Page): Promise<void> {
  const mainContent = page.locator("main.govuk-main-wrapper");
  await expect(mainContent).toBeVisible();

  const backLinkBeforeMain = page.locator(
    ".govuk-width-container > .govuk-back-link",
  );
  await expect(backLinkBeforeMain).toBeVisible();
}

export async function validateHeader(
  page: Page,
  headerText: string,
  headingLevel: number,
): Promise<void> {
  const heading = page.getByRole("heading", {
    level: headingLevel,
    name: headerText,
  });
  await expect(heading).toBeVisible();
}

export async function validateBackButton(
  page: Page,
  previousUrl: string,
): Promise<void> {
  const backButton = page.getByRole("link", {
    name: copy("common.back"),
    exact: true,
  });
  await expect(backButton).toBeVisible();
  await expect(backButton).toHaveAttribute("href", previousUrl);
  await expect(page.locator("main .govuk-back-link")).toHaveCount(0);
  await expect(
    page.locator(".govuk-width-container > .govuk-back-link"),
  ).toHaveCount(1);
}

export async function validateCSRFToken(form: Locator): Promise<void> {
  const csrfToken = form.locator("input[name='_csrf']");
  await expect(csrfToken).toBeHidden();
  await expect(csrfToken).not.toBeEmpty();
}

export async function validateSummaryCardKeys(
  card: Locator,
  keys: string[],
): Promise<void> {
  for (const key of keys) {
    await expect(
      card.locator("dt").getByText(key, { exact: true }),
    ).toBeVisible();
  }
}
