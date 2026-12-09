# Product requirements

Status as of 2026-10-17. Terms such as Token, Theme, Pairing and Contrast floor are defined in [CONTEXT.md](../CONTEXT.md).

## Problem

Many UI kits look right and still fail with a keyboard or a screen reader. The people who depend on those find out first. This library makes accessibility the product: components are built on native elements, tested for keyboard use and ARIA, and colour contrast is enforced by tests instead of by eye.

It is also a portfolio piece. Every claim (keyboard works, contrast holds, the package is clean) should be checkable by running one command.

## Goals

1. Sixteen components that work by keyboard (interactive controls), screen reader, zoom and reduced motion: Button, TextField, Tabs, Dialog, Checkbox, RadioGroup, Accordion, MenuButton, Badge, Table, Alert, VisuallyHidden, Select, Textarea, Switch, Combobox.
2. Every claim has a gate: lint, build, publint, token tests, story tests with axe (dark too, for stories with a dark twin), and a real-browser check.
3. A small typed API a developer can learn from one README section per component.
4. A package that can be published to npm without surprises.
5. Learn TypeScript on a real codebase.

## Non-goals (0.x)

- A full UI kit. Complex widgets (DatePicker, nested menus, a multi-select or async combobox) are out. If one is ever needed, wrap React Aria or Radix and say so in the README. The single-choice Combobox is the exception (stage 13, see Decided).
- Tailwind, CSS-in-JS, or a runtime theming engine.
- Automatic `prefers-color-scheme`. The consumer picks the theme with `data-theme`.
- Visual regression service (Chromatic).
- CommonJS output. The package is ESM only.
- Translations and i18n beyond the overridable labels (`closeLabel`, `requiredLabel`, `variantLabel`).
- Page templates live only in Storybook, as a demo. They are not exported and not in `dist`.

## Users

- **End users of apps built with the library:** keyboard-only, screen reader (Orca on Linux is the planned check; the manual pass has not been run yet), browser zoom up to 400%, reduced motion, forced colours.
- **Developers:** React 19 teams that want accessible parts without a styling framework. They import two stylesheets and use typed components.
- **Reviewers:** open Storybook, run `npm test`, read these docs.

## Requirements

### Cross-cutting

| ID | Requirement | Enforced by |
| --- | --- | --- |
| X1 | Every interactive element can be reached and used with the keyboard alone. | Story `play` tests, `check:browser` (real key presses) |
| X2 | Text contrast is at least 4.5:1. Control borders, the focus ring and chart colours are at least 3:1. Both themes. | `src/tokens/tokens.test.ts` and `src/tokens/palettes.test.ts`, pairs from `src/tokens/pairs.ts` |
| X3 | The focus ring is always visible and survives forced-colours mode. | `check:browser`: the ring on the first control of each component, normal and under forced colours. axe does not check focus rings, and no other control is checked for one |
| X4 | Meaning never rests on colour alone (icon, shape or text as well). | Review, stories |
| X5 | Motion respects `prefers-reduced-motion`. | `check:browser` |
| X6 | No horizontal scroll at 320 CSS px. | `check:browser` |
| X7 | Native elements first. ARIA only where no native element does the job. | Review |
| X8 | Light and dark through `data-theme`. The library never writes to the consumer's `:root` unasked, so tokens ship as a separate file. | Package `exports` |
| X9 | React 19 as a peer dependency. ESM. Types included. | publint, build, `check:package` |

### Components

