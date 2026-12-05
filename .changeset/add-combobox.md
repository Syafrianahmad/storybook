---
'storybookui': minor
---

Added `Combobox`: a text field that filters a list of options as you type, following the WAI-ARIA editable combobox with list autocomplete. Use it for one choice out of a long list people know by name, such as a time zone; for a short list, `Select` stays the better fit.

- `options` (`{ value, label, disabled? }`), `value` with `onChange(value)` or `defaultValue`, and `name` to submit the chosen value with a form.
- The same field frame as `TextField` and `Select`: `label`, `hint`, `error`, `required`, `requiredLabel`, `announceError`.
- Keys: ArrowDown and ArrowUp open and move (disabled options are skipped), Alt+ArrowDown opens without moving, Enter and Alt+ArrowUp choose, Escape closes and then clears, Home and End move the text cursor, and Tab leaves without choosing. Focus stays in the field; the highlighted option is `aria-activedescendant`.
- A polite "N results" or "No results" after typing pauses (`resultsLabel` translates it), and `toggleLabel` names the arrow button.
- New exports: `Combobox`, `ComboboxProps`, `ComboboxOption`. No new dependency.

The field's `<label>` now has an id (`{id}-label`) in `TextField`, `Select` and `Textarea` too, so the Combobox list can be named by it. Nothing else in their markup changed.
