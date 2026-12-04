# Testing

Automated tools catch only part of accessibility, so the strategy has four layers. Run the first two with one command: `npm test`.

| Layer | What it proves | Where | How to run |
| --- | --- | --- | --- |
| 1. Token tests | Every colour pairing meets the Contrast floor in light and dark, for `tokens.css` and every Storybook palette. | `src/tokens/tokens.test.ts` and `src/tokens/palettes.test.ts` (Vitest project `tokens`, Node), reading the pairs in `src/tokens/pairs.ts` | `npm test` |
| 2. Story tests | Each story renders, its `play` function passes, and axe finds no violation. Stories with a `...Dark` twin are checked in dark too. | `src/**/*.stories.tsx` (Vitest project `storybook`, Chromium via Playwright) | `npm test` |
| 3. Real-browser checks | What synthetic events cannot show: native `<dialog>` focus, real key presses, the focus ring of the first control of each component, reflow at 320 and 640 px for every `Components/*`, `Templates/*` and `Foundations/*` story (`Foundations/Palettes` included), reduced motion, forced colours, and each story keeping its own theme on a docs page. The list is under Layer 3. | `scripts/check-browser.mjs` (serves `storybook-static/` itself) | `npm run build-storybook && npm run check:browser` |
| 4. Manual | Screen reader behaviour and zoom, by a person. | [manual-checks.md](manual-checks.md) | Before a release |

`npm run check:tokens` runs right after lint and fails on a literal colour in component or template CSS (reads files only; `mask` declarations and the reasoned `ALLOWED` entries are exempt). Package checks sit beside these: `npm run build`, `npm run lint:package` (publint), `npm run check:package` (packs the tarball and installs it into an empty project: files shipped, strict type-check with `skipLibCheck: false`, every `tsx` example in the README compiled against that install, server render, CSS exports), `npm run build-storybook`. `npm run check:intro` (last in `verify`) fails when the Introduction page is out of date: the test and browser-check counts in `src/docs/verify-counts.json` must equal the last `npm test` (`.verify/vitest.json`, from Vitest's JSON reporter) and `npm run check:browser` (`.verify/check-browser.json`, written only by a run against the built Storybook), both without failures; and the Dashboard screenshots must match the hash of the sources they show (`src/docs/dashboard-shots.json`: Dashboard, component `.tsx`/`.css` without stories and tests, `tokens.css`, `.storybook/preview.css`). Fix with `npm run check:intro -- --write` (counts and today's date) and `npm run shots:intro` (builds Storybook, takes both screenshots with Playwright, records the hash). `npm run check:coverage` (after `build-storybook`) fails when a component folder is not named in the exports, stories, README, manual checks, the focus list in `check-browser`, a `check-browser` scenario (the label is "named in a scenario") or the PRD. It also fails when `src/index.ts` or a non-story file in `src/components/**` imports from a `templates` path, so a template cannot leak into the package. It checks that the names exist, not that the behaviour is right. CI runs layers 1 to 3, the package checks and `check:coverage`. `npm run verify` runs the layer 1 to 3 gates and the package checks in one command. Only layer 4 is by hand.

## Layer 1: tokens

- Pairings are a list of `[foreground, background, minimum]` in `src/tokens/pairs.ts`, separate from the colour values. The policy stays when values change. `tokens.test.ts` and the Colors story on `Foundations/Tokens` both read that list.
- The contrast function is calibrated against published WCAG examples (21:1, 4.48:1, 5.74:1), not against its own formula, so the test is not circular. It also reads `#RGB`, any case and surrounding spaces (the built Storybook minifies `#FFFFFF` to `#fff`), and throws on anything else instead of returning `NaN`.
- The test reads `tokens.css` with `node:fs`, because Vitest blanks CSS imports in Node.
- The `ThemeSwitch` story (`Foundations/Tokens`, browser) checks that setting `data-theme` changes computed token values.
- `color-scheme` is checked in both theme blocks (`describe('color-scheme')`).
- The shape tokens (radius, `font-display`) must be declared in `:root`. The test checks that they exist, not what they look like.
- `palettes.test.ts` (same project) checks `PALETTE_TOKENS` against the `cl-color-*` tokens in `tokens.css`. The default palette stores no values; `tokens.test.ts` covers it. For each of the other palettes in `palettes.ts` (Ink, Brick) it checks that the colour names match `PALETTE_TOKENS` exactly, that every value is a 6-digit hex, and that every pair in `pairs.ts` meets its floor in both themes. A new palette must pass it.