| Component | Requirements |
| --- | --- |
| **Button** | Variants `primary`, `secondary`, `danger`. Sizes `md`, `lg`. `type="button"` by default. A disabled button is skipped by Tab. `loading` sets `aria-busy`, keeps focus, ignores click, Enter, Space and form submit, and keeps the button width. Native attributes and `ref` pass through. |
| **TextField** | Visible label, with "(required)" written in words (`requiredLabel` translates it; it is added after the label with one space, so it includes its own brackets). Optional hint. `error` comes from the consumer; the component never validates. `aria-describedby` (hint, then error, then the consumer's ids). `aria-invalid` is set by an error and wins over the consumer's value. The error has an icon and text, and sits in a slot that reserves one line of height. `id` is generated unless given. |
| **Tabs** | `label`, `items`, `value` (controlled) or `defaultValue`, `onChange`. One tab stop for the whole list. Left and Right Arrow wrap; Home and End jump. Selection follows focus. Panels are hidden, not unmounted, so `aria-controls` always resolves. A panel of text is focusable; a panel that holds a control is not, so Tab goes to the control. Edges fade when tabs are scrolled out of view. When two tabs cannot sit side by side (the widest tab is more than half the list, as at 320 px with 200% text), the tabs wrap onto more rows instead of scrolling. |
| **Dialog** | Native `<dialog>` opened with `showModal()`. Controlled by `open` and `onClose`. Escape and the × button in the corner call `onClose`. Tab and Shift+Tab cycle inside, the × included, through the browser's own tab stops: disabled controls, hidden inputs, elements with `tabindex="-1"` (an unselected Tabs tab) and an unchecked radio in a group that has a checked radio are skipped. Focus on open lands on the first such control (normally the first action; a control in `children` can come first, such as the selected tab or the checked radio). A long Dialog opens at its top. Focus returns to the opener. A click on the dimmed page does nothing. Named by the title, described by the description. The × is named by `closeLabel`. Actions go full width below 30rem. |
| **Select** | Native `<select>`, never a custom combobox: the browser's own list, keys and type-ahead. Options are `<option>`/`<optgroup>` children. Label, hint, error, `required`, `requiredLabel`, `aria-describedby` (hint, error, then the consumer's) and `aria-invalid` (the error wins) come from the frame TextField uses, with the same reserved error line. The browser's arrow is replaced by one drawn in the text colour (muted when disabled, a system colour under forced colours). Disabled is the dashed TextField look. `ref` reaches the select. |
| **Combobox** | WAI-ARIA "editable combobox with list autocomplete", manual selection, no dependency. A native text input with `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded` (true only while options show) and `aria-controls` pointing at a `role="listbox"` named by the label. The highlight is `aria-activedescendant`; DOM focus never leaves the input. Typing filters by "contains" in any case and opens the list with nothing highlighted; a polite status says "N results" or "No results" 500 ms after typing stops (`resultsLabel` translates it). ArrowDown and ArrowUp open on the first or last option, move, skip disabled options and wrap; Alt+ArrowDown opens without a highlight; Alt+ArrowUp and Enter choose and close; Escape closes, and on a closed list clears the field; Home, End, Left and Right move the text cursor; Tab closes without choosing (an earlier choice stays). Editing the chosen text clears the value. A press outside closes; a press on an option chooses it and keeps focus in the input. The arrow button is not a tab stop (`toggleLabel`). Field frame as TextField (`label`, `hint`, `error`, `required`, `requiredLabel`, `announceError`); `options` (`value`, `label`, `disabled`), `value`/`defaultValue`, `onChange(value)`, `name` (a hidden input with the value). The list sits under the field at its start edge, as wide as the field, at most `min(18rem, 45vh)` tall, and scrolls. The chosen option has a tick and bold text; the highlighted one a start-edge bar and a tint (an outline under forced colours). |
| **Textarea** | Native `<textarea>` in the same frame as TextField and Select (one shared `Field`, not a copy). `rows` (default 4), `resize: vertical` only. With `maxLength` and `showCount`: a visible count of characters left, in the description; a polite status, empty at first, that changes only when the text enters the last 10% (at least 10 characters) and when it reaches the limit, so typing does not flood a screen reader. `countLabel` translates it. Controlled or uncontrolled. `ref` reaches the textarea. |
| **Switch** | Native `<input type="checkbox" role="switch">` inside its visible label (the accessible name; no On/Off text). Space toggles; Enter does not. The state shows as the knob's side and a check in the knob when on, not colour alone, also under forced colours (system colours). The knob slides over 150 ms; no motion with reduced motion. Disabled: a dashed track on the page colour, muted knob and label (3:1 or more in dark). Optional `hint` as the description. `ref` reaches the input. |
| **Checkbox** | Native checkbox inside its label. `checked` or `defaultChecked`. Space toggles; a click on the label toggles. `hint`, `error` (marks it invalid), `requiredLabel`. `ref` reaches the input. |
| **RadioGroup** | Native radios in a `fieldset` with a `legend`. `value` (controlled) or `defaultValue`, `onChange(value)`. One tab stop; arrow keys choose. `name` (generated unless given), `disabled`, `required`, `requiredLabel`, `hint`, `error`, `orientation` (`vertical` default, `horizontal` for a short filter on one row that wraps when narrow). |
| **Accordion** | Native `details` and `summary`. Each section opens on its own. No state of its own. |
| **MenuButton** | WAI-ARIA menu button pattern. `aria-haspopup`, `aria-expanded`, `role="menu"` named by the trigger. ArrowDown opens on the first item, ArrowUp on the last; arrows, Home and End move and wrap. Escape and a choice return focus to the trigger. Tab and a press outside close the menu. If the focused item is removed while the menu is open, focus moves to the last item, or to the trigger when the menu closes. `onSelect(id)`. With empty `items` the trigger is `aria-disabled` (not `disabled`): it stays in the Tab order and does not open. Escape stops at the menu, so an enclosing Dialog stays open. |
| **Table** | Native `<table>` with a required `caption` (`captionHidden` hides it on screen only). Column headers are `<th scope="col">`; a column with `rowHeader` renders `<th scope="row">`. A column with `sortValue` gets a native button in its header; Enter, Space or a click sorts ascending, then descending, and the sorted header has `aria-sort`. Sorting is uncontrolled (`defaultSort`) or controlled (`sort`, `onSortChange`); numbers in text sort as numbers. `empty` fills one row when there are none. Too narrow for its columns, the table scrolls inside its own box (`narrow="scroll"`, default), which is a tab stop and a region named by the caption only while it scrolls; or it stacks each row below 24em (`narrow="stack"`) with the sort buttons kept on screen, and writes out the table roles. The page never scrolls sideways at 320 px with 200% text. `ref` and `div` attributes reach the outer box. |
| **Alert** | A live region, `role="status"` (default) or `role="alert"`, rendered empty before its message so the message is announced when it is put in. Variants `info` (default, also the runtime fallback), `success`, `warning`, `error`, each with its own `aria-hidden` icon shape, a visually hidden `variantLabel` read first, and a 1px `currentColor` border that forced colours keep. Optional `title`. Does not take focus. Fades in and drops 4px on arrival; only fades with reduced motion. `ref`, `id` and `div` attributes reach the live region. |
| **VisuallyHidden** | A `<span>` with the `visually-hidden` class (also exported in `index.css` for other elements): a 1px box clipped to nothing, still in the accessibility tree. `ref` and `span` attributes pass through. |
| **Badge** | Non-interactive `<span>` requiring `children`. Variants `info` (default, also runtime fallback), `success`, `danger`. Each variant renders an `aria-hidden="true"` icon, a visually hidden `variantLabel` (`Info`, `Success`, `Danger` by default; `""` to omit) so status is exposed programmatically and never rests on colour alone, and a 1 px `currentColor` border under forced colours. Native span attributes and `ref` pass through; `aria-label` and `aria-labelledby` require a valid `role`. |

