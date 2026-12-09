---
name: localisation
description: Rules for user-facing copy in laa-inquests-internal-ui. Use this when adding or changing page text, headings, labels, hints, error messages, option text, button text, page titles, templates, en.json or locales/constants.ts, and when writing tests that assert on text a user can see.
---

# Localisation

All user-facing copy lives in `src/infrastructure/locales/en.json`: page text, headings, page titles, labels, hints, button text, option/radio/checkbox text, table headings, status tags, visually hidden text, `aria-label`s and validation/error messages. Copy is never hardcoded in templates, presenters, validators, formatters, use cases, client-side JS or `src/infrastructure/locales/constants.ts`.

`constants.ts` holds only non-copy values: limits, regexes, HTTP codes, timeouts, enum/code values and ids. Log `message:` strings are not user-facing and stay in code.

## Keys

- Top-level groups are `common`, `navigation`, `components` and `pages`. Group page copy by journey and page: `pages.<area>.<page>.*`.
- Strings shared across pages go in `common.*` (`back`, `change`, `errorSummaryTitle`, ...). Reuse them rather than repeating a literal. Align names with external-ui where the same string exists, so Welsh files can be produced consistently across both UIs.
- Keys are camelCase; error-code leaves keep their code.
- Enum values (application type, level of service, claim status, outcome, ...) keep only the code in `constants.ts`. The label lives at `pages.<area>.labels.<CODE>` and is resolved with `t()` at render time, usually through a `Formatter` method.

## Writing copy

- Whole sentences with `{placeholder}` interpolation (single braces). Never concatenate fragments, because word order differs between languages (Welsh).
- Dynamic text such as history headings is a `type → key` map with placeholders (user name, date), never built from fragments.
- Interpolate limits from the numeric constant (e.g. `{max}`) so the message and the validation cannot drift.
- Never display upstream (API) message text. Map API codes to `en.json` keys, with an `en.json` fallback key for unknown codes.
- Keep what users see today when moving a literal; flag any wording change separately.

## Using copy

- Templates: `{{ t("pages.home.title") }}`, including `pageTitle`. Templates stay logic-free.
- Presenters, validators and formatters (inbound adapter layer): import `t` from `#src/infrastructure/express/middleware/nunjucks/i18nLoader.js` and call it when rendering or validating, never at module load (`const MSG = t(...)` at top level), so a request-scoped translator can be swapped in later.
- Anything that arrives from outside the UI (an API error code or other upstream result) reaches the presenter as a stable code, never as copy, and an unknown code maps to a generic fallback key. Use cases and the domain do not import copy. The presenter maps the code to a key and builds `errorSummaries`. `ClaimsAPI.adaptor` → `CheckYourAnswers.adaptor` is the reference pattern.
- Checks the UI makes itself on form input or session state (validators, thin form-validation use cases) may produce their `en.json` text where the check happens, via `t()`. They do not need codes.
- Client-side JS holds no copy. Render strings into `data-*` attributes from `t()` in the template.
- i18next renders the raw key when a key is missing, so check each new key exists in `en.json` and view the page.
- Do not bulk find-and-replace repeated literals; make targeted edits and review the diff.

## Testing

- Unit and E2E tests assert on copy read from `en.json` through the `copy()` / `copyGroup()` helpers (`#tests/playwright/utils/copy.js` for Playwright, `#tests/unit/helpers/copy.js` for unit tests), never a retyped literal or a label from `constants.ts`. `copy()` fills `{placeholder}` values.
- Use case tests assert on codes, not text.
- `tests/unit/src/infrastructure/locales/en.spec.ts` checks every literal `t("…")` key exists in `en.json` and that no value is empty.
