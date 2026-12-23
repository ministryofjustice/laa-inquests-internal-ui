import { test, expect } from "../fixtures/index.js";
import { validateMojHeader } from "#tests/playwright/utils/govuk-validators.js";
import { CASEWORKER_DISPLAY_NAME } from "#tests/playwright/constants/Caseworker.js";
import { copy, copyGroup } from "#tests/playwright/utils/copy.js";
import {
  INTERNAL_CASEWORKER_ROLES,
  PERMISSIONS,
  PERMISSION_ROLE_MAP,
} from "#src/infrastructure/config/accessControl.js";

const applicationsOption = copyGroup("pages.home.options.applications");
const claimsOption = copyGroup("pages.home.options.claims");
const reportsOption = copyGroup("pages.home.options.reports");

test.describe("Home page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should have the correct title", async ({ page }) => {
    await expect(page).toHaveTitle(/Manage inquest legal aid – GOV.UK$/);
  });

  test("should display correct navigation content", async ({ page }) => {
    await validateMojHeader(page);
  });

  test("should display the service name in service navigation", async ({
    page,
  }) => {
    const serviceNavigation = page.locator(".govuk-service-navigation");
    const serviceLink = serviceNavigation.getByRole("link", {
      name: "Manage inquest legal aid",
    });

    await expect(serviceLink).toBeVisible();
    await expect(serviceLink).toHaveAttribute("href", "/");

    await expect(
      page.locator(".moj-header").getByRole("link", {
        name: "Manage inquest legal aid",
      }),
    ).toHaveCount(0);
  });

  test("should return home when the service name is clicked", async ({
    page,
  }) => {
    await page
      .getByRole("link", {
        name: applicationsOption.heading,
      })
      .click();

    await expect(page).toHaveURL("/applications/search");

    await page
      .locator(".govuk-service-navigation")
      .getByRole("link", {
        name: "Manage inquest legal aid",
      })
      .click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", {
        name: copy("pages.home.title"),
      }),
    ).toBeVisible();
  });

  test("should display the Beta feedback banner with the survey link", async ({
    page,
  }) => {
    const banner = page.locator(".govuk-phase-banner");
    const feedbackLink = banner.getByRole("link", { name: "feedback" });

    await expect(banner).toBeVisible();
    await expect(banner.locator(".govuk-tag")).toHaveText("Beta");
    await expect(banner).toContainText(
      "This is a new service – your feedback (opens in new tab) will help us to improve it.",
    );

    await expect(feedbackLink).toHaveAttribute(
      "href",
      "https://www.smartsurvey.co.uk/t/FGH4ZO/",
    );
    await expect(feedbackLink).toHaveAttribute("target", "_blank");
  });

  test("should have the correct link for organisational label", async ({
    page,
  }) => {
    const legalAidAgencyLink = page.getByRole("link", {
      name: "Legal Aid Agency",
    });
    await expect(legalAidAgencyLink).toHaveAttribute("href", "/");
  });

  test("should have the correct link for service label", async ({ page }) => {
    const serviceLink = page
      .locator(".govuk-service-navigation")
      .getByRole("link", {
        name: "Manage inquest legal aid",
      });

    await expect(serviceLink).toHaveAttribute("href", "/");
  });

  test("should have the correct link for sign out button", async ({ page }) => {
    const signOutLink = page.getByRole("link", { name: "Sign out" });
    await expect(signOutLink).toHaveAttribute("href", "/auth/logout");
  });

  test("should have a single banner landmark", async ({ page }) => {
    await expect(page.getByRole("banner")).toHaveCount(1);
  });

  test("should not repeat the landmark type in the account navigation label", async ({
    page,
  }) => {
    const header = page.getByRole("banner");
    await expect(
      header.getByRole("navigation", { name: "Account", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: /navigation/i }),
    ).toHaveCount(0);
  });

  test("should not label the service options panel as navigation", async ({
    page,
  }) => {
    await expect(page.locator(".moj-ticket-panel")).toBeVisible();
    await expect(page.locator(".moj-ticket-panel")).not.toHaveAttribute(
      "aria-label",
    );
  });

  test("account name and sign out link should be in correct order", async ({
    page,
  }) => {
    const header = page.getByRole("banner");
    const navigation = header.getByRole("navigation", {
      name: "Account",
      exact: true,
    });
    const accountItems = navigation.locator(":scope > *");

    await expect(accountItems.nth(0)).toHaveText(CASEWORKER_DISPLAY_NAME);
    await expect(accountItems.nth(1)).toHaveText("Sign out");
  });

  test("should not present the authenticated user name as a link", async ({
    page,
  }) => {
    const header = page.getByRole("banner");
    const navigation = header.getByRole("navigation", {
      name: "Account",
      exact: true,
    });
    const navLinks = navigation.getByRole("link");

    await expect(navLinks).toHaveCount(1);
    await expect(navLinks.nth(0)).toHaveText("Sign out");
  });

  test("should display the introduction and the description of each option", async ({
    page,
  }) => {
    await expect(page.getByText(copy("pages.home.intro"))).toBeVisible();
    await expect(
      page.getByRole("region", { name: applicationsOption.ariaLabel }),
    ).toContainText(applicationsOption.description);
    await expect(
      page.getByRole("region", { name: claimsOption.ariaLabel }),
    ).toContainText(claimsOption.description);
    await expect(
      page.getByRole("region", { name: reportsOption.ariaLabel }),
    ).toContainText(reportsOption.description);
  });

  test("should have no accessibility violations", async ({
    checkAccessibility,
  }) => {
    await checkAccessibility();
  });

  test("should have the correct panel for applications", async ({ page }) => {
    const applicationsPanel = page.getByRole("region", {
      name: applicationsOption.ariaLabel,
    });
    await expect(applicationsPanel).toBeVisible();
    const applicationsPanelHeading = applicationsPanel.getByRole("heading", {
      name: applicationsOption.heading,
    });
    await expect(applicationsPanelHeading).toBeVisible();
    const applicationsPanelLink = applicationsPanelHeading.getByRole("link", {
      name: applicationsOption.heading,
    });
    await expect(applicationsPanelLink).toHaveAttribute(
      "href",
      "/applications/search",
    );
  });

  test("should have the correct panel for claims", async ({ page }) => {
    const claimsPanel = page.getByRole("region", {
      name: claimsOption.ariaLabel,
    });
    await expect(claimsPanel).toBeVisible();
    const claimsPanelHeading = claimsPanel.getByRole("heading", {
      name: claimsOption.heading,
    });
    await expect(claimsPanelHeading).toBeVisible();
    const claimsPanelLink = claimsPanelHeading.getByRole("link", {
      name: claimsOption.heading,
    });
    await expect(claimsPanelLink).toHaveAttribute("href", "/claims/search");
  });

  test("should have the correct panel for reports", async ({ page }) => {
    const reportsPanel = page.getByRole("region", {
      name: reportsOption.ariaLabel,
    });
    await expect(reportsPanel).toBeVisible();
    const reportsPanelHeading = reportsPanel.getByRole("heading", {
      name: reportsOption.heading,
    });
    await expect(reportsPanelHeading).toBeVisible();
    const reportsPanelLink = reportsPanelHeading.getByRole("link", {
      name: reportsOption.heading,
    });
    await expect(reportsPanelLink).toHaveAttribute("href", "/reports");
  });

  test.describe("Footer", () => {
    test("navigates to the cookies page", async ({ page }) => {
      await page.goto("/");

      const cookiesLink = page.getByRole("link", {
        name: "Cookies",
        exact: true,
      });
      await expect(cookiesLink).toHaveAttribute("href", "/cookies");
      await cookiesLink.click();
      await expect(page).toHaveURL("/cookies");
    });

    test("navigates to the privacy page", async ({ page }) => {
      await page.goto("/");

      const privacyLink = page.getByRole("link", { name: "Privacy" });
      await expect(privacyLink).toHaveAttribute(
        "href",
        "https://assets.publishing.service.gov.uk/media/68c7f1b553f33f9d46e206a1/LAA_User_Privacy_Notice.pdf",
      );
    });
  });

  test.describe("RBAC", () => {
    test.afterEach(async ({ page }) => {
      await page.goto("/auth/test-login");
    });

    test("should show applications panel for users with the SEARCH_APPLICATIONS permission", async ({
      page,
    }) => {
      const allowedRoles = PERMISSION_ROLE_MAP[PERMISSIONS.SEARCH_APPLICATIONS];
      for (const role of allowedRoles) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto("/");
        const applicationsPanel = page.getByRole("region", {
          name: applicationsOption.ariaLabel,
        });
        await expect(applicationsPanel).toBeVisible();
      }
    });

    test("should not show applications panel for users without the SEARCH_APPLICATIONS permission", async ({
      page,
    }) => {
      const allowedRoles = PERMISSION_ROLE_MAP[PERMISSIONS.SEARCH_APPLICATIONS];

      for (const role of Object.values(INTERNAL_CASEWORKER_ROLES).filter(
        (r) => !allowedRoles.includes(r),
      )) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto("/");
        const applicationsPanel = page.getByRole("region", {
          name: applicationsOption.ariaLabel,
        });
        await expect(applicationsPanel).not.toBeVisible();
      }
    });

    test("should show claims panel for users with the VIEW_CLAIMS_TAB permission", async ({
      page,
    }) => {
      const allowedRoles = PERMISSION_ROLE_MAP[PERMISSIONS.VIEW_CLAIMS_TAB];
      for (const role of allowedRoles) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto("/");
        const claimsPanel = page.getByRole("region", {
          name: claimsOption.ariaLabel,
        });
        await expect(claimsPanel).toBeVisible();
      }
    });

    test("should not show claims panel for users without the VIEW_CLAIMS_TAB permission", async ({
      page,
    }) => {
      const allowedRoles = PERMISSION_ROLE_MAP[PERMISSIONS.VIEW_CLAIMS_TAB];

      for (const role of Object.values(INTERNAL_CASEWORKER_ROLES).filter(
        (r) => !allowedRoles.includes(r),
      )) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto("/");
        const claimsPanel = page.getByRole("region", {
          name: claimsOption.ariaLabel,
        });
        await expect(claimsPanel).not.toBeVisible();
      }
    });

    test("should show reports panel for users with the VIEW_REPORTS_PAGE permission", async ({
      page,
    }) => {
      const allowedRoles = PERMISSION_ROLE_MAP[PERMISSIONS.VIEW_REPORTS_PAGE];
      for (const role of allowedRoles) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto("/");
        const reportsPanel = page.getByRole("region", {
          name: reportsOption.ariaLabel,
        });
        await expect(reportsPanel).toBeVisible();
      }
    });

    test("should not show reports panel for users without the VIEW_REPORTS_PAGE permission", async ({
      page,
    }) => {
      const allowedRoles = PERMISSION_ROLE_MAP[PERMISSIONS.VIEW_REPORTS_PAGE];

      for (const role of Object.values(INTERNAL_CASEWORKER_ROLES).filter(
        (r) => !allowedRoles.includes(r),
      )) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto("/");
        const reportsPanel = page.getByRole("region", {
          name: reportsOption.ariaLabel,
        });
        await expect(reportsPanel).not.toBeVisible();
      }
    });
  });
});
