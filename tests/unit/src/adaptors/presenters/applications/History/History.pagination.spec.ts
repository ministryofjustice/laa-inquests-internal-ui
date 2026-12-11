import { strict as assert } from "assert";
import { buildHistoryPagination } from "#src/adaptors/presenters/applications/History/History.pagination.js";
import { initializeI18nextSync } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import { copy } from "#tests/unit/helpers/copy.js";

function createHistoryRows(count: number): Array<Array<{ text: string }>> {
  return Array.from({ length: count }, (_, index) => [
    { text: `History event ${index + 1}` },
  ]);
}

describe("History pagination", () => {
  before(() => {
    initializeI18nextSync();
  });

  describe("page metadata", () => {
    it("calculates the total number of pages", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(25),
        undefined,
      );

      assert.equal(historyPagination.totalPages, 3);
    });

    it("returns one page when all history rows fit on a single page", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(5),
        undefined,
      );

      assert.equal(historyPagination.totalPages, 1);
    });

    it("defaults to the first page when opening history tab for the first time", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(11),
        undefined,
      );

      assert.equal(historyPagination.currentPage, 1);
      assert.deepStrictEqual(historyPagination.items, [
        {
          text: "1",
          href: "?currentHistoryPage=1#history",
          selected: true,
        },
        {
          text: "2",
          href: "?currentHistoryPage=2#history",
          selected: false,
        },
      ]);
    });

    it("returns currentPage as the first page when requested page is not a number", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(11),
        "not-a-number",
      );

      assert.equal(historyPagination.currentPage, 1);
    });

    it("returns currentPage as the last page when requested page is greater than total pages", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(11),
        "3",
      );

      assert.equal(historyPagination.currentPage, 2);
    });

    it("returns currentPage as the first page when requested page is less than 1", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(11),
        "-2",
      );

      assert.equal(historyPagination.currentPage, 1);
    });
  });

  describe("visible history rows", () => {
    it("returns at most ten rows for the selected page", () => {
      const { historyRows } = buildHistoryPagination(
        createHistoryRows(25),
        "1",
      );

      assert.equal(historyRows.length, 10);
      assert.deepStrictEqual(historyRows, createHistoryRows(10));
    });

    it("returns the rows for the requested middle page", () => {
      const { historyRows, historyPagination } = buildHistoryPagination(
        createHistoryRows(25),
        "2",
      );

      assert.deepStrictEqual(historyRows, createHistoryRows(25).slice(10, 20));
      assert.equal(historyPagination.currentPage, 2);
      assert.equal(historyPagination.totalPages, 3);
    });

    it("returns the remaining rows for the final page", () => {
      const { historyRows, historyPagination } = buildHistoryPagination(
        createHistoryRows(25),
        "3",
      );

      assert.deepStrictEqual(historyRows, createHistoryRows(25).slice(20));
      assert.equal(historyPagination.currentPage, 3);
    });
  });

  describe("previous and next links", () => {
    it("provides a next link but no previous link on the first page", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(25),
        "1",
      );

      assert.deepStrictEqual(historyPagination.next, {
        text: copy("pages.applicationOverview.history.paginationNext"),
        href: "?currentHistoryPage=2#history",
      });
      assert.equal(historyPagination.previous, undefined);
    });

    it("provides a previous link but no next link on the last page", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(25),
        "3",
      );

      assert.deepStrictEqual(historyPagination.previous, {
        text: copy("pages.applicationOverview.history.paginationPrevious"),
        href: "?currentHistoryPage=2#history",
      });
      assert.equal(historyPagination.next, undefined);
    });
  });

  describe("results", () => {
    it("returns the correct results for the first page", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(25),
        "1",
      );

      assert.deepStrictEqual(historyPagination.results, {
        count: 25,
        from: 1,
        to: 10,
        text: copy("pages.applicationOverview.history.paginationResults"),
      });
    });

    it("returns the correct results for the second page", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(25),
        "2",
      );

      assert.deepStrictEqual(historyPagination.results, {
        count: 25,
        from: 11,
        to: 20,
        text: copy("pages.applicationOverview.history.paginationResults"),
      });
    });

    it("returns the correct results for the last page", () => {
      const { historyPagination } = buildHistoryPagination(
        createHistoryRows(25),
        "3",
      );

      assert.deepStrictEqual(historyPagination.results, {
        count: 25,
        from: 21,
        to: 25,
        text: copy("pages.applicationOverview.history.paginationResults"),
      });
    });
  });
});