## Acceptance

A change is done when CI is green: `npm run lint`, `npm run check:tokens`, `npm run build`, `npm run lint:package`, `npm run check:package`, `npm test`, `npm run build-storybook`, `npm run check:coverage`, `npm run check:browser`. Before a release, the screen reader table in [manual-checks.md](manual-checks.md) is filled in.

## Status

| Item | State |
| --- | --- |
| Spike, tokens, Button, TextField, Tabs, Dialog | Done |
| README usage examples | Done |
| Real-browser keyboard, reflow, reduced motion, forced colours checks | Done (2026-10-15), `npm run check:browser` (about a minute), also run in CI |
| UI/UX mockup (six artboards: overview, foundations, four components) | Done as a design file outside the repo. Token names there are short (`--ac`); the code names in `tokens.css` are the real ones |
| Screen reader pass (Orca) | Pending, run by hand |
| Distribution | GitHub only for now; not published to npm (`private: true`) |
| npm release | Deferred: needs an npm account (per the comment in `release.yml`), a free npm name (`storybookui` is the planned name, availability not checked), and removing `private`. `repository`, `homepage` and `bugs` are set. `release.yml` is manual until then |
| Storybook demo on GitHub Pages | Live (2026-10-12) at https://syafrianahmad.github.io/storybook/, deployed by `pages.yml` on pushes to `main` |
| Checkbox, RadioGroup, Accordion, MenuButton; Tabs `value`; Dialog close button | Done (2026-10-12). Checkbox, RadioGroup, Accordion and MenuButton each have light and dark stories. README examples compiled by `check:package` |
| Dashboard template (Storybook only) | In progress: being restyled under the stone and bottle-green palette (2026-12-04; it replaced the peach and indigo "Arah D"). The 2026-10-17 version was Done, with a dark twin, reflow and a real-key scenario at 320 px in `check:browser`. Screen reader announcements are not yet heard (see `manual-checks.md`) |
| Settings form template (Storybook only) | Done (2026-12-04): `Templates/Settings form` uses TextField, Textarea, Select, RadioGroup, Switch, Checkbox, Button, Alert, Dialog, MenuButton, Table and Badge in one form. Validated on submit (see Form validation in DESIGN-SYSTEM.md); stories `Empty`, `Invalid`, `Journey` with dark twins, and a real-key scenario in `check:browser` at 1280 px and 320 px with 200% text. Not yet heard with a screen reader |
| Foundations/Tokens pages and visual direction (stone and bottle green, 2026-12-04) | Tokens and Foundations pages: Done. Eight component CSS files and the Dashboard template: In progress. Forced-colours checks in `check:browser` cover the focus ring and card edges, but no run on the new palette is recorded here. Colour blindness is not checked |
| Select, Textarea, Switch | Done (2026-12-04), with light and dark stories (default, error, disabled), story tests, real-key, forced-colours and 320 px checks in `check:browser`, types and server render in `check:package`. TextField, Select and Textarea share one `Field` frame. The Dashboard Settings tab uses all three. Not yet heard with a screen reader |
| Table, Alert, VisuallyHidden | Done (2026-12-04), with light and dark stories, story tests, real-key and forced-colours checks in `check:browser`, and README examples compiled by `check:package`. The Dashboard uses all three (projects table with sorting, the Projects and Settings status messages). Not yet heard with a screen reader |
| Right-to-left for Tabs and Switch; one announcement on a failed submit | Done (2026-12-04, stage 10): Tabs' underline, arrows and edge fades and Switch's knob and hint follow `dir="rtl"`, with RightToLeft stories and a pixel and real-key check in `check:browser`. Field errors take `announceError` (TextField, Select, Textarea, Checkbox, RadioGroup); the Settings form uses it so only its summary is an alert on submit. Other components are not checked in right-to-left text; the fix is not yet heard again with Orca |
| Foundations: copy, Used by, rules, Focus & States, Layout & Reflow (Storybook only) | Done (2026-12-04, stage 10): a copy button and a generated "Used by" line under every token, Do and Don't rules on Spacing, Typography, Shape and elevation and Colors (with the allowed text pairs and their ratios), and two new pages. Light and dark stories, axe, real-key, forced-colours and 320 px with 200% text checks. Every token is used by a component or template; the two unused ones were removed (see Decided). Not yet heard with a screen reader |
| Foundations: Right-to-left & language, Target size, User preferences, Data visualization, Writing for the interface (Storybook only) | Done (2026-12-05, stage 11): five pages, each with Default and DefaultDark stories, axe, and checks in `check:browser`. Numbers and lists are read from the CSS, the DOM or the sources. Fixed: the Settings form's error summary links were 20 px tall (passing 2.5.8 only by spacing) and are 24 px or more now; its "Reset" button is "Reset all fields"; a Textarea story's error "Too short." says the fix. No physical left or right in the CSS needed a fix. More contrast, colour scheme and reduced transparency are not supported (see Open questions). |
| Docs, sidebar and Introduction (stage 12, Storybook only) | Done (2026-12-05): the StorybookUI logo and favicon; docs pages in Instrument Sans and in the toolbar's theme; one docs template for all fifteen components (lead, example, variants, when to use, keyboard, ARIA, props), each keyboard and ARIA row tied to a test; JSDoc on every prop; 3 to 6 stories per component in the sidebar; an Introduction with live components, an install note (source only) and a stat row; Dashboard screenshots checked against the built Dashboard; the Colors page with section links, folded Used by and one contrast matrix. Every `h1` is sans 600; the serif token was kept unused, then removed in stage 13 (see Decided). Not yet heard with a screen reader |
| Stage 13: font-display removed, 16 px favicon, docs spacing, Colors matrix at 1280 px, Combobox | Done (2026-12-05): `--cl-font-display` removed (a Breaking changeset); a favicon drawn for 16 px (2 px ring, 1 px gap, 8 px fill, a dark-scheme colour) with a 16 px PNG, checked in the build for status and type; the component docs pages have one rhythm (space-2 under the title, space-8 between blocks); the contrast matrix fits at 1280 px without scrolling (checked by `check:browser`). Combobox with light and dark stories, play tests for every key, axe, real keys, right to left, forced colours and 320 px with 200% text in `check:browser`, types and server render in `check:package`, and a row on Focus & States, Target size, Right-to-left and Motion. Not used in the templates: their time zone list has four options, where Select is the better fit. Not yet heard with a screen reader (`aria-activedescendant` support varies) |
| Palette picker (Storybook only) | Done (code and tests): toolbar in `.storybook/preview.tsx`, palettes in `src/tokens/palettes.ts`, tests in `palettes.test.ts`, and the `Foundations/Palettes` and Colors palette stories. Not yet checked by hand in the UI (see `manual-checks.md`) |

