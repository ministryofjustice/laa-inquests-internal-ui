import { codeLabel } from "../../utils/copy.js";
import type { Page } from "@playwright/test";
import { test, expect } from "../../fixtures/index.js";
import { validateHeader } from "../../utils/govuk-validators.js";

test.describe("Claims tab", () => {
  test("should show the Claims tab", async ({ page }) => {
    const laaReference = "INQ-YYY-005";
    await page.goto(`/applications/${laaReference}/overview`);
    await page.waitForLoadState("domcontentloaded");

    await expect(page.getByRole("tab", { name: "Claims" })).toBeVisible();
  });
});

test.describe("Claims tab - with claims", () => {
  const laaReference = "INQ-YYY-005";

  test("should show the total section", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    const claimsPanel = page.locator("#claims");

    await validateHeader(page, "Total", 2);
    await expect(
      claimsPanel.locator("p", { hasText: "Substantive certificate:" }),
    ).toContainText("£10,000");
    await expect(
      claimsPanel.locator("p", { hasText: "Total remaining:" }),
    ).toContainText("£8,000");
    await checkAccessibility();
  });

  test("should show the claims to be assessed table", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    const claimsPanel = page.locator("#claims");
    await expect(
      claimsPanel.getByRole("heading", {
        level: 2,
        name: "Claims to be assessed",
      }),
    ).toBeVisible();

    const table = claimsPanel.locator("table", {
      has: page.locator(
        `a[href="/applications/${laaReference}/claims/INQC-0010-0010"]`,
      ),
    });

    const headers = table.locator("thead th");
    await expect(headers).toHaveText([
      "Claim reference",
      "Date",
      "Type of claim",
      "Total amount",
      "Status",
    ]);

    const row = table.locator("tbody tr", {
      has: page.locator(
        `a[href="/applications/${laaReference}/claims/INQC-0010-0010"]`,
      ),
    });
    await expect(row).toContainText("10 August 2026");
    await expect(row).toContainText("£1,200");
    await expect(row).toContainText(codeLabel("claimStatus", "SUBMITTED"));
    await expect(row).toContainText(
      codeLabel("claimType", "PAYMENT_ON_ACCOUNT"),
    );
    await expect(row.locator("td")).toHaveText([
      "INQC-0010-0010",
      "10 August 2026",
      codeLabel("claimType", "PAYMENT_ON_ACCOUNT"),
      "£1,200",
      codeLabel("claimStatus", "SUBMITTED"),
    ]);
    const statusTag = row.locator("td").nth(4).locator(".govuk-tag");
    await expect(statusTag).toHaveCount(1);
    await expect(statusTag).toHaveText(codeLabel("claimStatus", "SUBMITTED"));
    await expect(statusTag).toHaveClass("govuk-tag govuk-tag--blue");
    await expect(
      row.getByRole("link", { name: "INQC-0010-0010" }),
    ).toHaveAttribute(
      "href",
      `/applications/${laaReference}/claims/INQC-0010-0010`,
    );
    await checkAccessibility();
  });

  test("should show the assessed claims table", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    const claimsPanel = page.locator("#claims");
    await expect(
      claimsPanel.getByRole("heading", {
        level: 2,
        name: "Assessed claims",
      }),
    ).toBeVisible();

    const table = claimsPanel.locator("table", {
      has: page.locator(
        `a[href="/applications/${laaReference}/claims/INQC-0020-0020"]`,
      ),
    });

    const headers = table.locator("thead th");
    await expect(headers).toHaveText([
      "Claim reference",
      "Date",
      "Type of claim",
      "Total amount",
      "Status",
    ]);

    const row = table.locator("tbody tr").first();
    await expect(row).toContainText("01 July 2026");
    await expect(row).toContainText("£2,000");
    await expect(row).toContainText(codeLabel("claimStatus", "PAY_IN_FULL"));
    await expect(row).toContainText(
      codeLabel("claimType", "PAYMENT_ON_ACCOUNT"),
    );
    await expect(row.locator("td")).toHaveText([
      "INQC-0020-0020",
      "01 July 2026",
      codeLabel("claimType", "PAYMENT_ON_ACCOUNT"),
      "£2,000",
      codeLabel("claimStatus", "PAY_IN_FULL"),
    ]);
    const statusTag = row.locator("td").nth(4).locator(".govuk-tag");
    await expect(statusTag).toHaveCount(1);
    await expect(statusTag).toHaveText(codeLabel("claimStatus", "PAY_IN_FULL"));
    await expect(statusTag).toHaveClass("govuk-tag govuk-tag--green");
    await expect(
      row.getByRole("link", { name: "INQC-0020-0020" }),
    ).toHaveAttribute(
      "href",
      `/applications/${laaReference}/claims/INQC-0020-0020`,
    );
    await checkAccessibility();
  });

  test("shows a red Rejected tag in the final column for a rejected claim", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    const row = page.locator("#claims tbody tr", {
      has: page.getByRole("link", { name: "INQC-0017-0017", exact: true }),
    });
    await expect(row.locator("td")).toHaveText([
      "INQC-0017-0017",
      "01 June 2026",
      codeLabel("claimType", "PAYMENT_ON_ACCOUNT"),
      "£1,200",
      codeLabel("claimStatus", "REJECTED"),
    ]);

    const statusTag = row.locator("td").nth(4).locator(".govuk-tag");
    await expect(statusTag).toHaveCount(1);
    await expect(statusTag).toHaveText(codeLabel("claimStatus", "REJECTED"));
    await expect(statusTag).toHaveClass("govuk-tag govuk-tag--red");
    await expect(
      row.getByRole("link", { name: "INQC-0017-0017" }),
    ).toHaveAttribute(
      "href",
      `/applications/${laaReference}/claims/INQC-0017-0017`,
    );
    await checkAccessibility();
  });
});

