import { strict as assert } from "assert";
import {
  labelForCode,
  refusalReasonLabel,
} from "#src/adaptors/presenters/utils/codeLabel.js";
import { initializeI18nextSync } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import { copy } from "#tests/unit/helpers/copy.js";

describe("codeLabel", () => {
  before(() => {
    initializeI18nextSync();
  });

  describe("labelForCode", () => {
    it("returns the label for a known code", () => {
      assert.equal(
        labelForCode("claimType", "FINAL_BILL"),
        copy("common.codes.claimType.FINAL_BILL"),
      );
    });

    it("returns the code unchanged when there is no label for it", () => {
      assert.equal(labelForCode("claimType", "SOMETHING_NEW"), "SOMETHING_NEW");
    });

    it("does not treat inherited object properties as labels", () => {
      assert.equal(labelForCode("claimType", "constructor"), "constructor");
      assert.equal(labelForCode("claimType", "toString"), "toString");
    });
  });

  describe("refusalReasonLabel", () => {
    it("returns the radio label for a reason code used by the decision form", () => {
      assert.equal(
        refusalReasonLabel("not-in-scope"),
        copy("pages.decision.justification.radio.notInScope"),
      );
    });

    it("returns the same label for the reason code used in history events", () => {
      assert.equal(
        refusalReasonLabel("INSUFFICIENT_INFORMATION"),
        copy("pages.decision.justification.radio.insufficientInformation"),
      );
    });

    it("returns the code unchanged when the reason is not recognised", () => {
      assert.equal(refusalReasonLabel("unknown-reason"), "unknown-reason");
    });
  });
});
