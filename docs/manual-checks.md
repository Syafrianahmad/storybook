# Manual accessibility checks

Automated tools such as axe catch only part of the problems. These checks run by hand before every release. Record each run in the table at the bottom.

Start Storybook with `npm run storybook` and open the stories in the iframe view, for example
`http://localhost:6006/iframe.html?viewMode=story&id=components-tabs--default`.

## 1. Real keyboard in a real browser (automated)

The story tests use synthetic events, so `npm run check:browser` repeats the key checks with real (trusted) key presses in Chromium against the built Storybook. Run `npm run build-storybook` first. It also runs in CI. Add `-- --shots ./shots` to save screenshots, or `-- --url http://localhost:6006` to use a running Storybook. What it checks:

- **Dialog:** focus lands on the first control that can take focus ("Keep workspace" in a default Dialog); Tab and Shift+Tab wrap inside, through the × button; focus never leaves after 6 more Tabs; Escape closes; focus returns to the opener. Disabled controls and hidden inputs are skipped. A Dialog that starts on an Accordion heading, a checked radio or the selected tab keeps Shift+Tab inside. A long Dialog at 320 × 480 scrolls under a real wheel, and the page behind does not scroll; reopened, it starts at the top. A title with an unbroken word wraps at 320 px.
- **MenuButton:** focus lands on the first item after the menu opens; Escape closes it and focus returns to the button; ArrowDown on the button opens it; Tab closes it and moves to the next control. Inside a Dialog, Escape closes only the menu. With no items, the trigger takes Tab, and Enter, Space and the arrows do not open it.
- **Tabs:** Tab enters on the selected tab; Right Arrow, End, wrap-around and Left Arrow move and select; the next Tab goes to the panel. A panel with an unbroken word wraps at 320 px.
- **Checkbox, RadioGroup, Accordion:** Space checks the box; RadioGroup is one tab stop, and arrows choose; Enter and Space open and close an Accordion section.
- **TextField:** hint and error are both in `aria-describedby`; `aria-invalid` is true.
- **Button:** loading keeps the same width as idle (`check:browser` compares the two widths; no pixel value is recorded here).
- **Focus ring:** the first control of each of the twelve interactive components shows a solid outline of at least 2 px (`Badge`, `Alert` and `VisuallyHidden` are non-interactive and are skipped by `Tab`).
- **Reflow:** no horizontal scroll at 640 px (200% zoom) and 320 px (400% zoom) for every component, template and Foundations story (listed from `storybook-static/index.json`).
- **Reduced motion:** the spinner stops; the dialog only fades; the Button press and the Accordion chevron do not transition.
- **Forced colours:** the focus ring is still drawn (solid, at least 2 px) on the first control of each of the twelve interactive components, and the selected Tabs underline differs from the others. `Badge` keeps a visible 1 px `currentColor` border and distinct variant icon (`info`, `success`, `danger`). An empty MenuButton trigger uses GrayText, so it looks disabled. Tabs uses the system colours `Highlight` and `Canvas` there, so their contrast is not measured. The Dashboard charts use system colours too (`Highlight`, `CanvasText`, `Canvas`, `GrayText`), so their contrast is not measured either. The Dialog, an Accordion item, the MenuButton menu and the Dashboard cards and band each keep a visible 1px border there (checked by `check:browser`).
- **Palette toolbar (not automated):** pick each palette (Default, Ink, Brick) in the toolbar and look at `Templates/Dashboard` in light and dark. Text, the focus ring and the chart colours should stay readable.

Two rough edges seen in screenshots at 320 px were fixed the same day: Dialog actions now take the full width on narrow screens, and the Tabs list fades the edge where more tabs wait (tested by the `OverflowHint` story).

## 2. Screen reader (by hand)

Use Orca with Firefox on Linux. The wording below is what to listen for; exact speech differs between screen readers and versions.

Setup on Arch-based systems: `sudo pacman -S orca`, then run `orca` (toggle with Super+Alt+S on GNOME). Orca's modifier key is Insert or Caps Lock.

