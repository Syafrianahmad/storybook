---
'storybookui': minor
---

Add three form components:

- `Select`: a native `<select>` with TextField's label, hint, error, `required` and reserved error line. The browser's own list; only the closed box and its arrow are styled.
- `Textarea`: a native `<textarea>` in the same frame, with `rows`, vertical resize only, and an optional count (`maxLength` with `showCount`, translated by `countLabel`) that a screen reader hears only near the limit and at it.
- `Switch`: a native checkbox with `role="switch"` and a visible label. Space toggles; the knob's side and a check show the state, also under forced colours.

TextField now builds on the same internal frame as Select and Textarea. Its markup and behaviour are unchanged.