## Open questions

- The npm scope, and the product name.
- Checkbox and RadioGroup errors: reserve room for them, as TextField does, or keep the layout as it is?
- RTL: in scope for 0.x, or a non-goal? Tabs and Switch follow `dir="rtl"` (stage 10), and stage 11 checks the error icon, Checkbox, Radio, Alert, Select and MenuButton in right-to-left text too. Not checked: the Dashboard's charts, which are not mirrored (their SVG runs left to right in both directions), and screen reader speech in right-to-left text.
- `prefers-contrast: more` is not supported: no rule reads it. The palette meets WCAG AA; add a higher-contrast variant (stronger borders, no muted text)? Owner decision.
- `prefers-color-scheme` is not followed by itself: the theme is `data-theme`, which the app sets. Should the library ship a default that follows the system (a `@media` block in `tokens.css` for elements with no `data-theme`)? Owner decision.
- `prefers-reduced-transparency` is not supported: no rule reads it. Only the Dialog backdrop is see-through (a 60% scrim). Make it opaque under that setting?
- Pin the other GitHub Actions (checkout, setup-node, Pages) to commit SHAs too? `changesets/action` is pinned (v1.9.0).
- Two changesets exist: `first-release.md` (patch) and `more-components-and-controlled-tabs.md` (minor). Which to keep, and which bump?
- Screen reader pass (Orca): not run yet.
- Should MenuButton accept `aria-label`? Without it, the Dashboard template names each trigger through its children ("Actions", plus visually hidden text "for Atlas").
- Should Dialog take a prop for where focus goes on close? Today the app moves focus itself after it deletes the row that opened the dialog.
- MenuButton's menu lines up with the trigger's end when the start would leave the screen, so the Dashboard template keeps its Actions column last (Project first, 2026-12-04). Should it also open upwards near the bottom edge?
- Should Tabs' panel padding be a prop? It is fixed (`--cl-space-6`), and an app can change it only by overriding the internal `.tabs__panel` class.
- The new palette (highlight, sun, chart colours): `check:browser` checks the focus ring and card edges under forced colours, not the Dashboard charts' system colours, and no run is recorded. Colour blindness is simulated (Foundations/Data visualization, stage 11), not checked with people who have it.
- Tokens used only by the Dashboard template (`highlight`, `sun`, `chart-1` to `chart-3`) ship in `dist/tokens.css`, though the template is not in the package. Move them to `src/templates`, or keep them in the package? Owner decision. Each Storybook palette in `palettes.ts` copies these tokens too, so a move changes `PALETTE_TOKENS` as well.
- Palettes change colours only. Should a palette also change radius or shadow? Owner decision.
- Nothing fails when two files differ only by letter case. Should `check:coverage` scan the disk for such pairs? Proposal, not decided.
- Is `max-width: 90rem` the right cap for the Dashboard, or should the template be narrower?