| Component | Do this | You should hear |
| --- | --- | --- |
| Button (`components-button--primary`) | Tab to the button. | The label and "button". |
| Button loading (`components-button--loading`) | Reload the story (its play function already focuses the button), then press Enter. | The label and "button", and nothing happens when activated. |
| TextField (`components-textfield--default`) | Tab into the field. | The label, "edit", then the hint. |
| TextField error (`components-textfield--with-error`) | Tab into the field. | The label, "invalid entry", the hint, then the error. |
| Tabs (`components-tabs--default`) | Tab into the list. Press Right Arrow. | "About Tabs, tab list", the tab name, "selected", its position (for example 1 of 3). Then the next tab. |
| Dialog (`components-dialog--open-light`) | Reload the story (the dialog is already open when it loads), then Tab until focus is on "Keep workspace". Tab around. Press Escape. | The title as the dialog name, then its description, then "Keep workspace, button". Focus stays inside. After Escape you are back on "Delete Analytics". |
| Select (`components-select--with-error`) | Tab to the select. Press Alt+Down Arrow, choose Asia, press Enter. | Expected, not yet heard: "Region (required)", combo box (or popup button), "Choose a region", invalid, then the hint and the error. The open list is the browser's. |
| Textarea (`components-textarea--with-count`) | Tab into the field and type until 10 characters are left, then to the limit. | Expected, not yet heard: "Status page message", edit, multi-line, the hint and "40 characters left". While typing, only "10 characters left" and later "0 characters left" are said on their own. |
| Switch (`components-switch--default`) | Tab to the switch. Press Space twice. | Expected, not yet heard: "Email me a weekly summary", switch, off. After Space: on. After Space again: off. No "On" or "Off" as part of the name. |
| Checkbox (`components-checkbox--default`) | Tab to the box. Press Space. | The name "Send me release notes", role checkbox, not checked. After Space it is checked (`check:browser` proves the state change). |
| RadioGroup (`components-radiogroup--default`) | Tab into the group. Press Down Arrow. | The group "How should we contact you?", then "Email", radio, not checked. Down Arrow moves to "Text message" and checks it. |
| RadioGroup with error (`components-radiogroup--with-error`) | Tab into the group. | The group "How should we contact you?", described by "We only write when something changes. Choose one way to hear from us." (hint, then error). "Email", radio, invalid. |
| Accordion (`components-accordion--default`) | Tab to "What is it?". Press Enter. | "What is it?", a group, collapsed. After Enter the answer "A component library, tested for keyboard use and ARIA." is part of the group. |
| MenuButton (`components-menubutton--keyboard`) | Reload the story (its play function ends with focus on "Actions"). Press Enter. | "Actions", button, collapsed. After Enter focus moves to "Duplicate", a menu item in the menu "Actions" (Duplicate, Rename, Archive). |
| Badge (`components-badge--default`) | Move past it with the screen reader cursor (not Tab; it is non-interactive). | "Info Beta" (the visually hidden `variantLabel` then the badge text; the variant icon is hidden from the accessibility tree). |
| Table (`components-table--default`) | Reload the story. Move into the table with the table navigation keys (T in Orca), then Tab to "Name" and press Enter. | Expected from the code, not yet heard: "Team members", table, 4 columns 5 rows; each column header, and "Name, button". After Enter the header is "sorted ascending" when you move back onto it; the new order is not announced on its own. |
| Table wide (`components-table--wide`) | At 320 px, Tab into the table box. | Expected, not yet heard: "Releases", region (it is focusable because it scrolls); arrow keys scroll it. |
| Alert status (`components-alert--status`) | Press "Save draft". Press it again. | Expected, not yet heard: "Success: Draft saved." after a moment, without moving focus; again after the second press (a new node). |
| Alert urgent (`components-alert--urgent`) | Press "Pay now". | Expected, not yet heard: "Error: Payment failed, Your card was declined…" at once, interrupting. Focus stays on the button. |
| VisuallyHidden (`components-visuallyhidden--default`) | Tab to the icon button. | Expected, not yet heard: "Delete row, button". |
| Settings form (`templates-settings-form--empty`) | Tab to Save settings and press Enter. Tab to the first link in the summary and press Enter. Type a name. Fill in the email, the time zone and the terms box, then Save settings again. | Heard by orkestrator with Orca 51 and Firefox (2026-12-04, before the fix): the summary and the four field errors were all alerts and fought; one run read the summary, another only "alert, Enter your name.". The same test found that the summary itself is not read twice (as an alert and again on focus). Since then only the summary is an alert on submit (`announceError={false}` on the fields it lists); expected, not yet heard again: after the first Enter, "Error: There are 4 problems to fix" and the four links, once, and no field error on its own. Enter on "Enter your name." lands in "Name (required)", edit, invalid, "Enter your name.". After the second Save: "Success: Settings saved." said politely, with focus still on Save settings. |
| Tabs right-to-left (`components-tabs--right-to-left`) | Tab to the tab list. Press Left Arrow, then Right Arrow. | Expected, not yet heard: "Overview", tab, selected, 1 of 3. Left Arrow moves to "Keyboard" (the next tab, on its left), Right Arrow back to "Overview". The underline sits under the selected tab. |
| Switch right-to-left (`components-switch--right-to-left`) | Tab to the switch. Press Space. | Expected, not yet heard: "Email me a weekly summary", switch, and its state; the knob is on the right when off and slides to the left when on. |
| Copy a token (`foundations-spacing--default`) | Tab to "Copy var(--cl-space-4)" and press Enter. Paste into a text field. | Expected, not yet heard: "Copy var(--cl-space-4), button"; after Enter, "Copied var(--cl-space-4)" said politely, focus stays on the button, and the paste is `var(--cl-space-4)`. |
| Focus & States (`foundations-focus-states--default`) | Tab through the page with the screen reader on. | Expected, not yet heard: only the first cell of each row (the live sample) is reached and read; the other samples are inert and are skipped. Each state's name is a line of text before its sample. |
| Layout & Reflow (`foundations-layout-reflow--default`) | Tab to "Width of the box" and press Home. | Expected, not yet heard: "Width of the box: 100%", slider, 100; after Home, 20, and the polite status says the new column count. |
| Dashboard (`templates-dashboard--default`) | Reload the story. Move through the Projects table by cell and by row, then Tab to "Actions for Cobalt" and press Enter. Play deletes Atlas, so "Actions for Cobalt" is the row to use. Type "Delta" in "Search projects". Clear it, set Status to Active, open "Actions for Delta" and choose Pause. Set Status to All, open "Actions for Delta", choose Delete, then Delete project. Tab to the "Project" sort button and press Enter. Open Settings, press Space on "Notify me when a project is paused", then Save settings. | Expected from the code, not yet heard: the table "Projects", the row header "Cobalt" when you move into its row, then "Actions for Cobalt", button, collapsed. After Enter, the menu items "Resume" and "Delete". Search for "Delta": "1 of 4 projects shown". Pause with Status Active: the row goes, focus moves to the heading "Projects", and the status reads "Success: Delta paused.". Delete: "Success: Delta deleted." is announced, or the heading "Projects" gets focus, with a description that points to the status (see the note below the table). After Enter on "Project": "Project, button"; the header then reads "sorted ascending". Settings: the switch says "on", then "Success: Settings saved." is announced. |

