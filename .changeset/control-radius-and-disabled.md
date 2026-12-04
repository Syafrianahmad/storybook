---
'storybookui': minor
---

Controls share one corner: `Button` and the `MenuButton` trigger use `--cl-radius-control` (12px), like `TextField` and `Tabs`, instead of a pill. `Badge` is now the only pill: its radius is half its one-line height, so a wrapped badge keeps corners that do not cut its text. `Accordion` headings are 56px tall (3.5rem, padding included) instead of 72px, and their inline padding shrinks on a narrow screen.

Disabled controls read as disabled in both themes: `Button`, the empty `MenuButton` trigger and `TextField` get a dashed `--cl-color-border-control` border with muted text (and a muted `TextField` label). `Checkbox` and `RadioGroup` draw their disabled box and circle themselves (dashed border, muted check or dot and label), because the browser's grey reached only about 3:1 on the dark page. Forced colours still use the browser's control.

New `RadioGroup` prop `orientation`: `'horizontal'` puts the choices on one row that wraps when narrow. The default stays `'vertical'`.
