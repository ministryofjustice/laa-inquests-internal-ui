import {
  INTERNAL_CASEWORKER_ROLES,
  PERMISSION_ROLE_MAP,
  PERMISSIONS,
} from "#src/infrastructure/config/accessControl.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import type { Locator } from "@playwright/test";
import { test, expect } from "../../fixtures/index.js";
import { codeLabel, copy, copyGroup } from "../../utils/copy.js";
import {
  validateGovPage,
  validateHeader,
  validateSummaryCardKeys,
} from "../../utils/govuk-validators.js";

const laaReference = "INQ-YYY-001";
const coronersLetterId = "11111111-1111-4111-8111-111111111111";
const overviewLabels = copyGroup("pages.applicationOverview.labels");
const overviewTabs = copyGroup("pages.applicationOverview.tabs");
const overviewHeadings = copyGroup("pages.applicationOverview.headings");
const overviewCards = copyGroup("pages.applicationOverview.cards");
const historyCopy = copyGroup("pages.applicationOverview.history");

const previousApplicationValue = (clientCard: Locator): Locator =>
  clientCard
    .locator(".govuk-summary-list__row")
    .filter({
      has: clientCard
        .page()
        .getByText(overviewLabels.previouslyApplied, { exact: true }),
    })
    .locator(".govuk-summary-list__value");

