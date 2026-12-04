---
'storybookui': minor
---

Motion per component, CSS only, with the existing `--cl-motion-*` and `--cl-ease-*` tokens. Under `prefers-reduced-motion: reduce` nothing moves; the dialog and the menu only fade.

- `Button` shrinks to 98% while pressed (was a 1px drop).
- `Checkbox` and `RadioGroup` grow and fade in when the person checks them; a box that loads checked does not move.
- `Tabs` has one underline that slides to the selected tab (`translateX` and `scaleX`). Forced colours keep the tab's own underline.
- `Dialog` opens from 96% with a fade and fades out on close (Chrome; other browsers close at once). Focus still moves at once.
- `MenuButton`'s menu fades in and drops 4px into place.
- `Accordion` content grows to its height where the browser supports `::details-content` and `interpolate-size` (Chrome 131+); elsewhere it opens at once.