test.describe("Claims tab - empty state", () => {
  const laaReference = "INQ-YYY-007";

  test("should show the no claims message and no tables", async ({ page }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    const claimsPanel = page.locator("#claims");
    await expect(claimsPanel).toContainText(
      "There are no claims associated with this application yet.",
    );
    await expect(claimsPanel.locator("table")).toHaveCount(0);
  });
});

test.describe("Claims tab - only claims to be assessed", () => {
  const laaReference = "INQ-YYY-006";

  test("should show the to be assessed table and hide the assessed table", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    const claimsPanel = page.locator("#claims");
    await expect(
      claimsPanel.getByRole("heading", {
        level: 2,
        name: "Claims to be assessed",
      }),
    ).toBeVisible();
    await expect(
      claimsPanel.getByRole("heading", { level: 2, name: "Assessed claims" }),
    ).toHaveCount(0);
    await expect(claimsPanel.locator("table")).toHaveCount(1);
  });
});

test.describe("Claims tab - only assessed claims", () => {
  const laaReference = "INQ-YYY-008";

  test("should show the assessed table and hide the to be assessed table", async ({
    page,
  }) => {
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    const claimsPanel = page.locator("#claims");
    await expect(
      claimsPanel.getByRole("heading", { level: 2, name: "Assessed claims" }),
    ).toBeVisible();
    await expect(
      claimsPanel.getByRole("heading", {
        level: 2,
        name: "Claims to be assessed",
      }),
    ).toHaveCount(0);
    await expect(claimsPanel.locator("table")).toHaveCount(1);
  });
});

test.describe("Claims - upstream failure", () => {
  const laaReference = "INQ-YYY-998";

  test("shows the generic error page", async ({ page }) => {
    const response = await page.goto(`/applications/${laaReference}/overview`);

    expect(response?.status()).toBe(500);
    await expect(page.getByRole("heading", { name: "500" })).toBeVisible();
  });
});

test.describe("Claims tab - reflow at increased zoom", () => {
  const laaReference = "INQ-YYY-005";
  const columnLabels = [
    "Claim reference",
    "Date",
    "Type of claim",
    "Total amount",
    "Status",
  ];

  const getFirstRowCells = (page: Page) =>
    page
      .locator("#claims table")
      .first()
      .locator("tbody tr")
      .first()
      .locator("td");

  const expectClaimsTablesWithinPage = async (page: Page) => {
    const pageWidths = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(pageWidths.scrollWidth).toBeLessThanOrEqual(pageWidths.clientWidth);

    const panelBox = await page.locator("#claims").boundingBox();
    for (const table of await page.locator("#claims table").all()) {
      const tableBox = await table.boundingBox();
      expect(tableBox!.width).toBeLessThanOrEqual(panelBox!.width);
    }
  };

  // Equivalent CSS viewport widths for 200%, 250% and 400% zoom on a 1280px screen.
  for (const width of [640, 512, 320]) {
    test(`should stack the claims table rows at ${width}px wide`, async ({
      page,
      checkAccessibility,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/applications/${laaReference}/overview`);

      await expectClaimsTablesWithinPage(page);

      const cells = getFirstRowCells(page);
      const cellLabels = await cells.evaluateAll((elements) =>
        elements.map((element) =>
          getComputedStyle(element, "::before").content.replaceAll('"', ""),
        ),
      );
      expect(cellLabels).toEqual(columnLabels);

      const firstCellBox = await cells.nth(0).boundingBox();
      const secondCellBox = await cells.nth(1).boundingBox();
      expect(secondCellBox!.x).toBe(firstCellBox!.x);
      expect(secondCellBox!.y).toBeGreaterThan(firstCellBox!.y);

      await checkAccessibility();
    });
  }

  test("should keep the claims tables within the page at 800px wide", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    await expectClaimsTablesWithinPage(page);
  });

  test("should show the claims tables as columns at full width", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/applications/${laaReference}/overview`);
    await page.getByRole("tab", { name: "Claims" }).click();

    await expectClaimsTablesWithinPage(page);
    await expect(
      page.locator("#claims table").first().locator("thead th"),
    ).toHaveText(columnLabels);

    const cells = getFirstRowCells(page);
    const firstCellBox = await cells.nth(0).boundingBox();
    const secondCellBox = await cells.nth(1).boundingBox();
    expect(secondCellBox!.y).toBe(firstCellBox!.y);
    expect(secondCellBox!.x).toBeGreaterThan(firstCellBox!.x);
  });
});