test.describe("Application overview page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/test-login");
  });

  test("should have the correct title and back link", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await expect(page).toHaveTitle(
      `${copy("pages.applicationOverview.pageTitle", { reference: laaReference })} – Manage inquest legal aid – GOV.UK`,
    );
    await validateGovPage(page, { headerText: laaReference, backUrl: "/" });

    await checkAccessibility();
  });

  test("shows a potential duplicate applications warning above the application reference", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    const warning = page.getByRole("region", {
      name: "warning: Potential duplicate applications",
    });

    await expect(warning).toBeVisible();
    await expect(warning).toHaveClass(/moj-alert--warning/);
    await expect(
      warning.getByRole("heading", {
        name: "Potential duplicate applications",
        level: 2,
      }),
    ).toBeVisible();
    await expect(warning).toContainText(
      "This application has potential duplicates. Check each related application before making an assessment.",
    );
    await expect(warning.locator("svg.moj-alert__icon")).toBeVisible();

    await checkAccessibility();
  });

  test("lists duplicate applications in table", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    const duplicateList = page.locator(".moj-alert + section");
    await expect(
      duplicateList.getByRole("heading", {
        name: "Potential duplicate applications",
        level: 2,
      }),
    ).toBeVisible();

    const table = duplicateList.getByRole("table", {
      name: "Potential duplicate applications",
    });
    await expect(table.getByRole("columnheader")).toHaveText([
      "Reference",
      "Status",
    ]);
    await expect(table.getByRole("row")).toHaveCount(3);

    for (const header of await table.getByRole("columnheader").all()) {
      await expect(header).toHaveCSS("background-color", "rgb(243, 243, 243)");
    }

    for (const cell of await table.locator("th, td").all()) {
      for (const side of ["top", "right", "bottom", "left"]) {
        await expect(cell).toHaveCSS(`border-${side}-width`, "1px");
        await expect(cell).toHaveCSS(`border-${side}-style`, "solid");
        await expect(cell).toHaveCSS(
          `border-${side}-color`,
          "rgb(206, 206, 206)",
        );
      }
    }

    for (const example of [
      {
        reference: "INQ-YYY-006",
        status: en.pages.decision.merits.grantedStatus,
        colour: "green",
      },
      { reference: "INQ-YYY-010", status: "Submitted", colour: "blue" },
    ]) {
      const row = table.getByRole("row").filter({ hasText: example.reference });
      await expect(
        row.getByRole("link", { name: example.reference, exact: true }),
      ).toHaveAttribute("href", `/applications/${example.reference}/overview`);
      await expect(row.locator(".govuk-tag")).toHaveText(example.status);
      await expect(row.locator(".govuk-tag")).toHaveClass(
        `govuk-tag govuk-tag--${example.colour}`,
      );
    }

    await checkAccessibility();

    await table.getByRole("link", { name: "INQ-YYY-006" }).click();
    await expect(page).toHaveURL("/applications/INQ-YYY-006/overview");
    await expect(
      page.getByRole("heading", { name: "INQ-YYY-006", level: 1 }),
    ).toBeVisible();
  });

  test("shows each related Submitted application when either potential duplicate is viewed", async ({
    page,
    checkAccessibility,
  }) => {
    for (const [reference, relatedReference] of [
      [laaReference, "INQ-YYY-010"],
      ["INQ-YYY-010", laaReference],
    ]) {
      await page.goto(`/applications/${reference}/overview`);

      await expect(page.locator("#application-details .govuk-tag")).toHaveText(
        "Submitted",
      );
      await expect(
        page.getByRole("region", {
          name: "warning: Potential duplicate applications",
        }),
      ).toBeVisible();
      const table = page.getByRole("table", {
        name: "Potential duplicate applications",
      });
      const row = table.getByRole("row").filter({ hasText: relatedReference });
      await expect(
        row.getByRole("link", { name: relatedReference, exact: true }),
      ).toHaveAttribute("href", `/applications/${relatedReference}/overview`);
      await expect(row.locator(".govuk-tag")).toHaveText("Submitted");
      await checkAccessibility();
    }
  });

  test("does not show the duplicate warning or table when a Submitted application has no duplicates", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto("/applications/INQ-YYY-009/overview");

    await expect(page.locator("#application-details .govuk-tag")).toHaveText(
      "Submitted",
    );

    await expect(
      page.getByRole("region", {
        name: "warning: Potential duplicate applications",
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("table", { name: "Potential duplicate applications" }),
    ).toHaveCount(0);

    await checkAccessibility();
  });

  for (const [reference, decision] of [
    ["INQ-YYY-006", en.pages.decision.merits.grantedStatus],
    ["INQ-YYY-012", en.pages.decision.merits.refusedStatus],
  ]) {
    test(`does not show the duplicate warning or table for a ${decision} application`, async ({
      page,
      checkAccessibility,
    }) => {
      await page.goto(`/applications/${reference}/overview`);

      await expect(page.locator("#application-details .govuk-tag")).toHaveText(
        decision,
      );
      await expect(
        page.getByRole("region", {
          name: "warning: Potential duplicate applications",
        }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("table", { name: "Potential duplicate applications" }),
      ).toHaveCount(0);
      await checkAccessibility();
    });
  }

  test("keeps showing a Submitted application's potential duplicate after the related application is decided", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto("/applications/INQ-YYY-004/overview");

    await expect(
      page.getByRole("region", {
        name: "warning: Potential duplicate applications",
      }),
    ).toBeVisible();

    const row = page
      .getByRole("table", { name: "Potential duplicate applications" })
      .getByRole("row")
      .filter({ hasText: "INQ-YYY-012" });
    await expect(
      row.getByRole("link", { name: "INQ-YYY-012", exact: true }),
    ).toHaveAttribute("href", "/applications/INQ-YYY-012/overview");
    await expect(row.locator(".govuk-tag")).toHaveText(
      en.pages.decision.merits.refusedStatus,
    );

    await checkAccessibility();
  });

  test("does not show an assessment tag above the application reference", async ({
    page,
  }) => {
    for (const testedLaaReference of [laaReference, "INQ-YYY-005"]) {
      await page.goto(`/applications/${testedLaaReference}/overview`);
      await expect(
        page.locator(".govuk-tag", {
          hasText: /Awaiting assessment|Assessment complete/,
        }),
      ).toHaveCount(0);
    }
  });

  test("shows a green Live certificate tag below the reference for granted applications", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto("/applications/INQ-YYY-005/overview");

    const certificateTag = page.locator("h1 + .govuk-tag");
    await expect(certificateTag).toHaveText("Live");
    await expect(certificateTag).toHaveClass(/govuk-tag--green/);
    await checkAccessibility();
  });

  test("does not show a certificate tag for submitted, refused, or null decisions", async ({
    page,
  }) => {
    for (const testedLaaReference of [
      "INQ-YYY-009",
      "INQ-YYY-011",
      "INQ-YYY-012",
    ]) {
      await page.goto(`/applications/${testedLaaReference}/overview`);
      await expect(page.locator("h1 + .govuk-tag")).toHaveCount(0);
      await expect(
        page.locator(".govuk-tag", { hasText: /^Live$/ }),
      ).toHaveCount(0);
    }
  });

  for (const testedLaaReference of ["INQ-YYY-009", "INQ-YYY-010"]) {
    test(`shows Submitted merits and allows assessment for ${testedLaaReference}`, async ({
      page,
      checkAccessibility,
    }) => {
      await page.goto(`/applications/${testedLaaReference}/overview`);

      await expect(
        page.locator("#application-details .govuk-tag", {
          hasText: "Submitted",
        }),
      ).toBeVisible();
      await expect(
        page.locator(".govuk-tag", { hasText: "Awaiting assessment" }),
      ).toHaveCount(0);
      await expect(
        page.locator(".govuk-tag", { hasText: "Assessment complete" }),
      ).toHaveCount(0);
      await checkAccessibility();

      await page
        .locator("#application-details")
        .getByRole("button", {
          name: copy("pages.applicationOverview.makeAssessmentButton"),
        })
        .click();
      await expect(page).toHaveURL(
        `/applications/${testedLaaReference}/decision`,
      );
      await expect(page.getByTestId("make-a-decision")).toBeVisible();
      await expect(
        page.getByTestId("make-a-decision").locator(".govuk-tag"),
      ).toHaveText("Submitted");
      await checkAccessibility();
    });
  }

  test("shows a grey Status unavailable tag when merits status is unexpected", async ({
    page,
    checkAccessibility,
  }) => {
    const testedLaaReference = "INQ-YYY-013";
    const response = await page.goto(
      `/applications/${testedLaaReference}/overview`,
    );

    expect(response?.ok()).toBe(true);
    const meritsTag = page.locator("#application-details .govuk-tag");
    await expect(meritsTag).toHaveText("Status unavailable");
    await expect(meritsTag).toHaveClass("govuk-tag govuk-tag--grey");
    await checkAccessibility();

    await page
      .locator("#application-details")
      .getByRole("button", {
        name: copy("pages.applicationOverview.makeAssessmentButton"),
      })
      .click();
    const decisionTag = page
      .getByTestId("make-a-decision")
      .locator(".govuk-tag");
    await expect(decisionTag).toHaveText("Status unavailable");
    await expect(decisionTag).toHaveClass("govuk-tag govuk-tag--grey");
    await checkAccessibility();
  });

  test("shows a grey Status unavailable tag when merits status is null", async ({
    page,
    checkAccessibility,
  }) => {
    const testedLaaReference = "INQ-YYY-011";
    await page.goto(`/applications/${testedLaaReference}/overview`);

    const meritsTag = page.locator("#application-details .govuk-tag");
    await expect(meritsTag).toHaveText("Status unavailable");
    await expect(meritsTag).toHaveClass("govuk-tag govuk-tag--grey");
    await checkAccessibility();

    await page
      .locator("#application-details")
      .getByRole("button", {
        name: copy("pages.applicationOverview.makeAssessmentButton"),
      })
      .click();
    const decisionTag = page
      .getByTestId("make-a-decision")
      .locator(".govuk-tag");
    await expect(decisionTag).toHaveText("Status unavailable");
    await expect(decisionTag).toHaveClass("govuk-tag govuk-tag--grey");
    await checkAccessibility();
  });

  test("should have tabs", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.waitForLoadState("domcontentloaded");

    await expect(
      page.getByRole("tab", { name: overviewTabs.applicationDetails }),
    ).toBeVisible();
    await expect(
      page.getByRole("tab", { name: overviewTabs.people }),
    ).toBeVisible();
    await expect(
      page.getByRole("tab", { name: overviewTabs.history }),
    ).toBeVisible();
    await expect(page.getByRole("tab", { name: "Claims" })).toBeVisible();
  });
});

