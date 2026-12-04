import nunjucks from "nunjucks";
import path from "node:path";
import type { Application } from "express";
import { getLatestBuildFile } from "#src/infrastructure/build/getBuildInfo.js";
import { nunjucksT } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import {
  MAX_DATE_DAY_LENGTH,
  MAX_DATE_MONTH_LENGTH,
  MAX_DATE_YEAR_LENGTH,
} from "#src/infrastructure/locales/constants.js";

// Sets up Nunjucks as the template engine
export const setupNunjucks = (app: Application): void => {
  // Set asset path in locals
  const { locals } = app;
  locals.asset_path = "/assets/";

  // Retrieves the latest build file for the given prefix and extension.
  locals.getAsset = (prefix: string, ext: string): string => {
    const directory =
      ext === "js" || ext === "min.js" ? "public/js" : "public/css";
    return getLatestBuildFile(directory, prefix, ext);
  };

  // Tell Nunjucks where to look for njk files
  const nunjucksEnv = nunjucks.configure(
    [
      path.join(path.resolve(), "src/views"), // Main views directory
      "node_modules/govuk-frontend/dist", // GOV.UK Frontend templates
      "node_modules/govuk-frontend/dist/components/", // GOV.UK components
      "node_modules/@ministryofjustice/frontend", // MoJ Design System components
    ],
    {
      autoescape: true, // Enable auto escaping to prevent XSS attacks
      express: app, // Bind Nunjucks to the Express app instance
      watch: true, // Watch for changes in template files during development
    },
  );

  // Add global variables
  nunjucksEnv.addGlobal("t", nunjucksT);
  nunjucksEnv.addGlobal("maxDateDayLength", MAX_DATE_DAY_LENGTH);
  nunjucksEnv.addGlobal("maxDateMonthLength", MAX_DATE_MONTH_LENGTH);
  nunjucksEnv.addGlobal("maxDateYearLength", MAX_DATE_YEAR_LENGTH);
};
