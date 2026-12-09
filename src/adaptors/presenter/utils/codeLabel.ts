import en from "#src/infrastructure/locales/en.json" with { type: "json" };
import { t } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";

const CODE_LABEL_PREFIX = "common.codes";
const REFUSAL_REASON_COPY_PREFIX = "pages.decision.justification.radio";

type CodeLabelGroup = keyof typeof en.common.codes;

// Refusal reasons arrive as kebab-case codes from the decision form and as upper-case codes from history events.
const REFUSAL_REASON_COPY_KEYS = new Map([
  ["not-in-scope", "notInScope"],
  ["NOT_IN_SCOPE", "notInScope"],
  ["insufficient-information", "insufficientInformation"],
  ["INSUFFICIENT_INFORMATION", "insufficientInformation"],
  ["duplicate-case", "duplicateCase"],
  ["DUPLICATE_CASE", "duplicateCase"],
]);

/**
 * Resolves the label for a code from the API or the session when a page is
 * rendered. A code without a label is returned unchanged.
 */
export function labelForCode(group: CodeLabelGroup, code: string): string {
  const labels: Record<string, string> = en.common.codes[group];

  if (Object.hasOwn(labels, code)) {
    return t(`${CODE_LABEL_PREFIX}.${group}.${code}`);
  }
  return code;
}

export function refusalReasonLabel(code: string): string {
  const copyKey = REFUSAL_REASON_COPY_KEYS.get(code);

  if (copyKey === undefined) {
    return code;
  }
  return t(`${REFUSAL_REASON_COPY_PREFIX}.${copyKey}`);
}
