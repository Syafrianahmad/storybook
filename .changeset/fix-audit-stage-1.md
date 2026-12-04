---
'@your-scope/ui': patch
---

Fixes from the December audit:

- `MenuButton`: a menu that would leave the screen past its trigger's start (a trigger near the right edge) lines up with the trigger's end instead, and its minimum width never exceeds the screen, so it fits a 320 px screen with 200% text.
- `Dialog`: focus on open and the Tab cycle skip controls the person cannot see (`hidden`, `display: none`, `visibility: hidden`).
- `Tabs`: a panel that holds a control is no longer a tab stop itself, so Tab goes from the tab straight to that control. The tab list no longer shows a 1px vertical scrollbar, and the selected tab's 3px underline shows whole.