## Layer 2: stories

- **A story is a test.** The addon runs a smoke render plus the `play` function. Stories tagged `['!dev', '!autodocs']` (regression and internal checks) are hidden from the sidebar and the docs page but keep the `test` tag, so they still run, and they stay in `storybook-static/index.json`, so `check:browser` still opens them. The Introduction page's content is a hidden story too (`Internal/Introduction`, `Page` and `PageDark`), so axe checks it.
- **Seam first.** Before writing tests for a component, agree what is tested and through which public surface: roles and names, keyboard, states, axe.
- **Query like a user.** `canvas.getByRole('button', { name: 'Save changes' })`, not class names.
- **Share contracts.** Button's `keyboardContract` is one `play` function reused by several stories.
- **Dark twins.** Some states have a `...Dark` story (`globals: { theme: 'dark' }`) so axe checks contrast in both themes. Not every story has one.
- **Foundations pages.** `Foundations/Tokens` shows the colours. Its Colors story fails when any pair in `pairs.ts` shows `Fail` (below its floor) in the theme it renders. Its `ColorsBrick` and `ColorsInkDark` stories check that the page shows the palette's accent. `Foundations/Palettes` shows the three palettes as cards; its `Default` and `DefaultDark` stories check that each card shows its own palette's accent, and its `UnderBrick` story checks the same with the toolbar set to Brick, so a card cannot inherit the toolbar's palette. `Foundations/Typography`, `Foundations/Spacing`, `Foundations/Shape and elevation` and `Foundations/Motion` show their tokens, and each has a `...Dark` twin.
- **Timeout.** `vite.config.ts` sets `testTimeout` to 30 s for the `storybook` project, because the Dashboard story once hit the default limit on a busy machine.
- **A11y mode is `error`.** `.storybook/preview.tsx` makes an axe violation fail the test. It has been shown to bite: a button without an accessible name fails with `button-name`.
- **Measure layout when layout is the claim.** `ErrorKeepsLayout` compares heights with and without an error.
- **Select, Textarea, Switch.** Each has light and dark stories for default, error (Switch: on) and disabled. Select checks the native element, the merged description, the reserved error line and the drawn arrow. Textarea's `WithCount` types key by key and checks that the polite status changes only at 10 characters left and at the limit, not on every key. Switch checks the role, Space, the knob's side and the check, and that the name has no On/Off. TextField's own stories still pass on the shared `Field`.
- **Table, Alert, VisuallyHidden.** Table's stories sort with real-looking keys (user-event Tab, Enter, Space), check `scope`, `aria-sort`, the numeric order, the scroll box (a named region with `tabindex` only while it scrolls) and the stacked layout. Alert's `Status` and `Urgent` stories check that the live region is in the page and empty before the button is pressed, and that the same node is filled after. VisuallyHidden checks the 1px clipped box and that the hidden text names an icon-only button.
- **Settings form journey.** `Templates/Settings form` `Invalid` submits the empty form and checks the summary (focused, `role="alert"`, four links in page order) and each field's error and description. `Journey` follows a summary link into the field, shows that typing neither adds nor removes an error until the value is right, that blur checks again, that the summary keeps its list until the next submit, and that a successful save fills the status and leaves focus on Save. `ResetAsksFirst` and `DeleteAsksFirst` check the confirmations.
- **Dashboard journey.** `Templates/Dashboard` `Default` runs one journey (search, status filter, pause, delete, Settings, section links, Account). It checks roles and names only: the column order (Project, Status, Actions), `aria-current` on the section link followed last, heading levels, the chart labels (`role="img"`), and the donut's ring segments against the active and paused counts.

