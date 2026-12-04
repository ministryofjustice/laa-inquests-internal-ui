import type {
  ApplicationDecisionForm,
  ApplicationDecisionFormErrors,
  JustificationForm,
  JustificationFormErrors,
  CertificateStartDateForm,
  CertificateStartDateFormErrors,
} from "./models/form.types.js";
import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import { FormValidator } from "#src/utils/FormValidator.js";
import { hasUnsafeProseCharacters } from "#src/utils/textRules.js";
import {
  JUSTIFICATION_MAX_CHARACTER_LENGTH,
  MAX_DATE_DAY_LENGTH,
  MAX_DATE_MONTH_LENGTH,
} from "#src/infrastructure/locales/constants.js";

export class ApplicationDecisionValidator extends FormValidator {
  validateApplicationDecisionForm(
    form: ApplicationDecisionForm,
  ): Partial<ApplicationDecisionFormErrors> {
    const errors: Partial<ApplicationDecisionFormErrors> = {};

    if (!form["overall-decision"]) {
      errors.overallDecision = {
        text: en.pages.decision.merits.radio.validationError.notEmpty,
      };
    }

    return errors;
  }

  validateJustification(
    form: JustificationForm,
  ): Partial<JustificationFormErrors> {
    const errors: Partial<JustificationFormErrors> = {};

    const { "refusal-reason": refusalReason, justification } = form;

    if (!refusalReason) {
      errors.decisionReason = {
        text: en.pages.decision.justification.radio.validationErrors.notEmpty,
      };
    }

    if (this.isBlank(justification)) {
      errors.decisionJustification = {
        text: en.pages.decision.justification.textarea.validationErrors
          .notEmpty,
      };
    } else if (justification.length > JUSTIFICATION_MAX_CHARACTER_LENGTH) {
      errors.decisionJustification = {
        text: en.pages.decision.justification.textarea.validationErrors.tooLong,
      };
    } else if (this.hasInvalidUnicodeCharacters(justification)) {
      errors.decisionJustification = {
        text: en.pages.decision.justification.textarea.validationErrors
          .invalidCharacters,
      };
    } else if (hasUnsafeProseCharacters(justification)) {
      errors.decisionJustification = {
        text: en.pages.decision.justification.textarea.validationErrors
          .unsafeCharacters,
      };
    }

    return errors;
  }

  validateCertificateStartDate(
    form: CertificateStartDateForm,
  ): Partial<CertificateStartDateFormErrors> {
    const errors: Partial<CertificateStartDateFormErrors> = {};

    const {
      "start-date-option": option,
      "start-date-day": dayInput,
      "start-date-month": monthInput,
      "start-date-year": yearInput,
    } = form;

    if (!option) {
      errors.certificateStartDateOption = {
        text: en.pages.decision.certificateStartDate.validationErrors
          .optionNotEmpty,
      };
      return errors;
    }

    if (option === "another-date") {
      const error = this.validateDateInput(
        dayInput.trim(),
        monthInput.trim(),
        yearInput.trim(),
        {
          missing:
            en.pages.decision.certificateStartDate.validationErrors.notEmpty,
          nonNumeric:
            en.pages.decision.certificateStartDate.validationErrors.invalidDate,
          notWholeNumber:
            en.pages.decision.certificateStartDate.validationErrors
              .notWholeNumber,
          invalidYear:
            en.pages.decision.certificateStartDate.validationErrors.invalidYear,
          invalidDate:
            en.pages.decision.certificateStartDate.validationErrors.invalidDate,
          futureDate:
            en.pages.decision.certificateStartDate.validationErrors.future,
        },
      );

      if (error) {
        errors.certificateStartDate = { text: error };
      } else if (
        dayInput.trim().length > MAX_DATE_DAY_LENGTH ||
        monthInput.trim().length > MAX_DATE_MONTH_LENGTH
      ) {
        errors.certificateStartDate = {
          text: en.pages.decision.certificateStartDate.validationErrors
            .invalidDate,
        };
      }
    }

    return errors;
  }
}
