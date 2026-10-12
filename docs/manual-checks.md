# Manual accessibility checks

Automated tools such as axe catch only part of the problems. These checks run by hand before every release. Record each run in the table at the bottom.

Start Storybook with `npm run storybook` and open the stories in the iframe view, for example
`http://localhost:6006/iframe.html?viewMode=story&id=components-tabs--default`.

## 1. Real keyboard in a real browser (automated)

The story tests use synthetic events, so `npm run check:browser` repeats the key checks with real (trusted) key presses in Chromium against the built Storybook. Run `npm run build-storybook` first. It also runs in CI. Add `-- --shots ./shots` to save screenshots, or `-- --url http://localhost:6006` to use a running Storybook. What it checks:

- **Dialog:** focus lands on "Keep workspace"; Tab and Shift+Tab wrap inside, through the × button; focus never leaves after 6 more Tabs; Escape closes; focus returns to the opener.
- **MenuButton:** focus lands on the first item after the menu opens; Escape closes it and focus returns to the button; ArrowDown on the button opens it; Tab closes it and moves to the next control.
- **Tabs:** Tab enters on the selected tab; Right Arrow, End, wrap-around and Left Arrow move and select; the next Tab goes to the panel.
- **TextField:** hint and error are both in `aria-describedby`; the accessibility tree shows the input as invalid.
- **Button:** loading keeps the same width (92 px idle and busy).
- **Reflow:** no horizontal scroll at 640 px (200% zoom) and 320 px (400% zoom) for all four components.
- **Reduced motion:** the spinner stops; the dialog only fades.
- **Forced colours:** the focus ring is still drawn (solid, 2 px).

Two rough edges seen in screenshots at 320 px were fixed the same day: Dialog actions now take the full width on narrow screens, and the Tabs list fades the edge where more tabs wait (tested by the `OverflowHint` story).

## 2. Screen reader (by hand)

Use Orca with Firefox on Linux. The wording below is what to listen for; exact speech differs between screen readers and versions.

Setup on Arch-based systems: `sudo pacman -S orca`, then run `orca` (toggle with Super+Alt+S on GNOME). Orca's modifier key is Insert or Caps Lock.

| Component | Do this | You should hear |
| --- | --- | --- |
| Button (`components-button--primary`) | Tab to the button. | The label and "button". |
| Button loading (`components-button--loading`) | Tab to the button. Press Enter. | The label and "button", and nothing happens when activated. |
| TextField (`components-textfield--default`) | Tab into the field. | The label, "edit", then the hint. |
| TextField error (`components-textfield--with-error`) | Tab into the field. | The label, "invalid entry", the hint, then the error. |
| Tabs (`components-tabs--default`) | Tab into the list. Press Right Arrow. | "About Tabs, tab list", the tab name, "selected", its position (for example 1 of 3). Then the next tab. |
| Dialog (`components-dialog--open-light`) | Look at what is read when it opens. Tab around. Press Escape. | The title as the dialog name, then its description, then "Keep workspace, button". Focus stays inside. After Escape you are back on "Delete Analytics". |

Also check each component at 200% browser zoom (Ctrl and +) and with the system set to reduced motion.

## Results

| Date | Browser | Screen reader | Component | Pass? | Notes |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |
