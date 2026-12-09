---
'storybookui': patch
---

`Tabs`: when the tab list scrolls, a chevron now shows at the edge that has more tabs, next to the fade, so a cut-off tab reads as "scroll for more". The fade is wider (3rem). Forced colours draw the chevron in the text colour.

Every prop of every component now has a JSDoc description (shown in editors and on the docs pages), including the native props a component sets or changes, such as `Button`'s `type`, `Select`'s `children` and `Textarea`'s `rows`. Types are unchanged.