The "You should hear" column is what the code and the accessibility tree (role, name, state) lead us to expect. It is not screen reader speech, and the words a reader says vary by screen reader and version. Treat every entry as expected until Orca has said it. Words such as "collapsed", "1 of 3" and the hint-then-error order come from the code and are not yet heard. In Accordion, the `<details>` expanded state appears in the Chromium accessibility tree but not in the Playwright snapshot, so Orca and Firefox decide whether it is spoken. With `required` the name ends in "(required)" (`components-checkbox--required`, `components-radiogroup--required`).

Dashboard, not yet proven: the status message changes in the same task that closes the dialog. In the Chromium accessibility tree, the status node is absent while the modal dialog is open. So whether a screen reader announces "Delta deleted." after the dialog closes is unproven. Check it with a real screen reader, not with the tree.

Dashboard charts: each chart is an image with a label, such as "Donut chart. N of M projects active, K paused." Its numbers sit in a "Show data as a table" disclosure under it, closed by default. The line chart's axis starts at 200 ms on purpose (the spread is what it shows); the visible note "The axis starts at 200 ms, not at 0." under it says so, and a screen reader reads it as plain text after the chart. The side nav marks the section in view with `aria-current="location"` while you scroll; a screen reader is not told when that changes (it reads the current state when you reach the link), which is expected. Each legend marks its series with a shape (a filled circle, a hollow square or a diamond) as well as a colour; the bars are filled (opened) and hollow (resolved), and the donut's Paused band is thinner than Active. Expected from the code, not yet heard.

Also check each component at 200% browser zoom (Ctrl and +) and with the system set to reduced motion.

## Results

| Date | Browser | Screen reader | Component | Pass? | Notes |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |
