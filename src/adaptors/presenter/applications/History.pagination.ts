import { HISTORY_ITEMS_PER_PAGE } from "#src/infrastructure/locales/constants.js";

type HistoryRow = Array<{ text?: string; html?: string }>;

interface HistoryPaginationLink {
  text: string;
  href: string;
}

export interface HistoryPagination {
  currentPage: number;
  totalPages: number;
  items: Array<{
    text: string;
    href: string;
    selected: boolean;
  }>;
  previous?: HistoryPaginationLink;
  next?: HistoryPaginationLink;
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

  const items = Array.from({ length: totalPages }, (_, index) => {
    const page = index + 1;
    return {
      text: page.toString(),
      href: `?currentHistoryPage=${page}#history`,
      selected: page === currentPage,
    };
  });

  const previousPageLink =
    currentPage > 1 ? buildHistoryPaginationLink(currentPage - 1) : undefined;
  const nextPageLink =
    currentPage < totalPages
      ? buildHistoryPaginationLink(currentPage + 1)
      : undefined;

  return {
    historyRows: visibleHistoryRows,
    historyPagination: {
      currentPage,
      totalPages,
      items,
      previous: previousPageLink,
      next: nextPageLink,
    },
  };
}

function buildHistoryPaginationLink(page: number): HistoryPaginationLink {
  return {
    text: page.toString(),
    href: `?currentHistoryPage=${page}#history`,
  };
}
