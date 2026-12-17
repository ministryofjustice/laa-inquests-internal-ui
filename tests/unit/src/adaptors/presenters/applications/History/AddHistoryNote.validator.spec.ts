import { assert } from "chai";
import { initializeI18nextSync } from "#src/infrastructure/express/middleware/nunjucks/i18nLoader.js";
import { AddHistoryNoteValidator } from "#src/adaptors/presenters/applications/History/AddHistoryNote.validator.js";
import type { AddHistoryNoteForm } from "#src/adaptors/presenters/models/form.types.js";
import { copy } from "#tests/unit/helpers/copy.js";

describe("AddHistoryNoteValidator", () => {
  before(() => initializeI18nextSync());

  const validator = new AddHistoryNoteValidator();

  describe("validateAddHistoryNoteForm", () => {
    it("returns an empty error when the note is empty", () => {
      const form: AddHistoryNoteForm = { "note-text": "" };

      const result = validator.validateAddHistoryNoteForm(form);

      assert.deepInclude(result.errors, {
        noteText: {
          text: copy(
            "pages.applicationOverview.history.validationErrors.empty",
          ),
        },
      });
    });

    it("returns an empty error when the note contains only spaces", () => {
      const form: AddHistoryNoteForm = { "note-text": "   " };

      const result = validator.validateAddHistoryNoteForm(form);

      assert.deepInclude(result.errors, {
        noteText: {
          text: copy(
            "pages.applicationOverview.history.validationErrors.empty",
          ),
        },
      });
    });

    it("returns an empty error when the note contains only tabs and newlines", () => {
      const form: AddHistoryNoteForm = { "note-text": "\t\n\r " };

      const result = validator.validateAddHistoryNoteForm(form);

      assert.deepInclude(result.errors, {
        noteText: {
          text: copy(
            "pages.applicationOverview.history.validationErrors.empty",
          ),
        },
      });
    });

    it("returns a tooLong error when the note exceeds 10,000 characters", () => {
      const form: AddHistoryNoteForm = { "note-text": "a".repeat(10001) };

      const result = validator.validateAddHistoryNoteForm(form);

      assert.deepInclude(result.errors, {
        noteText: {
          text: copy(
            "pages.applicationOverview.history.validationErrors.tooLong",
          ),
        },
      });
    });

    it("returns a tooLong error for notes far exceeding the limit", () => {
      const form: AddHistoryNoteForm = { "note-text": "a".repeat(10500) };

      const result = validator.validateAddHistoryNoteForm(form);

      assert.deepInclude(result.errors, {
        noteText: {
          text: copy(
            "pages.applicationOverview.history.validationErrors.tooLong",
          ),
        },
      });
    });

    it("returns no errors when the note is exactly 10,000 characters", () => {
      const form: AddHistoryNoteForm = { "note-text": "a".repeat(10000) };

      const result = validator.validateAddHistoryNoteForm(form);

      assert.deepEqual(result.errors, {});
    });

    it("returns no errors when the note contains valid text", () => {
      const form: AddHistoryNoteForm = {
        "note-text": "This is a valid case note.",
      };

      const result = validator.validateAddHistoryNoteForm(form);

      assert.deepEqual(result.errors, {});
    });

    it("returns no errors when the note contains special characters", () => {
      const form: AddHistoryNoteForm = {
        "note-text": "Note with £, @, #, &, (brackets) and 'quotes'!",
      };

      const result = validator.validateAddHistoryNoteForm(form);

      assert.deepEqual(result.errors, {});
    });

    [
      ["cost < estimate", "a less-than sign"],
      ["cost > estimate", "a greater-than sign"],
      ['<b>bold</b> & "quoted" <em>text</em>', "HTML"],
      ["<script>alert(1)</script>", "a script tag"],
      ["bell\u0007", "a control character"],
      ["null\u0000byte", "a null byte"],
      ["zero\u200bwidth", "a zero-width character"],
      ["\u202etxt.exe", "a right-to-left override"],
    ].forEach(([value, reason]) => {
      it(`returns an invalidCharacters error when the note contains ${reason}`, () => {
        const result = validator.validateAddHistoryNoteForm({
          "note-text": value,
        });

        assert.deepEqual(result.errors, {
          noteText: {
            text: copy(
              "pages.applicationOverview.history.validationErrors.invalidCharacters",
            ),
          },
        });
      });
    });

    it("returns a tooLong error before an invalidCharacters error", () => {
      const result = validator.validateAddHistoryNoteForm({
        "note-text": `<${"a".repeat(10000)}`,
      });

      assert.deepEqual(result.errors, {
        noteText: {
          text: copy(
            "pages.applicationOverview.history.validationErrors.tooLong",
          ),
        },
      });
    });

    [
      "Line one\nline two\n\nline four",
      "Line one\r\nline two",
      "Column\tone",
      'Spoke to the provider; =+@ 100% £5 #2 (see s.1(a) & (b)): "ok"',
      "Zoë 李明 O\u2019Brien",
    ].forEach((value) => {
      it(`returns no errors for the note ${JSON.stringify(value.slice(0, 40))}`, () => {
        const result = validator.validateAddHistoryNoteForm({
          "note-text": value,
        });

        assert.deepEqual(result.errors, {});
      });
    });
  });
});