## Layer 3: real-browser checks

`scripts/check-browser.mjs` serves `storybook-static/` itself and takes about a minute. It checks:

- **Keys:** Dialog (focus starts on the first control that can take focus, which is the safe action in a default Dialog; Tab and Shift+Tab wrap through the × button; Escape closes; focus returns to the opener; disabled controls and hidden inputs are skipped; a long Dialog reopened starts at its top); a Dialog that starts on an Accordion heading, on a checked radio or on the selected tab (Shift+Tab reaches × and Tab returns to that stop); Tabs (Tab, arrows, End, wrap; Home is not in the real-key check); MenuButton (opens, Escape, ArrowDown, Tab closes it; inside a Dialog, Escape closes only the menu; with no items the trigger takes Tab, and Enter, Space and the arrows do not open it); Button (Enter and Space each click); Checkbox (Space checks it); RadioGroup (one tab stop, arrows choose); Accordion (Enter opens, Space closes).
- **Focus ring:** the first control of twelve components (Table's first sort button, Select, Textarea and Switch included), normal and under forced colours. Under forced colours the selected Tabs underline differs from the idle ones, and an empty MenuButton trigger uses GrayText, so it looks disabled.
- **Card edges under forced colours:** five cards (the Dialog, an Accordion item, the MenuButton menu, and the Dashboard's card and band) and `Badge` (`info`, `success`, `danger`) each have a solid 1px border that is not transparent and differs from the background; `Badge` also keeps a distinct `aria-hidden` icon per variant and stays skipped by real `Tab`. Forced colours drop the box shadow and soft backgrounds, so the border and `currentColor` icon are what remain.
- **Built Colors page:** `Foundations/Tokens` Colors, ColorsDark and ColorsBrick in `storybook-static/` show no `NaN`, a ratio on every contrast card, no `Fail`, and every colour as `#RRGGBB`. The dev-server story tests cannot see this: only the build minifies the CSS.
- **MenuButton on a 320 px screen:** `open-light`, `long-labels`, `width-caps-at-screen` and `at-right-edge`, each with root font 16 px and 32 px (200% text), menu reopened after the text size changes: the open menu stays inside the screen and the page does not scroll sideways.
- **Reflow:** every `Components/*`, `Templates/*` (`Overview` and `Default` included) and `Foundations/*` story, read from `storybook-static/index.json`. A dark story is skipped when its light twin exists. Each story loads at 640 px, then is resized to 320 px.
- **Motion per component:** Button, Checkbox, RadioGroup, Tabs, Dialog, MenuButton and Accordion each move by default (a transform transition or animation, or the Accordion height) and have no transform motion with reduced motion (a fade may stay), read from computed styles right after the interaction. The Tabs underline ends under the tab chosen with End. Escape removes `[open]` and returns focus to the opener at once, the dialog stays drawn while it fades, and is hidden after. Under forced colours the Tabs bar is not drawn.
- **Table:** real Enter and Space on the sort buttons set `aria-sort` on one header and reorder the rows (numbers as numbers); the wide story at 320 px does not scroll the page, Tab reaches its scroll box (a region named by the caption, with a ring) and a real ArrowRight scrolls it; the stacked story at 320 px with 200% text stacks, keeps every sort button on screen, and sorts with Enter.
- **Alert:** in stories with no play, the `status` and `alert` regions are in the page and empty, a real Enter fills the same node and focus stays on the button; the box moves in by default and only fades with reduced motion; under forced colours each variant keeps a solid, visible 1px border and its own icon.
- **VisuallyHidden:** a real Tab reaches the icon-only button named by the hidden text, which is a 1px clipped box.
- **Select, Textarea, Switch:** a real Tab reaches the native select and a typed letter chooses by type-ahead; 40 real key presses in a counted Textarea change its polite status only twice (10 left, 0 left) and the browser stops at `maxLength`; a real Space turns a Switch off (Enter does not), moving the knob and hiding the check; under forced colours on and off differ in track and knob; each fits 320 px with 200% text. The Switch knob moves by default and not with reduced motion; disabled Select, Textarea and Switch (off and on) reach 3:1 in dark.
- **Settings form template:** at 1280 px and at 320 px with 200% text, a real Enter on Save with empty fields moves focus to the error summary (with a ring); four fields are invalid; nothing scrolls sideways and no word is split; Tab reaches the first summary link and Enter moves focus into Name; a real click on the Email link focuses Email; typing, a type-ahead letter in Time zone and Space on the terms box remove every error; Enter on Save fills "Success: Settings saved." and leaves focus on Save. At 1280 px, Enter on Reset opens a confirmation on Keep editing and Escape returns to Reset with the fields kept. Its cards keep a 1px border under forced colours.
- **Dashboard Settings:** at 320 px with 200% text, no sideways scroll and no word split in the panel; a real Space turns a switch on and a real Enter on Save fills the "Settings saved." Alert that was in the page from the start.
- **Dashboard table and status:** at 320 px with 200% text, Enter twice on Project sorts the stacked rows Z to A without sideways scroll; a real delete puts "Success: Cobalt deleted." into the status region that was in the page, empty, from the start.
- **Dashboard section links follow the scroll:** at 1280 px, with reduced motion, and at 320 px with 200% text: Summary is current at the top, a real Enter on "Review paused projects" makes Workspace current, End makes Help current and Home brings Summary back, with exactly one current link.
- **Fonts are self-hosted:** opening a Dashboard story makes no request to another origin, Instrument Sans and DM Mono come as woff2 from the same origin, and both are loaded.
- **Tabs wrap at 320 px with 200% text:** in the Dashboard, with and without forced colours, the tab list wraps (no scroll inside it), every tab is on screen, a real ArrowRight moves to Settings, the sliding underline ends under Settings on its row, and under forced colours Settings keeps its own underline with no bar.
- **Dashboard at 320 px with 200% text:** `overview` and `default` with the root font at 32 px have no horizontal scroll, and no visible word is split across lines (each word is a Range; more than one line box fails). This is QA BUG-1.
- **Disabled controls in dark:** the dark Disabled stories of Button, TextField, Checkbox (unchecked and checked) and RadioGroup: the control's border and its label reach 3:1 against the page, measured from the computed colours, and Checkbox and RadioGroup draw their own box (`appearance: none`).
- **Dashboard template:** at 320 px, with real keys. The Account menu and the "Actions for Cobalt" menu each open with no horizontal scroll (overflow is measured while a menu is open, not while the dialog is open). A real Escape closes the Account menu and returns focus to "Account". Enter on "Actions for Cobalt", End, Enter opens the delete dialog with focus on "Keep project"; a real Escape closes it and returns focus to "Actions for Cobalt".
- **Layout:** Dialog actions take the full width at 320 px; a Dialog with an unbroken title wraps it inside the dialog at 320 px; the Tabs fade appears only when tabs overflow; a Tabs panel with an unbroken word wraps it inside the panel at 320 px; a long Dialog at 320 × 480 scrolls under a real wheel, and the page behind does not scroll; the TextField error is in `aria-describedby`; Button keeps its width while loading.
- **Motion:** reduced motion stops the spinner, makes the dialog only fade, and turns off the Button press and Accordion chevron transitions.
- **Docs page:** each story keeps its own theme.

## Writing a test for a new behaviour

1. Agree the seam.
2. Write the story or test and watch it fail for the right reason.
3. Implement until it passes.
4. For a policy test (like contrast), break the input once to prove the test fails.
5. Run the full suite more than once if timing or animation is involved.

## Traps

- `user-event` is synthetic. It does not drive native Escape or Tab on a `<dialog>`; `Dialog` handles those keys itself and layer 3 covers the real thing.
- `user-event` moves Tab from the element that had focus when the key went down. If a component removes that element on Tab (MenuButton closes its menu), the story cannot show where focus lands. Check it with real keys in layer 3.
- `toBeVisible()` on an animating element is flaky (opacity starts at 0). Check the `open` attribute instead.
- Vitest blanks CSS imports in Node. Read the file as text.
- Chromium may serialise a computed `to right` gradient as `90deg` (and `to left` as `270deg`). Match both with a regex, not a string.
- A docs page renders many stories in one document. Anything global (like `data-theme` on `<html>`) is shared, so the story rendered last wins. The story tests cannot see this, because they run one story at a time; `check:browser` has a docs-page check for it.
- A story with a `play` function runs it on load, also in the iframe that `check:browser` opens. The state you see is the state after `play` (the `OverflowHint` story ends scrolled to the last tab).
- axe only sees the state after `play`; hidden panels and an open menu or dialog are not checked in a template.
- A browser check that cannot fail proves nothing. After writing one, break the code once and watch it fail.
- On Arch-based systems install the browser with `npx playwright install chromium`.
- `tsc` keeps side-effect imports in `.d.ts` files, so `import './Button.css'` once leaked into the published types and broke consumers who do not set `skipLibCheck`. `scripts/strip-css-imports.mjs` removes them, and `check:package` type-checks with `skipLibCheck: false` to catch a return.
- `npm pack --json` prints an array on npm 10 (Node 22 in CI) and an object keyed by package name on npm 12. Read both.
- `user-event` cannot toggle a native `<details>`, so Accordion's Enter and Space are proven only by layer 3.
- Chrome makes a scrollable element the initial focus of `showModal()`. That is why Dialog scrolls itself, not a wrapper inside it.
- The 320 px reflow check resizes a page that loaded at 640 px. That is the same layout pass as zooming from 200% to 400%.
- `check:browser` reads `window.__STORYBOOK_PREVIEW__.storyRenders`, an internal Storybook 10 API. If it changes, the scenario fails at its 20-second timeout.

## Limits

- Chrome drops a Home or End key pressed while a smooth scroll is still moving (until its `scrollend`). A check that sends two scroll keys in a row waits for `scrollend` in between; otherwise it flakes, mostly at 320 px where the page is tallest.
- Storybook 10.6 logs `The 'ariaLabel' prop on 'PopoverProvider' will become mandatory in Storybook 11` in the manager (the Storybook UI around the stories), on every page. It comes from Storybook's own toolbar code, not from a story or a component here, and no check fails on it. Leave it: there is nothing in this repository to label. When upgrading to Storybook 11, check that the warning is gone, and that the Theme and Palette toolbar menus still have accessible names (their popovers are the ones it is about).
- On Node 20, Vitest 5's summary printer crashes on a failed test (`Map.groupBy is not a function`), so the failure message is hidden. CI uses Node 22. Locally, read `.verify/vitest.json` (written by `npm test`), which has every failure message.

- axe finds only part of WCAG issues, so layers 3 and 4 are required, not optional.
- No visual regression testing. Visual changes are reviewed in Storybook.
- README `tsx` examples are compiled by `check:package` against the installed package, not run. A snippet can compile and still do the wrong thing.
- `.storybook/` is typechecked by `npm run build`, not by the tests.
- RTL is not tested, and the browser checks run in Chromium only.
- Contrast is tested only for the pairs in `pairs.ts`. Hover has no story of its own, forced colours use system colours, the Dialog `::backdrop` is a literal, and the Dashboard chart colours are not measured under forced colours. `manager.ts` is not measured and does not change with a palette.
- The Palette toolbar has not been checked by hand in the UI. The docs-page path (palette on each story's wrapper) was checked with a one-off script, not by an automated test.
- Manual screen reader results are still empty.

## Release checklist

1. CI is green.
2. `npm run check:browser` passes against a fresh `build-storybook`.
3. The screen reader table in `manual-checks.md` has a row for this release.
4. `npm run check:package` passes. It also checks that the tarball holds only `dist`, the README, the LICENSE and `package.json`.
5. `npm run check:coverage` passes against the same fresh `build-storybook`.
