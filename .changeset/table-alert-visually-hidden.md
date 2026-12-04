---
'storybookui': minor
---

Add three components:

- `Table`: a native table with a required caption, scoped headers, sortable columns (a button in the header, `aria-sort` on the sorted one), and a narrow layout that scrolls inside a named, focusable box or stacks the rows (`narrow="stack"`).
- `Alert`: a `role="status"` or `role="alert"` live region that is in the page before its message, with `info`, `success`, `warning` and `error` variants that each have an icon and a read-out word.
- `VisuallyHidden`: text for screen readers only, also available as the `visually-hidden` class in `index.css`.