test.describe("Application overview RBAC behaviour", () => {
  test.afterEach(async ({ page }) => {
    await page.goto(`/auth/test-login`);
  });

  test("should have a Claims tab when required roles are present", async ({
    page,
  }) => {
    const allowedRoles = [
      INTERNAL_CASEWORKER_ROLES.CLAIMS_CASEWORKER,
      INTERNAL_CASEWORKER_ROLES.CUSTOMER_SERVICE_AGENT,
      INTERNAL_CASEWORKER_ROLES.ASSURANCE,
    ];
    for (const role of allowedRoles) {
      await page.goto(`/auth/test-login?overrideRoles=${role}`);
      await page.goto(`/applications/${laaReference}/overview`);
      await expect(page.getByRole("tab", { name: "Claims" })).toBeVisible();
    }
  });

  test("should not have a Claims tab when required roles are absent", async ({
    page,
  }) => {
    const allowedRoles = [
      INTERNAL_CASEWORKER_ROLES.CLAIMS_CASEWORKER,
      INTERNAL_CASEWORKER_ROLES.CUSTOMER_SERVICE_AGENT,
      INTERNAL_CASEWORKER_ROLES.ASSURANCE,
    ];
    for (const role of Object.values(INTERNAL_CASEWORKER_ROLES)) {
      if (!allowedRoles.includes(role)) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto(`/applications/${laaReference}/overview`);
        await expect(
          page.getByRole("tab", { name: "Claims" }),
        ).not.toBeVisible();
      }
    }
  });

  test("should have a Make assessment button when required roles are present", async ({
    page,
  }) => {
    const allowedRoles = [INTERNAL_CASEWORKER_ROLES.APPLICATIONS_CASEWORKER];
    for (const role of allowedRoles) {
      await page.goto(`/auth/test-login?overrideRoles=${role}`);
      await page.goto(`/applications/${laaReference}/overview`);
      await expect(
        page.getByRole("button", {
          name: copy("pages.applicationOverview.makeAssessmentButton"),
        }),
      ).toBeVisible();
    }
  });

  test("should not have a Make assessment button when required roles are absent", async ({
    page,
  }) => {
    const allowedRoles = [INTERNAL_CASEWORKER_ROLES.APPLICATIONS_CASEWORKER];
    for (const role of Object.values(INTERNAL_CASEWORKER_ROLES)) {
      if (!allowedRoles.includes(role)) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto(`/applications/${laaReference}/overview`);
        await expect(
          page.getByRole("button", {
            name: copy("pages.applicationOverview.makeAssessmentButton"),
          }),
        ).not.toBeVisible();
      }
    }
  });
});

test.describe("Application details tab", () => {
  test("should have the overview content", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page
      .getByRole("tab", { name: overviewTabs.applicationDetails })
      .click();

    await validateHeader(page, overviewHeadings.overview, 2);
    const applicationDetailsPanel = page.locator("#application-details");
    const overviewSummaryList = applicationDetailsPanel.locator(
      ".govuk-summary-list",
      { hasText: overviewLabels.applicationType },
    );
    await expect(
      overviewSummaryList.getByText(overviewLabels.applicationType),
    ).toBeVisible();
    await expect(
      overviewSummaryList.getByText(overviewLabels.certificateType),
    ).toBeVisible();
    await expect(
      overviewSummaryList.getByText(overviewLabels.meritsApplication),
    ).toBeVisible();

    await checkAccessibility();
  });

  test("should have the proceedings content", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page
      .getByRole("tab", { name: overviewTabs.applicationDetails })
      .click();

    const applicationDetailsPanel = page.locator("#application-details");
    const inquestCard = applicationDetailsPanel
      .locator(".govuk-summary-card")
      .first();

    await expect(
      applicationDetailsPanel.getByRole("heading", {
        level: 2,
        name: overviewHeadings.proceeding,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      inquestCard.getByText(overviewLabels.clientRole),
    ).toBeVisible();
    await expect(
      inquestCard.getByText(overviewLabels.levelOfService),
    ).toBeVisible();
    await expect(
      inquestCard.getByText(overviewLabels.scopeLimitation),
    ).toBeVisible();
    await expect(inquestCard.getByText(overviewLabels.costLimit)).toBeVisible();
  });

  test("should have the uploaded evidence content", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page
      .getByRole("tab", { name: overviewTabs.applicationDetails })
      .click();

    await validateHeader(page, overviewHeadings.uploadedEvidence, 2);
    const applicationDetailsPanel = page.locator("#application-details");
    const evidenceCard = applicationDetailsPanel.locator(
      ".govuk-summary-card",
      { hasText: overviewCards.supportingEvidence },
    );
    await expect(
      evidenceCard.locator("dt", { hasText: overviewLabels.coronersLetter }),
    ).toBeVisible();
    await expect(evidenceCard.getByRole("link")).toHaveText(/.+/);
  });

  test("should have a make assessment button when application is not in protected final state", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page
      .getByRole("tab", { name: overviewTabs.applicationDetails })
      .click();

    const makeAssessmentButton = page
      .locator("#application-details")
      .getByRole("button", {
        name: copy("pages.applicationOverview.makeAssessmentButton"),
      });
    await expect(makeAssessmentButton).toBeVisible();
    await expect(makeAssessmentButton).toHaveAttribute(
      "href",
      `/applications/${laaReference}/decision`,
    );
    await makeAssessmentButton.click();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.url()).toContain(
      `/applications/${laaReference}/decision`,
    );
  });

  test("should hide make assessment button when application is in protected final state", async ({
    page,
  }) => {
    const grantedApplicationReference = "INQ-YYY-005";
    await page.goto(`/applications/${grantedApplicationReference}/overview`);

    const makeAssessmentButton = page
      .locator("#application-details")
      .getByRole("button", {
        name: copy("pages.applicationOverview.makeAssessmentButton"),
      });
    await expect(makeAssessmentButton).not.toBeVisible();
  });

  test("should open the coroners letter in the same tab", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    const evidenceCard = page.locator(".govuk-summary-card", {
      hasText: overviewCards.supportingEvidence,
    });
    const coronersLetterLink = evidenceCard.getByRole("link");

    await expect(coronersLetterLink).toHaveAttribute(
      "href",
      `/applications/${laaReference}/coroners-letter/${coronersLetterId}`,
    );
    await expect(coronersLetterLink).not.toHaveAttribute("target", "_blank");

    const responsePromise = page.waitForResponse(
      (response) =>
        response
          .url()
          .endsWith(
            `/applications/${laaReference}/coroners-letter/${coronersLetterId}`,
          ) && response.request().method() === "GET",
    );
    await coronersLetterLink.click();

    const response = await responsePromise;
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });
});

