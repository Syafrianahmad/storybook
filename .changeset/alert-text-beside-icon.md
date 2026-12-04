---
'storybookui': patch
---

`Alert`: a short message in a box sized to its content (for example a form with `justify-items: start`) stays beside its icon on one line; it used to drop under the icon. The icon now sits in the first line of text and later lines start under it, so in a box too narrow for a word beside the icon (320 px with 200% text) the text moves below the icon and no word is split.
