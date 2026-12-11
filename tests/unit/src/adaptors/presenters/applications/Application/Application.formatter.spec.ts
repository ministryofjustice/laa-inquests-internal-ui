import { strict as assert } from "assert";
import {
  getCorrespondenceDisplay,
  getHomeAddressDisplay,
} from "#src/adaptors/presenters/applications/Application/Application.formatter.js";
import { initializeI18nextSync } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import type { Application } from "#src/adaptors/models/application.types.js";
import { copy } from "#tests/unit/helpers/copy.js";

const buildApplication = (client: Record<string, unknown>): Application =>
  ({ laaReference: "INQ-001", client }) as unknown as Application;

describe("Application formatter", () => {
  before(() => {
    initializeI18nextSync();
  });

  describe("getHomeAddressDisplay", () => {
    it("says there is no fixed abode when the client has none", () => {
      const application = buildApplication({ hasNoFixedAbode: true });

      assert.equal(
        getHomeAddressDisplay(application),
        copy("pages.applicationOverview.address.noFixedAbode"),
      );
    });

    it("says the address was not provided when there is no home address", () => {
      const application = buildApplication({ hasNoFixedAbode: false });

      assert.equal(
        getHomeAddressDisplay(application),
        copy("pages.applicationOverview.address.notProvided"),
      );
    });
  });

  describe("getCorrespondenceDisplay", () => {
    it("uses the provider office address when the provider address is the source", () => {
      const application = buildApplication({
        correspondenceAddressSource: "USE_PROVIDER_ADDRESS",
      });

      assert.equal(
        getCorrespondenceDisplay(application, "Home")
          .clientCorrespondenceAddressDisplay,
        copy("pages.applicationOverview.address.providerOfficeAddress"),
      );
    });

    it("says the address was not provided when a specified address is missing", () => {
      const application = buildApplication({
        correspondenceAddressSource: "USE_SPECIFIED_ADDRESS",
      });

      assert.equal(
        getCorrespondenceDisplay(application, "Home")
          .clientCorrespondenceAddressDisplay,
        copy("pages.applicationOverview.address.notProvided"),
      );
    });

    it("says the address was not provided when the source is unknown and no address is held", () => {
      const application = buildApplication({
        correspondenceAddressSource: "SOMETHING_ELSE",
      });

      assert.equal(
        getCorrespondenceDisplay(application, "Home")
          .clientCorrespondenceAddressDisplay,
        copy("pages.applicationOverview.address.notProvided"),
      );
    });
  });
});
