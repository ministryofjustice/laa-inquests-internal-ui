import type {
  ConfirmDisbursementCostsForm,
  ConfirmDisbursementCostsFormErrors,
} from "./models/form.types.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import { FormValidator } from "#src/utils/FormValidator.js";
import {
  EMPTY_ARR_LENGTH,
  MAX_COST_INPUT_LENGTH,
} from "#src/infrastructure/locales/constants.js";

interface DisbursementCostsTotals {
  netTotal: string;
  grossTotal: string;
  zeroVatTotal: string;
}

const NIL_TOTAL = 0;
const PENCE_PER_POUND = 100;

export class ConfirmDisbursementCostsValidator extends FormValidator {
  validateConfirmDisbursementCostsForm(
    form: ConfirmDisbursementCostsForm,
  ): Partial<ConfirmDisbursementCostsFormErrors> {
    const {
      "net-total": netTotal,
      "gross-total": grossTotal,
      "zero-vat-total": zeroVatTotal,
    } = form;

    const totals: DisbursementCostsTotals = {
      netTotal: netTotal.trim(),
      grossTotal: grossTotal.trim(),
      zeroVatTotal: zeroVatTotal.trim(),
    };

    const formatErrors = this.#validateFormats(totals);
    if (Object.keys(formatErrors).length > EMPTY_ARR_LENGTH) {
      return formatErrors;
    }

    return this.#validateTotalsCombination(totals);
  }

  #validateFormats(
    totals: DisbursementCostsTotals,
  ): Partial<ConfirmDisbursementCostsFormErrors> {
    const { netTotal, grossTotal, zeroVatTotal } = totals;
    const errors: Partial<ConfirmDisbursementCostsFormErrors> = {};

    if (this.exceedsMaxLength(netTotal, MAX_COST_INPUT_LENGTH)) {
      errors.netTotal = {
        text: en.pages.claimAssessment.confirmDisbursementCosts.validationErrors
          .netTooLong,
      };
    } else if (netTotal !== "" && !this.isValidMonetaryFormat(netTotal)) {
      errors.netTotal = {
        text: en.pages.claimAssessment.confirmDisbursementCosts.validationErrors
          .netFormat,
      };
    }
    if (this.exceedsMaxLength(grossTotal, MAX_COST_INPUT_LENGTH)) {
      errors.grossTotal = {
        text: en.pages.claimAssessment.confirmDisbursementCosts.validationErrors
          .grossTooLong,
      };
    } else if (grossTotal !== "" && !this.isValidMonetaryFormat(grossTotal)) {
      errors.grossTotal = {
        text: en.pages.claimAssessment.confirmDisbursementCosts.validationErrors
          .grossFormat,
      };
    }
    if (this.exceedsMaxLength(zeroVatTotal, MAX_COST_INPUT_LENGTH)) {
      errors.zeroVatTotal = {
        text: en.pages.claimAssessment.confirmDisbursementCosts.validationErrors
          .zeroVatTooLong,
      };
    } else if (
      zeroVatTotal !== "" &&
      !this.isValidMonetaryFormat(zeroVatTotal)
    ) {
      errors.zeroVatTotal = {
        text: en.pages.claimAssessment.confirmDisbursementCosts.validationErrors
          .zeroVatFormat,
      };
    }

    return errors;
  }

  #validateTotalsCombination(
    totals: DisbursementCostsTotals,
  ): Partial<ConfirmDisbursementCostsFormErrors> {
    const isNetEmpty = totals.netTotal === "";
    const isGrossEmpty = totals.grossTotal === "";
    const isZeroVatEmpty = totals.zeroVatTotal === "";
    const emptiness = { isNetEmpty, isGrossEmpty, isZeroVatEmpty };

    return (
      this.#checkAllTotalsEmpty(emptiness) ??
      this.#checkMissingPair(emptiness) ??
      this.#checkgrossLessThanNet(totals, emptiness) ??
      this.#checkGrossNotGreaterThanNetAndZeroVat(totals, emptiness) ??
      {}
    );
  }

  #checkAllTotalsEmpty(emptiness: {
    isNetEmpty: boolean;
    isGrossEmpty: boolean;
    isZeroVatEmpty: boolean;
  }): Partial<ConfirmDisbursementCostsFormErrors> | undefined {
    const { isNetEmpty, isGrossEmpty, isZeroVatEmpty } = emptiness;

    if (isNetEmpty && isGrossEmpty && isZeroVatEmpty) {
      const requiredError = {
        text: en.pages.claimAssessment.confirmDisbursementCosts.validationErrors
          .totalRequired,
      };
      return {
        netTotal: requiredError,
        grossTotal: requiredError,
        zeroVatTotal: requiredError,
      };
    }

    return undefined;
  }

  #checkMissingPair(emptiness: {
    isNetEmpty: boolean;
    isGrossEmpty: boolean;
  }): Partial<ConfirmDisbursementCostsFormErrors> | undefined {
    const { isNetEmpty, isGrossEmpty } = emptiness;

    if (isNetEmpty === isGrossEmpty) {
      return undefined;
    }

    return isNetEmpty
      ? {
          netTotal: {
            text: en.pages.claimAssessment.confirmDisbursementCosts
              .validationErrors.netMissing,
          },
        }
      : {
          grossTotal: {
            text: en.pages.claimAssessment.confirmDisbursementCosts
              .validationErrors.grossMissing,
          },
        };
  }

  #checkGrossNotGreaterThanNetAndZeroVat(
    totals: DisbursementCostsTotals,
    emptiness: {
      isNetEmpty: boolean;
      isGrossEmpty: boolean;
      isZeroVatEmpty: boolean;
    },
  ): Partial<ConfirmDisbursementCostsFormErrors> | undefined {
    const { isNetEmpty, isGrossEmpty, isZeroVatEmpty } = emptiness;

    if (isNetEmpty || isGrossEmpty || isZeroVatEmpty) {
      return undefined;
    }

    const grossValue = Number(totals.grossTotal);
    if (grossValue === NIL_TOTAL) {
      return undefined;
    }

    const grossPence = Math.round(grossValue * PENCE_PER_POUND);
    const netPence = Math.round(Number(totals.netTotal) * PENCE_PER_POUND);
    const zeroVatPence = Math.round(
      Number(totals.zeroVatTotal) * PENCE_PER_POUND,
    );

    if (grossPence <= netPence + zeroVatPence) {
      return {
        grossTotal: {
          text: en.pages.claimAssessment.confirmDisbursementCosts
            .validationErrors.grossLessThanNetAndZeroVat,
        },
      };
    }

    return undefined;
  }

  // Gross must exceed net whenever both are provided; only a nil bill (net and gross both 0) is allowed.
  #checkgrossLessThanNet(
    totals: DisbursementCostsTotals,
    emptiness: {
      isNetEmpty: boolean;
      isGrossEmpty: boolean;
      isZeroVatEmpty: boolean;
    },
  ): Partial<ConfirmDisbursementCostsFormErrors> | undefined {
    const { isNetEmpty, isGrossEmpty } = emptiness;

    if (isNetEmpty || isGrossEmpty) {
      return undefined;
    }

    const netValue = Number(totals.netTotal);
    const grossValue = Number(totals.grossTotal);
    if (netValue === NIL_TOTAL && grossValue === NIL_TOTAL) {
      return undefined;
    }

    if (grossValue <= netValue) {
      return {
        grossTotal: {
          text: en.pages.claimAssessment.confirmDisbursementCosts
            .validationErrors.grossLessThanNet,
        },
      };
    }

    return undefined;
  }
}
