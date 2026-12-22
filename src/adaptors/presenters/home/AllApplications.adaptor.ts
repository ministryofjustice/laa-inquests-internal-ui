import type { Request, Response } from "express";
import type { ApplicationSummary } from "#src/adaptors/models/application.types.js";
import type { SessionHelper } from "#src/infrastructure/express/session/SessionHelper.js";
import { formatDateTime } from "#src/utils/dateFormatter.js";
import { labelForCode } from "#src/adaptors/presenters/utils/codeLabel.js";
import { PLACEHOLDER_VALUE } from "#src/infrastructure/locales/constants.js";
import type { BuildApplicationsListViewUseCase } from "#src/use-cases/home/BuildApplicationsListView.useCase.js";

interface HomeApplicationRow {
  laaReference: string;
  laaReferenceUrl?: string;
  createdDate: string;
  createdDateISO: string;
  status: string;
  decision: string;
}

interface TableCell {
  text?: string;
  href?: string;
  attributes?: Record<string, string>;
}

export class AllApplicationsAdaptor {
  private readonly buildApplicationsListViewUseCase: BuildApplicationsListViewUseCase;
  private readonly sessionHelper: SessionHelper;

  constructor(
    sessionHelper: SessionHelper,
    buildApplicationsListViewUseCase: BuildApplicationsListViewUseCase,
  ) {
    this.buildApplicationsListViewUseCase = buildApplicationsListViewUseCase;
    this.sessionHelper = sessionHelper;
  }

  async renderHomePage(req: Request, res: Response): Promise<void> {
    this.sessionHelper.clearSessionData(req, "decision");
    const applicationsListResult =
      await this.buildApplicationsListViewUseCase.execute({
        accessToken: req.session.user?.accessToken,
      });

    res.render("non-production/all-applications", {
      tableRows: sortApplicationsByCreatedAtDesc(
        applicationsListResult.data.applications,
      )
        .map(mapApplicationForHomeRow)
        .map((application): TableCell[] => [
          { text: application.laaReference, href: application.laaReferenceUrl },
          {
            text: application.createdDate,
            attributes: { "data-sort-value": application.createdDateISO },
          },
          { text: application.status },
          { text: application.decision },
        ]),
    });
  }
}

function mapApplicationForHomeRow(
  application: ApplicationSummary,
): HomeApplicationRow {
  return {
    laaReference: application.laaReference ?? "null",
    laaReferenceUrl: `/applications/${encodeURIComponent(application.laaReference ?? "null")}/overview`,
    createdDate: formatDateTime(application.createdAt),
    createdDateISO: application.createdAt,
    status: formatStatus(application.status),
    decision: formatDisplayValue(application.overallDecision),
  };
}

function sortApplicationsByCreatedAtDesc(
  applications: ApplicationSummary[],
): ApplicationSummary[] {
  return [...applications].sort(
    (first, second) =>
      getTimestamp(second.createdAt) - getTimestamp(first.createdAt),
  );
}

function getTimestamp(dateString: string): number {
  const timestamp = Date.parse(dateString);

  if (Number.isNaN(timestamp)) {
    return Number.NEGATIVE_INFINITY;
  }

  return timestamp;
}

function formatStatus(status: string | null): string {
  if (!status) {
    return PLACEHOLDER_VALUE;
  }

  const label = labelForCode("applicationStatus", status);
  return label === status ? formatDisplayValue(status) : label;
}

function formatDisplayValue(value: string | null): string {
  if (!value) {
    return PLACEHOLDER_VALUE;
  }

  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}