test.describe("Application people tab RBAC behaviour", () => {
  test.afterEach(async ({ page }) => {
    await page.goto(`/auth/test-login`);
  });

  test("should have a Make assessment button when viewed with correct role", async ({
    page,
  }) => {
    const allowedRoles = [INTERNAL_CASEWORKER_ROLES.APPLICATIONS_CASEWORKER];
    for (const role of allowedRoles) {
      await page.goto(`/auth/test-login?overrideRoles=${role}`);
      await page.goto(`/applications/${laaReference}/overview`);
      await page.getByRole("tab", { name: overviewTabs.people }).click();
      await expect(
        page.getByRole("button", {
          name: copy("pages.applicationOverview.makeAssessmentButton"),
        }),
      ).toBeVisible();
    }
  });

  test("should not have a Make assessment button when viewed with incorrect role", async ({
    page,
  }) => {
    const application_overview_roles =
      PERMISSION_ROLE_MAP[PERMISSIONS.VIEW_APPLICATIONS_OVERVIEW_PAGE];
    const allowedRoles = [INTERNAL_CASEWORKER_ROLES.APPLICATIONS_CASEWORKER];
    for (const role of Object.values(application_overview_roles)) {
      if (!allowedRoles.includes(role)) {
        await page.goto(`/auth/test-login?overrideRoles=${role}`);
        await page.goto(`/applications/${laaReference}/overview`);
        await page.getByRole("tab", { name: overviewTabs.people }).click();
        await expect(
          page.getByRole("button", {
            name: copy("pages.applicationOverview.makeAssessmentButton"),
          }),
        ).not.toBeVisible();
      }
    }
  });

  test("should show Change link for interested parties when application is granted with correct role", async ({
    page,
  }) => {
    const grantedlaaReference = "INQ-YYY-005";
    const role = INTERNAL_CASEWORKER_ROLES.APPLICATIONS_CASEWORKER;
    await page.goto(`/auth/test-login?overrideRoles=${role}`);
    await page.goto(`/applications/${grantedlaaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const peoplePanel = page.locator("#people");
    const interestedPartiesCard = peoplePanel
      .locator(".govuk-summary-card")
      .filter({
        has: page.locator(".govuk-summary-card__title", {
          hasText: overviewCards.interestedParties,
        }),
      });
    const changeLink = interestedPartiesCard.getByRole("link", {
      name: copy("common.change"),
    });

    await expect(changeLink).toBeVisible();
    await expect(changeLink).toHaveAttribute(
      "href",
      `/applications/${grantedlaaReference}/public-authorities`,
    );
  });

  test("should not show Change link for interested parties when application is granted with incorrect role", async ({
    page,
  }) => {
    const grantedlaaReference = "INQ-YYY-005";
    const role = INTERNAL_CASEWORKER_ROLES.CLAIMS_CASEWORKER;
    await page.goto(`/auth/test-login?overrideRoles=${role}`);
    await page.goto(`/applications/${grantedlaaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const peoplePanel = page.locator("#people");
    const interestedPartiesCard = peoplePanel
      .locator(".govuk-summary-card")
      .filter({
        has: page.locator(".govuk-summary-card__title", {
          hasText: overviewCards.interestedParties,
        }),
      });
    const changeLink = interestedPartiesCard.getByRole("link", {
      name: copy("common.change"),
    });

    await expect(changeLink).not.toBeVisible();
  });
});

test.describe("People tab", () => {
  test("should have the client content", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const peoplePanel = page.locator("#people");
    const clientCard = peoplePanel.locator(".govuk-summary-card").filter({
      has: page.locator(".govuk-summary-card__title", {
        hasText: overviewCards.client,
      }),
    });
    await expect(
      clientCard
        .locator("dt")
        .getByText(overviewLabels.address, { exact: true }),
    ).toBeVisible();
    await validateSummaryCardKeys(clientCard, [
      overviewLabels.firstName,
      overviewLabels.lastName,
      overviewLabels.lastNameAtBirth,
      overviewLabels.dateOfBirth,
      overviewLabels.nationalInsuranceNumber,
      overviewLabels.correspondenceAddress,
      overviewLabels.relationshipToDeceased,
      overviewLabels.previouslyApplied,
      overviewLabels.previousInquestReference,
    ]);
    await expect(
      clientCard.getByText("Birthname", { exact: true }),
    ).toBeVisible();
    await expect(
      clientCard.getByText("INQ-YYY-099", { exact: true }),
    ).toBeVisible();
    await expect(previousApplicationValue(clientCard)).toHaveText(
      codeLabel("previousApplicationAnswer", "YES"),
    );

    await checkAccessibility();
  });

  test("should show No and no previous reference when the client has not applied before", async ({
    page,
  }) => {
    await page.goto("/applications/INQ-YYY-003/overview");
    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const clientCard = page
      .locator("#people")
      .locator(".govuk-summary-card")
      .filter({
        has: page.locator(".govuk-summary-card__title", {
          hasText: overviewCards.client,
        }),
      });

    await expect(previousApplicationValue(clientCard)).toHaveText(
      codeLabel("previousApplicationAnswer", "NO"),
    );
    await expect(
      clientCard
        .locator("dt")
        .getByText(overviewLabels.previousInquestReference, { exact: true }),
    ).toHaveCount(0);
  });

  test("should show Don't know when the client does not know if they applied before", async ({
    page,
  }) => {
    await page.goto("/applications/INQ-YYY-013/overview");
    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const clientCard = page
      .locator("#people")
      .locator(".govuk-summary-card")
      .filter({
        has: page.locator(".govuk-summary-card__title", {
          hasText: overviewCards.client,
        }),
      });

    await expect(previousApplicationValue(clientCard)).toHaveText(
      codeLabel("previousApplicationAnswer", "DONT_KNOW"),
    );
    await expect(
      clientCard
        .locator("dt")
        .getByText(overviewLabels.previousInquestReference, { exact: true }),
    ).toHaveCount(0);
  });

  test("should have the deceased content", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const peoplePanel = page.locator("#people");
    const deceasedCard = peoplePanel.locator(".govuk-summary-card").filter({
      has: page.locator(".govuk-summary-card__title", {
        hasText: overviewCards.deceased,
      }),
    });
    await validateSummaryCardKeys(deceasedCard, [
      overviewLabels.firstName,
      overviewLabels.lastName,
      overviewLabels.dateOfDeath,
      overviewLabels.dateOfBirth,
      overviewLabels.coronersReference,
      overviewLabels.additionalInquestInfo,
    ]);
  });

  test("displays the office ID from the API", async ({ page }) => {
    await page.goto("/applications/INQ-YYY-999/overview");
    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const providerCard = page.locator("#people .govuk-summary-card").filter({
      has: page.locator(".govuk-summary-card__title", {
        hasText: overviewCards.provider,
      }),
    });
    const accountNumberRow = providerCard
      .locator(".govuk-summary-list__row")
      .filter({ hasText: overviewLabels.accountNumber });

    await expect(
      accountNumberRow.locator(".govuk-summary-list__value"),
    ).toHaveText("0KA123");
  });

  test("should have the provider content", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const peoplePanel = page.locator("#people");
    const providerCard = peoplePanel.locator(".govuk-summary-card").filter({
      has: page.locator(".govuk-summary-card__title", {
        hasText: overviewCards.provider,
      }),
    });
    await validateSummaryCardKeys(providerCard, [
      overviewLabels.firmName,
      overviewLabels.accountNumber,
      overviewLabels.officeAddress,
      overviewLabels.emailAddress,
    ]);
    const officeAddressRow = providerCard
      .locator(".govuk-summary-list__row")
      .filter({ hasText: overviewLabels.officeAddress });

    await expect(
      officeAddressRow.locator(".govuk-summary-list__value"),
    ).toContainText("Test Office Address");
    await expect(
      providerCard.getByText("testfirm@example.com", { exact: true }),
    ).toBeVisible();
  });

  test("should have the interested parties content", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const peoplePanel = page.locator("#people");
    const interestedPartiesCard = peoplePanel
      .locator(".govuk-summary-card")
      .filter({
        has: page.locator(".govuk-summary-card__title", {
          hasText: overviewCards.interestedParties,
        }),
      });

    await expect(interestedPartiesCard).toBeVisible();
    await expect(interestedPartiesCard.locator("dt").first()).toBeVisible();
  });

  test("should not show Change link for interested parties when application is not granted", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const peoplePanel = page.locator("#people");
    const interestedPartiesCard = peoplePanel
      .locator(".govuk-summary-card")
      .filter({
        has: page.locator(".govuk-summary-card__title", {
          hasText: overviewCards.interestedParties,
        }),
      });
    const changeLink = interestedPartiesCard.getByRole("link", {
      name: copy("common.change"),
    });

    await expect(changeLink).toBeHidden();
  });

  test("should show Change link for interested parties when application is granted", async ({
    page,
  }) => {
    const grantedlaaReference = "INQ-YYY-005";
    await page.goto(`/applications/${grantedlaaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const peoplePanel = page.locator("#people");
    const interestedPartiesCard = peoplePanel
      .locator(".govuk-summary-card")
      .filter({
        has: page.locator(".govuk-summary-card__title", {
          hasText: overviewCards.interestedParties,
        }),
      });
    const changeLink = interestedPartiesCard.getByRole("link", {
      name: copy("common.change"),
    });

    await expect(changeLink).toBeVisible();
    await expect(changeLink).toHaveAttribute(
      "href",
      `/applications/${grantedlaaReference}/public-authorities`,
    );
  });

  test("should have a make assessment button when application is not in protected final state", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.people }).click();

    const makeAssessmentButton = page.locator("#people").getByRole("button", {
      name: copy("pages.applicationOverview.makeAssessmentButton"),
    });
    await expect(makeAssessmentButton).toBeVisible();
    await expect(makeAssessmentButton).toHaveAttribute(
      "href",
      `/applications/${laaReference}/decision`,
    );
    await makeAssessmentButton.click();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.url()).toContain(
      `/applications/${laaReference}/decision`,
    );
  });

  test("Make assessment button is hidden when application is in protected final state", async ({
    page,
  }) => {
    const grantedApplicationReference = "INQ-YYY-005";
    await page.goto(`/applications/${grantedApplicationReference}/overview`);

    const makeAssessmentButton = page
      .locator("#application-details")
      .getByRole("button", {
        name: copy("pages.applicationOverview.makeAssessmentButton"),
      });
    await expect(makeAssessmentButton).not.toBeVisible();
  });
});

test.describe("History tab", () => {
  test("shows history event times in UK time", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: overviewTabs.history }).click();

    const row = page.locator("#history table").getByRole("row", {
      name: copy(
        "pages.applicationOverview.history.events.applicationReceived",
      ),
    });

    await expect(row.locator("td").first()).toHaveText("18 May 2026 16:49");
  });

  test("should have a history table with the correct columns", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.history }).click();

    const historyTable = page.locator("#history table");
    await expect(historyTable).toBeVisible();
    await expect(
      historyTable.getByRole("columnheader", {
        name: historyCopy.dateTimeColumn,
      }),
    ).toBeVisible();
    await expect(
      historyTable.getByRole("columnheader", { name: historyCopy.whoColumn }),
    ).toBeVisible();
    await expect(
      historyTable.getByRole("columnheader", {
        name: historyCopy.updateColumn,
      }),
    ).toBeVisible();
  });

  test("should display a long note without overflowing the page", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.history }).click();

    const historyPanel = page.locator("#history");
    const noteCell = historyPanel.getByText("A".repeat(20), { exact: false });
    await expect(noteCell).toBeVisible();

    const panelBox = await historyPanel.boundingBox();
    const cellBox = await noteCell.boundingBox();

    expect(panelBox).not.toBeNull();
    expect(cellBox).not.toBeNull();
    expect(cellBox!.width).toBeLessThanOrEqual(panelBox!.width);
  });

  test("describes application events in the update column", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.history }).click();

    const historyPanel = page.locator("#history");
    await expect(
      historyPanel.locator("strong", {
        hasText: copy(
          "pages.applicationOverview.history.events.applicationReceived",
        ),
      }),
    ).toBeVisible();
    await expect(
      historyPanel.locator("strong", {
        hasText: copy(
          "pages.applicationOverview.history.events.applicationGranted",
        ),
      }),
    ).toBeVisible();
    await expect(
      historyPanel.locator("strong", {
        hasText: copy(
          "pages.applicationOverview.history.events.caseworkerNoteAdded",
        ),
      }),
    ).toBeVisible();

    await checkAccessibility();
  });

  test("renders the claim reference as a hyperlink in a claim history event", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.history }).click();

    const historyPanel = page.locator("#history");
    await expect(historyPanel).toContainText(
      copy("pages.applicationOverview.history.events.claimReceived", {
        claimType: codeLabel("claimType", "PAYMENT_ON_ACCOUNT"),
        claimReference: "INQC-0010-0010",
      }),
    );

    const claimLink = historyPanel.getByRole("link", {
      name: "INQC-0010-0010",
    });
    await expect(claimLink).toHaveAttribute(
      "href",
      `/applications/${laaReference}/claims/INQC-0010-0010`,
    );
  });

  test("renders the rejection reason instead of the claim reference for a rejected claim", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await page.getByRole("tab", { name: overviewTabs.history }).click();

    const historyPanel = page.locator("#history");
    const rejectedClaimRow = historyPanel
      .locator("tr")
      .filter({ hasText: "Insufficient supporting information" });
    await expect(rejectedClaimRow.locator("strong")).toHaveText(
      copy("pages.applicationOverview.history.events.claimRejectedWithReason", {
        claimType: codeLabel("claimType", "FINAL_BILL"),
      }),
    );
    const rejectionReason = rejectedClaimRow.locator("p.govuk-body");
    await expect(rejectionReason).toHaveText(
      "Insufficient supporting information",
    );
    await expect(rejectionReason).toHaveCSS("margin-top", "10px");
    await expect(
      historyPanel.getByRole("link", { name: "INQC-0020-0020" }),
    ).toHaveCount(0);
  });

  test("Should display pagination component if there are multiple history pages", async ({
    page,
  }) => {
    const laaReferenceWithMultiplePagesHistory = "INQ-EVE-NTS";
    await page.goto(
      `/applications/${laaReferenceWithMultiplePagesHistory}/overview`,
    );
    await page.getByRole("tab", { name: overviewTabs.history }).click();

    const pagination = page.locator(".moj-pagination");
    await expect(pagination).toBeVisible();
    await expect(pagination).toContainText(historyCopy.paginationResults);
    await expect(
      pagination.getByRole("link", { name: historyCopy.paginationNext }),
    ).toBeVisible();
    await expect(
      pagination.getByRole("link", { name: historyCopy.paginationPrevious }),
    ).toHaveCount(0);
  });

  test("Should not display pagination component if there is only one page of history events", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: overviewTabs.history }).click();

    const pagination = page.locator(".moj-pagination");
    await expect(pagination).toHaveCount(0);
  });

  test.describe("Free note submission", () => {
    test.describe("stale note errors", () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(`/applications/${laaReference}/overview`);
        await page
          .getByRole("tab", { name: overviewTabs.history, exact: true })
          .click();
        await page
          .locator("#history")
          .getByRole("button", { name: "Add to application history" })
          .click();

        const errorSummary = page.locator(".govuk-error-summary");
        await expect(errorSummary).toContainText(
          copy("pages.applicationOverview.history.validationErrors.empty"),
        );
        await expect(
          errorSummary.getByRole("heading", {
            name: copy("common.errorSummaryTitle"),
          }),
        ).toBeVisible();
        await expect(page.locator("#note-text-error")).toHaveText(
          `${copy("common.error")}: ${copy("pages.applicationOverview.history.validationErrors.empty")}`,
        );
        await expect(
          page.getByRole("tab", { name: overviewTabs.history, exact: true }),
        ).toHaveAttribute("aria-selected", "true");
      });

      for (const tabName of [
        overviewTabs.applicationDetails,
        overviewTabs.people,
        copy("pages.applicationOverview.claims.tabLabel"),
      ]) {
        test(`clears the note error when switching to ${tabName}`, async ({
          page,
          checkAccessibility,
        }) => {
          const noteTextarea = page.locator("#note-text");
          await page
            .locator('.govuk-error-summary a[href="#note-text"]')
            .click();
          await expect(noteTextarea).toBeFocused();
          await noteTextarea.fill("Draft note retained when changing tabs");
          await expect(page.locator(".govuk-error-summary")).toBeVisible();

          await page.getByRole("tab", { name: tabName, exact: true }).click();

          await expect(page.locator(".govuk-error-summary")).toHaveCount(0);
          await checkAccessibility();

          await page
            .getByRole("tab", { name: overviewTabs.history, exact: true })
            .click();
          await expect(page.locator(".govuk-error-summary")).toHaveCount(0);
          await expect(page.locator("#note-text-error")).toHaveCount(0);
          await expect(noteTextarea).not.toHaveClass(/govuk-textarea--error/);
          await expect(noteTextarea).not.toHaveAttribute(
            "aria-describedby",
            /note-text-error/,
          );
          await expect(noteTextarea).toHaveValue(
            "Draft note retained when changing tabs",
          );
          await checkAccessibility();

          await noteTextarea.fill("");
          await page
            .locator("#history")
            .getByRole("button", { name: "Add to application history" })
            .click();
          await expect(page.locator(".govuk-error-summary")).toContainText(
            en.pages.applicationOverview.history.validationErrors.empty,
          );
          await expect(page.locator("#note-text-error")).toBeVisible();
        });
      }

      test("clears the note error when switching tabs with the keyboard", async ({
        page,
        checkAccessibility,
      }) => {
        await page
          .getByRole("tab", { name: overviewTabs.history, exact: true })
          .focus();
        await page.keyboard.press("ArrowLeft");

        await expect(
          page.getByRole("tab", { name: overviewTabs.people, exact: true }),
        ).toBeFocused();
        await expect(page.locator(".govuk-error-summary")).toHaveCount(0);
        await checkAccessibility();

        await page.keyboard.press("ArrowRight");
        await expect(page.locator("#note-text")).toBeVisible();
        await expect(page.locator("#note-text-error")).toHaveCount(0);
        await expect(page.locator(".govuk-error-summary")).toHaveCount(0);
        await checkAccessibility();
      });

      test("clears the note error when navigating tabs with browser history", async ({
        page,
        checkAccessibility,
      }) => {
        await page
          .getByRole("tab", { name: overviewTabs.people, exact: true })
          .click();
        await page.goBack();

        await expect(
          page.getByRole("tab", { name: overviewTabs.history, exact: true }),
        ).toHaveAttribute("aria-selected", "true");
        await expect(page.locator(".govuk-error-summary")).toHaveCount(0);
        await expect(page.locator("#note-text-error")).toHaveCount(0);
        await checkAccessibility();

        await page.goForward();

        await expect(
          page.getByRole("tab", { name: overviewTabs.people, exact: true }),
        ).toHaveAttribute("aria-selected", "true");
        await expect(page.locator(".govuk-error-summary")).toHaveCount(0);
        await checkAccessibility();
      });
    });

    test.describe("stale note success banners", () => {
      const noteSuccessText =
        en.pages.applicationOverview.history.noteSuccessBanner;

      test.beforeEach(async ({ page }) => {
        await page.goto(`/applications/${laaReference}/overview`);
        await page
          .getByRole("tab", { name: overviewTabs.history, exact: true })
          .click();
        await page
          .locator("#note-text")
          .fill("Note added before changing tabs");
        await page
          .locator("#history")
          .getByRole("button", { name: "Add to application history" })
          .click();

        await expect(
          page
            .locator(".govuk-notification-banner--success")
            .filter({ hasText: noteSuccessText }),
        ).toBeVisible();
        await expect(
          page.getByRole("tab", { name: overviewTabs.history, exact: true }),
        ).toHaveAttribute("aria-selected", "true");
      });

      for (const tabName of [
        overviewTabs.applicationDetails,
        overviewTabs.people,
        copy("pages.applicationOverview.claims.tabLabel"),
      ]) {
        test(`clears the note success banner when switching to ${tabName}`, async ({
          page,
          checkAccessibility,
        }) => {
          const noteSuccessBanner = page
            .locator(".govuk-notification-banner--success")
            .filter({ hasText: noteSuccessText });

          await page
            .getByRole("tab", { name: overviewTabs.history, exact: true })
            .click();
          await expect(noteSuccessBanner).toBeVisible();
          await expect(
            noteSuccessBanner.getByRole("heading", {
              name: copy("common.success"),
            }),
          ).toBeVisible();
          await page.getByRole("tab", { name: tabName, exact: true }).click();

          await expect(noteSuccessBanner).toHaveCount(0);
          await checkAccessibility();

          await page
            .getByRole("tab", { name: overviewTabs.history, exact: true })
            .click();
          await expect(noteSuccessBanner).toHaveCount(0);
          await expect(page.locator("#note-text")).toBeVisible();
          await checkAccessibility();
        });
      }

      test("clears the note success banner when switching tabs with the keyboard", async ({
        page,
        checkAccessibility,
      }) => {
        const noteSuccessBanner = page
          .locator(".govuk-notification-banner--success")
          .filter({ hasText: noteSuccessText });

        await page
          .getByRole("tab", { name: overviewTabs.history, exact: true })
          .focus();
        await page.keyboard.press("ArrowLeft");
        await expect(
          page.getByRole("tab", { name: overviewTabs.people, exact: true }),
        ).toBeFocused();
        await expect(noteSuccessBanner).toHaveCount(0);
        await checkAccessibility();

        await page.keyboard.press("ArrowRight");
        await expect(page.locator("#note-text")).toBeVisible();
        await expect(noteSuccessBanner).toHaveCount(0);
        await checkAccessibility();
      });

      test("clears the note success banner when navigating tabs with browser history", async ({
        page,
        checkAccessibility,
      }) => {
        const noteSuccessBanner = page
          .locator(".govuk-notification-banner--success")
          .filter({ hasText: noteSuccessText });

        await page
          .getByRole("tab", { name: overviewTabs.people, exact: true })
          .click();
        await page.goBack();
        await expect(
          page.getByRole("tab", { name: overviewTabs.history, exact: true }),
        ).toHaveAttribute("aria-selected", "true");
        await expect(noteSuccessBanner).toHaveCount(0);
        await checkAccessibility();

        await page.goForward();
        await expect(
          page.getByRole("tab", { name: overviewTabs.people, exact: true }),
        ).toHaveAttribute("aria-selected", "true");
        await expect(noteSuccessBanner).toHaveCount(0);
        await checkAccessibility();
      });
    });

    test("should prevent double submission of the note form", async ({
      page,
    }) => {
      await page.goto(`/applications/${laaReference}/overview`);

      await page.getByRole("tab", { name: overviewTabs.history }).click();

      const addNoteButton = page
        .locator("#history")
        .getByRole("button", { name: "Add to application history" });
      await expect(addNoteButton).toBeVisible();
      await expect(addNoteButton).toHaveAttribute(
        "data-prevent-double-click",
        "true",
      );
    });

    test("should successfully submit a plain text note", async ({ page }) => {
      await page.goto(`/applications/${laaReference}/overview`);

      await page.getByRole("tab", { name: overviewTabs.history }).click();

      const noteTextarea = page.locator("#note-text");
      await noteTextarea.fill("This is a plain text case note");

      const addNoteButton = page
        .locator("#history")
        .getByRole("button", { name: "Add to application history" });
      await addNoteButton.click();

      await page.waitForLoadState("domcontentloaded");

      await expect(page.locator(".govuk-error-summary")).not.toBeVisible();

      await expect(
        page.locator(".govuk-notification-banner--success"),
      ).toBeVisible();
    });

    test("shows a single accurate character count error when the note exceeds 10,000 characters", async ({
      page,
      checkAccessibility,
    }) => {
      await page.goto(`/applications/${laaReference}/overview`);

      await page.getByRole("tab", { name: overviewTabs.history }).click();

      const noteTextarea = page.locator("#note-text");
      await noteTextarea.fill("a".repeat(10005));

      await expect(page.locator(".govuk-character-count__status")).toHaveText(
        "You have 5 characters too many",
      );

      const addNoteButton = page
        .locator("#history")
        .getByRole("button", { name: "Add to application history" });
      await addNoteButton.click();

      await page.waitForLoadState("domcontentloaded");

      await expect(page.locator(".govuk-character-count__status")).toHaveText(
        "You have 5 characters too many",
      );
      await expect(page.locator(".govuk-character-count__status")).toHaveCount(
        1,
      );

      const errorSummary = page.locator(".govuk-error-summary");
      await expect(errorSummary).toContainText(
        copy("pages.applicationOverview.history.validationErrors.tooLong"),
      );
      await expect(
        errorSummary.getByRole("heading", {
          name: copy("common.errorSummaryTitle"),
        }),
      ).toBeVisible();
      await expect(
        errorSummary.getByRole("link", {
          name: copy(
            "pages.applicationOverview.history.validationErrors.tooLong",
          ),
        }),
      ).toHaveAttribute("href", "#note-text");
      await expect(page.locator("#note-text-error")).toHaveText(
        `${copy("common.error")}: ${copy("pages.applicationOverview.history.validationErrors.tooLong")}`,
      );

      await checkAccessibility();
    });

    test("keeps the server note error until resubmission", async ({
      page,
      checkAccessibility,
    }) => {
      await page.goto(`/applications/${laaReference}/overview`);
      await page
        .getByRole("tab", { name: overviewTabs.history, exact: true })
        .click();

      const noteTextarea = page.locator("#note-text");
      const addNoteButton = page
        .locator("#history")
        .getByRole("button", { name: "Add to application history" });

      await noteTextarea.fill("a".repeat(10005));
      await addNoteButton.click();
      await expect(page.locator("#note-text-error")).toBeVisible();

      await noteTextarea.fill("a".repeat(10000));
      await expect(page.locator(".govuk-error-summary")).toContainText(
        en.pages.applicationOverview.history.validationErrors.tooLong,
      );
      await expect(page.locator("#note-text-error")).toBeVisible();
      await expect(page.locator(".govuk-character-count__status")).toHaveText(
        "You have 0 characters remaining",
      );

      await page
        .getByRole("tab", { name: overviewTabs.people, exact: true })
        .click();
      await page
        .getByRole("tab", { name: overviewTabs.history, exact: true })
        .click();
      await expect(page.locator("#note-text-error")).toHaveCount(0);
      await expect(noteTextarea).not.toHaveClass(/govuk-textarea--error/v);
      await checkAccessibility();
    });

    test("submits a corrected multiline note at exactly 10,000 characters", async ({
      page,
      checkAccessibility,
    }) => {
      await page.goto(`/applications/${laaReference}/overview`);
      await page
        .getByRole("tab", { name: overviewTabs.history, exact: true })
        .click();

      const noteTextarea = page.locator("#note-text");
      const addNoteButton = page
        .locator("#history")
        .getByRole("button", { name: "Add to application history" });
      const noteAtLimit = `[b]&[/b]${"a".repeat(4991)}\n${"b".repeat(5000)}`;
      const noteOverLimit = `${noteAtLimit}c`;

      await noteTextarea.fill(noteOverLimit);
      await addNoteButton.click();
      await expect(page.locator("#note-text-error")).toContainText(
        en.pages.applicationOverview.history.validationErrors.tooLong,
      );
      await expect(noteTextarea).toHaveValue(noteOverLimit);
      await expect(page.locator(".govuk-character-count__status")).toHaveText(
        "You have 1 character too many",
      );
      await checkAccessibility();

      await noteTextarea.fill(noteAtLimit);
      await expect(page.locator(".govuk-character-count__status")).toHaveText(
        "You have 0 characters remaining",
      );
      await expect(page.locator("#note-text-error")).toBeVisible();
      await addNoteButton.click();

      await expect(page.locator(".govuk-error-summary")).toHaveCount(0);
      await expect(
        page.locator(".govuk-notification-banner--success"),
      ).toContainText(en.pages.applicationOverview.history.noteSuccessBanner);
      await checkAccessibility();
    });

    test("shows an error for a note containing angle brackets and keeps what was typed", async ({
      page,
      checkAccessibility,
    }) => {
      await page.goto(`/applications/${laaReference}/overview`);

      await page.getByRole("tab", { name: overviewTabs.history }).click();

      const htmlNote = '<b>bold</b> & "quoted" <em>text</em>';
      const noteTextarea = page.locator("#note-text");
      await noteTextarea.fill(htmlNote);

      const addNoteButton = page
        .locator("#history")
        .getByRole("button", { name: "Add to application history" });
      await addNoteButton.click();

      await page.waitForLoadState("domcontentloaded");

      const invalidCharactersError = copy(
        "pages.applicationOverview.history.validationErrors.invalidCharacters",
      );
      const errorSummary = page.locator(".govuk-error-summary");
      await expect(errorSummary).toContainText(invalidCharactersError);
      await expect(
        errorSummary.getByRole("link", { name: invalidCharactersError }),
      ).toHaveAttribute("href", "#note-text");
      await expect(page.locator("#note-text-error")).toHaveText(
        `${copy("common.error")}: ${invalidCharactersError}`,
      );
      await expect(page.locator("#note-text")).toHaveValue(htmlNote);
      await expect(
        page.locator(".govuk-notification-banner--success"),
      ).toHaveCount(0);
      await checkAccessibility();
    });
  });
});

test.describe("Link Items", () => {
  test("hides the link for the selected tab", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);

    await test.step("hides the link for the initially selected tab", async () => {
      await expect(page.locator("#application-details-link")).toBeHidden();
      await expect(page.locator("#history-link")).toBeVisible();
      await expect(page.locator("#people-link")).toBeVisible();
      await expect(page.locator("#claims-link")).toBeVisible();
    });

    await test.step("updates the links when another tab is selected", async () => {
      await page.getByRole("tab", { name: overviewTabs.history }).click();

      await expect(page.locator("#history-link")).toBeHidden();
      await expect(page.locator("#application-details-link")).toBeVisible();
    });
  });
});
