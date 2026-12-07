import { HISTORY_ITEMS_PER_PAGE } from "#src/infrastructure/locales/constants.js";

type HistoryRow = Array<{ text?: string; html?: string }>;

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
  items: Array<{
    text: string;
    href: string;
    selected: boolean;
  }|{ellipsis: boolean}>;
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
  const currentPage =
    typeof requestedPage === "string" ? parseInt(requestedPage, 10) || 1 : 1;

  const visibleHistoryRows = historyRows.slice(
    HISTORY_ITEMS_PER_PAGE * (currentPage - 1),
    HISTORY_ITEMS_PER_PAGE * currentPage,
  );

  const totalPages = Math.ceil(historyRows.length / HISTORY_ITEMS_PER_PAGE);

  const items = buildHistoryPaginationItems(totalPages, currentPage)

  const previousPageLink =
    currentPage > 1
      ? buildHistoryPaginationLink(currentPage - 1, "Previous")
      : undefined;
  const nextPageLink =
    currentPage < totalPages
      ? buildHistoryPaginationLink(currentPage + 1, "Next")
      : undefined;

  const results: HistoryPaginationResults = {
    count: historyRows.length,
    from: HISTORY_ITEMS_PER_PAGE * (currentPage - 1) + 1,
    to: Math.min(HISTORY_ITEMS_PER_PAGE * currentPage, historyRows.length),
    text: "results",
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
): Array<{ text: string; href: string; selected: boolean }|{ ellipsis: boolean}> {
  const pagesToList = new Array(...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])).filter(
    page => page > 0 && page <= totalPages
  ).sort()
  const items = []
  let previousPage = 0
  for (const page of pagesToList) {
    if (page - previousPage == 2) {
      const numericallyPrecedingPage = page - 1
        items.push(
          {
            text: (numericallyPrecedingPage).toString(),
            href: `?currentHistoryPage=${numericallyPrecedingPage}#history`,
            selected: numericallyPrecedingPage === currentPage,
          }
        )
      } else if (page - previousPage > 2) {
        items.push(
          {ellipsis: true}
        )
      }
    items.push(
      {
        text: page.toString(),
        href: `?currentHistoryPage=${page}#history`,
        selected: page === currentPage,
      }
    )
    previousPage = page
  }

  return items
}
