import { strict as assert } from "assert";
import { ConfirmProfitCostsValidator } from "#src/adaptors/presenters/applications/ConfirmProfitCosts/ConfirmProfitCosts.validator.js";
import type { ConfirmProfitCostsForm } from "#src/adaptors/presenters/applications/ConfirmProfitCosts/models/form.types.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };

const validationErrors =
  en.pages.claimAssessment.confirmProfitCosts.validationErrors;

describe("ConfirmProfitCostsValidator", () => {
  let validator: ConfirmProfitCostsValidator;

  const buildForm = (
    overrides: Partial<ConfirmProfitCostsForm> = {},
  ): ConfirmProfitCostsForm => ({
    "net-total": "",
    "gross-total": "",
    "zero-vat-total": "",
    ...overrides,
  });

  beforeEach(() => {
    validator = new ConfirmProfitCostsValidator();
  });

  it("returns no errors when the net and gross totals are valid", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "300", "gross-total": "360" }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns no errors when only the zero VAT total is valid", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "zero-vat-total": "0" }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns a field error when the zero VAT total exceeds 35 characters", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "zero-vat-total": "0".repeat(36) }),
    );

    assert.deepStrictEqual(errors, {
      zeroVatTotal: {
        text: "Total for profit costs charged at 0% VAT must be 35 characters or fewer",
      },
    });
  });

  it("returns a field error when the net total exceeds 35 characters", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "0".repeat(36), "gross-total": "1" }),
    );

    assert.deepStrictEqual(errors, {
      netTotal: {
        text: "Net total for profit costs excluding VAT must be 35 characters or fewer",
      },
    });
  });

  it("returns a field error when the gross total exceeds 35 characters", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({
        "net-total": "0",
        "gross-total": "0".repeat(35) + "1",
      }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: {
        text: "Gross total for profit costs including VAT must be 35 characters or fewer",
      },
    });
  });

  it("returns a field error when the net total is not a valid number", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "abc", "gross-total": "360" }),
    );

    assert.deepStrictEqual(errors, {
      netTotal: { text: validationErrors.netFormat },
    });
  });

  it("returns a field error when the gross total has 3 or more decimal places", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "300", "gross-total": "360.123" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossFormat },
    });
  });

  it("returns a field error when the zero VAT total is not a valid number", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "zero-vat-total": "300.999" }),
    );

    assert.deepStrictEqual(errors, {
      zeroVatTotal: { text: validationErrors.zeroVatFormat },
    });
  });

  it("returns a required error on all 3 fields when all 3 totals are empty", () => {
    const errors = validator.validateConfirmProfitCostsForm(buildForm());

    assert.deepStrictEqual(errors, {
      netTotal: { text: validationErrors.totalRequired },
      grossTotal: { text: validationErrors.totalRequired },
      zeroVatTotal: { text: validationErrors.totalRequired },
    });
  });

  it("returns an error on the net total when only the gross total is filled in", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "gross-total": "360" }),
    );

    assert.deepStrictEqual(errors, {
      netTotal: { text: validationErrors.netMissing },
    });
  });

  it("returns an error on the gross total when only the net total is filled in", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "300" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossMissing },
    });
  });

  it("returns a conflict error on all 3 fields when 0% and 20% VAT totals are both filled in", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({
        "net-total": "300",
        "gross-total": "360",
        "zero-vat-total": "100",
      }),
    );

    assert.deepStrictEqual(errors, {
      netTotal: { text: validationErrors.vatConflict },
      grossTotal: { text: validationErrors.vatConflict },
      zeroVatTotal: { text: validationErrors.vatConflict },
    });
  });

  it("returns an error on the gross total when the net total is greater than the gross total", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "400", "gross-total": "360" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossLessThanNet },
    });
  });

  it("returns an error on the gross total when the gross total equals the net total", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "300", "gross-total": "300" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossLessThanNet },
    });
  });

  it("returns an error on the gross total when the gross total is 0 and the net total is positive", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "10", "gross-total": "0" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossLessThanNet },
    });
  });

  it("allows a nil bill where the net and gross totals are both 0", () => {
    const errors = validator.validateConfirmProfitCostsForm(
      buildForm({ "net-total": "0", "gross-total": "0" }),
    );

    assert.deepStrictEqual(errors, {});
  });
});