## Decided

- 2026-12-05 (stage 13): `--cl-font-display` (the serif stack `ui-serif, Georgia, 'Times New Roman', serif`) is removed from `tokens.css`. Since stage 12 every `h1` is Instrument Sans 600, so nothing used it. The owner's decision; a breaking change to `dist/tokens.css` (see the changeset `remove-font-display`).
- 2026-12-05 (stage 13): a Combobox joins the library, built in-house with no dependency, after the owner asked for it. It follows the WAI-ARIA editable combobox with list autocomplete and manual selection: Tab never chooses the highlighted option. Multi-select, free text, option groups and async loading stay out of scope.
- 2026-12-05: `--cl-color-chart-4` (a spare fourth chart series) and `--cl-space-16` (a 4rem spacing step) are removed from `tokens.css`, every palette in `palettes.ts` and `pairs.ts`. No component or template used them, and `npm test` now fails for any token that nothing uses. The owner's decision; a breaking change to `dist/tokens.css` (see the changeset `remove-unused-tokens`).
- 2026-12-04: the library exports a visually-hidden utility (`VisuallyHidden` and the `visually-hidden` class). The Dashboard template uses it instead of its own class. Badge keeps its own internal class for its hidden label, so its markup does not change.

## Risks

- axe catches only part of WCAG. The manual checks are the other half.
- README examples are compiled by `check:package` in CI, but never run.
- `check:browser` relies on a Storybook 10 internal API (`window.__STORYBOOK_PREVIEW__.storyRenders`). If it changes, a check fails on its 20-second timeout.
- Browser tests run in Chromium only.
- GitHub Actions other than `changesets/action` are pinned to major tags, not commit SHAs.
