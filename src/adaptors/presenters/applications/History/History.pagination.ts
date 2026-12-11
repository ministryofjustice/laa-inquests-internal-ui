import { HISTORY_ITEMS_PER_PAGE } from "#src/infrastructure/locales/constants.js";
import { t } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";

type HistoryRow = Array<{ text?: string; html?: string }>;

type HistoryPaginationItem =
  | {
      text: string;
      href: string;
      selected: boolean;
    }
  | { ellipsis: boolean };

interface HistoryPaginationLink {
  text: string;
  href: string;
}

interface HistoryPaginationResults {
  count: number;
  from: number;
  to: number;
  text: string;
}

export interface HistoryPagination {
  currentPage: number;
  totalPages: number;
  items: HistoryPaginationItem[];
  previous?: HistoryPaginationLink;
  next?: HistoryPaginationLink;
  results?: HistoryPaginationResults;
}

export interface HistoryView {
  historyRows: HistoryRow[];
  historyPagination: HistoryPagination;
  historyError: boolean;
}

export function buildHistoryPagination(
  historyRows: HistoryRow[],
  requestedPage: unknown,
): Pick<HistoryView, "historyRows" | "historyPagination"> {
  const totalPages = Math.ceil(historyRows.length / HISTORY_ITEMS_PER_PAGE);

  const parsedRequestedPage =
    typeof requestedPage === "string" ? parseInt(requestedPage, 10) : 1;
  const currentPage =
    parsedRequestedPage > 1
      ? parsedRequestedPage > totalPages
        ? totalPages
        : parsedRequestedPage
      : 1;

  const visibleHistoryRows = historyRows.slice(
    HISTORY_ITEMS_PER_PAGE * (currentPage - 1),
    HISTORY_ITEMS_PER_PAGE * currentPage,
  );

  const items = buildHistoryPaginationItems(totalPages, currentPage);

  const previousPageLink =
    currentPage > 1
      ? buildHistoryPaginationLink(
          currentPage - 1,
          t("pages.applicationOverview.history.paginationPrevious"),
        )
      : undefined;
  const nextPageLink =
    currentPage < totalPages
      ? buildHistoryPaginationLink(
          currentPage + 1,
          t("pages.applicationOverview.history.paginationNext"),
        )
      : undefined;

  const results: HistoryPaginationResults = {
    count: historyRows.length,
    from: HISTORY_ITEMS_PER_PAGE * (currentPage - 1) + 1,
    to: Math.min(HISTORY_ITEMS_PER_PAGE * currentPage, historyRows.length),
    text: t("pages.applicationOverview.history.paginationResults"),
  };

  return {
    historyRows: visibleHistoryRows,
    historyPagination: {
      currentPage,
      totalPages,
      items,
      previous: previousPageLink,
      next: nextPageLink,
      results,
    },
  };
}

function buildHistoryPaginationLink(
  page: number,
  text: string,
): HistoryPaginationLink {
  return {
    text,
    href: `?currentHistoryPage=${page}#history`,
  };
}

function buildHistoryPaginationItems(
  totalPages: number,
  currentPage: number,
): HistoryPaginationItem[] {
  const pagesToList = [
    ...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages]),
  ]
    .filter((page) => page > 0 && page <= totalPages)
    .sort((a, b) => a - b);
  const items: HistoryPaginationItem[] = [];
  let previousPage: number | null = null;

  for (const page of pagesToList) {
    if (previousPage !== null && page - previousPage === 2) {
      const numericallyPrecedingPage = page - 1;
      items.push({
        text: `${numericallyPrecedingPage}`,
        href: `?currentHistoryPage=${numericallyPrecedingPage}#history`,
        selected: numericallyPrecedingPage === currentPage,
      });
    } else if (previousPage !== null && page - previousPage > 2) {
      items.push({ ellipsis: true });
    }
    items.push({
      text: `${page}`,
      href: `?currentHistoryPage=${page}#history`,
      selected: page === currentPage,
    });
    previousPage = page;
  }

  return items;
}
