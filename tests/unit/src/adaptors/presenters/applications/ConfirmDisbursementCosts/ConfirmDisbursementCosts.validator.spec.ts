import { strict as assert } from "assert";
import { ConfirmDisbursementCostsValidator } from "#src/adaptors/presenters/applications/ConfirmDisbursementCosts/ConfirmDisbursementCosts.validator.js";
import type { ConfirmDisbursementCostsForm } from "#src/adaptors/presenters/applications/ConfirmDisbursementCosts/models/form.types.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };

const validationErrors =
  en.pages.claimAssessment.confirmDisbursementCosts.validationErrors;

describe("ConfirmDisbursementCostsValidator", () => {
  let validator: ConfirmDisbursementCostsValidator;

  const buildForm = (
    overrides: Partial<ConfirmDisbursementCostsForm> = {},
  ): ConfirmDisbursementCostsForm => ({
    "net-total": "",
    "gross-total": "",
    "zero-vat-total": "",
    ...overrides,
  });

  beforeEach(() => {
    validator = new ConfirmDisbursementCostsValidator();
  });

  it("returns no errors when the net and gross totals are valid", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "net-total": "300", "gross-total": "360" }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns no errors when only the zero VAT total is valid", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "zero-vat-total": "100" }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns a field error when the zero VAT total exceeds 35 characters", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "zero-vat-total": "0".repeat(36) }),
    );

    assert.deepStrictEqual(errors, {
      zeroVatTotal: {
        text: "Total for disbursement costs charged at 0% VAT must be 35 characters or fewer",
      },
    });
  });

  it("returns a field error when the net total exceeds 35 characters", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "net-total": "0".repeat(36), "gross-total": "1" }),
    );

    assert.deepStrictEqual(errors, {
      netTotal: {
        text: "Net total for disbursement costs excluding VAT must be 35 characters or fewer",
      },
    });
  });

  it("returns a field error when the gross total exceeds 35 characters", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "0",
        "gross-total": "0".repeat(35) + "1",
      }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: {
        text: "Gross total for disbursement costs including VAT must be 35 characters or fewer",
      },
    });
  });

  it("returns no errors when 0% VAT, net and gross totals are all provided", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "300",
        "gross-total": "460",
        "zero-vat-total": "100",
      }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns a gross error when gross exceeds net but not net and 0% VAT combined", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "10",
        "gross-total": "20",
        "zero-vat-total": "30",
      }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: {
        text: validationErrors.grossLessThanNetAndZeroVat,
      },
    });
  });

  it("returns a gross error when gross equals the net and 0% VAT totals combined in pence", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "0.10",
        "gross-total": "0.80",
        "zero-vat-total": "0.70",
      }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossLessThanNetAndZeroVat },
    });
  });

  it("returns no errors when gross is one penny greater than the net and 0% VAT totals combined", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "0.10",
        "gross-total": "0.81",
        "zero-vat-total": "0.70",
      }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns no errors when the 0% VAT total is 0 alongside net and gross totals", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "300",
        "gross-total": "360",
        "zero-vat-total": "0",
      }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns a field error when the net total is not a valid number", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "net-total": "abc", "gross-total": "360" }),
    );

    assert.deepStrictEqual(errors, {
      netTotal: { text: validationErrors.netFormat },
    });
  });

  it("returns a field error when the gross total has 3 or more decimal places", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "net-total": "300", "gross-total": "360.123" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossFormat },
    });
  });

  it("returns a field error when the zero VAT total is not a valid number", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "zero-vat-total": "300.999" }),
    );

    assert.deepStrictEqual(errors, {
      zeroVatTotal: { text: validationErrors.zeroVatFormat },
    });
  });

  it("returns a required error on all 3 fields when all 3 totals are empty", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(buildForm());

    assert.deepStrictEqual(errors, {
      netTotal: { text: validationErrors.totalRequired },
      grossTotal: { text: validationErrors.totalRequired },
      zeroVatTotal: { text: validationErrors.totalRequired },
    });
  });

  it("returns an error on the net total when only the gross total is filled in", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "gross-total": "360" }),
    );

    assert.deepStrictEqual(errors, {
      netTotal: { text: validationErrors.netMissing },
    });
  });

  it("returns an error on the gross total when only the net total is filled in", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "net-total": "300" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossMissing },
    });
  });

  it("returns an error on the gross total when gross is not more than net and the 0% VAT total is blank", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "net-total": "400", "gross-total": "360" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossLessThanNet },
    });
  });

  it("returns a gross error when gross is not more than net even if the 0% VAT total is provided", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "400",
        "gross-total": "360",
        "zero-vat-total": "100",
      }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossLessThanNet },
    });
  });

  it("returns an error on the gross total when gross is 0 and the net total is positive", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "net-total": "10", "gross-total": "0" }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossLessThanNet },
    });
  });

  it("allows a nil bill where the net and gross totals are both 0", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "net-total": "0", "gross-total": "0" }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns no errors when all three disbursement totals are zero", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "0",
        "gross-total": "0",
        "zero-vat-total": "0",
      }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("returns a gross error when gross is 0 and the net total is positive alongside a 0% VAT total", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "10",
        "gross-total": "0",
        "zero-vat-total": "30",
      }),
    );

    assert.deepStrictEqual(errors, {
      grossTotal: { text: validationErrors.grossLessThanNet },
    });
  });

  it("preserves the gross-zero exception when net is 0 and the 0% VAT total is positive", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({
        "net-total": "0",
        "gross-total": "0",
        "zero-vat-total": "30",
      }),
    );

    assert.deepStrictEqual(errors, {});
  });

  it("treats a value of 0 as filled in", () => {
    const errors = validator.validateConfirmDisbursementCostsForm(
      buildForm({ "zero-vat-total": "0" }),
    );

    assert.deepStrictEqual(errors, {});
  });
});
