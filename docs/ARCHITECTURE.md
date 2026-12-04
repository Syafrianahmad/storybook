# Architecture

## Shape of the repo

```
src/
  index.ts              public API: components and their prop types
  components/<Name>/    <Name>.tsx  <Name>.css  <Name>.stories.tsx
  templates/<Name>/     <Name>.tsx  <Name>.css  <Name>.stories.tsx  Storybook only: never exported, not in dist
  tokens/               tokens.css (source of truth for the package), pairs.ts (contrast pairings), contrast.ts, parse.ts,
                        tokens.test.ts, TokenDocs.tsx and TokenDocs.css (Foundations page frame),
                        palettes.ts and palettes.test.ts (Storybook-only colour palettes),
                        Foundations stories (Tokens, Palettes, Typography, Spacing, ShapeAndElevation, Motion)
.storybook/             main.ts, manager.ts (Storybook UI theme), preview.tsx (Theme and Palette toolbars, fonts, a11y mode), preview.css
scripts/check-browser.mjs      real-browser checks against storybook-static/
scripts/check-package.mjs      packs the tarball, installs it in an empty project, compiles the README examples
scripts/check-coverage.mjs     names each component folder in the exports, stories, README, manual checks, check-browser (focus list and a scenario) and the PRD. Names only, not behaviour
scripts/strip-css-imports.mjs  removes CSS imports from the emitted .d.ts files (build step 4)
docs/                   these documents
.github/workflows/      ci.yml, pages.yml, release.yml
.changeset/             release notes and versioning
```

There is no app entry point. The leftovers of the Vite template (`App.tsx`, `main.tsx`, `index.html`, `src/assets`, `public/`) were removed on 2026-10-12. Storybook is where components and page templates run. Templates are examples and are not part of the package.

## How the pieces connect

```mermaid
flowchart LR
  T[tokens.css<br/>--cl-* values] --> C[Component CSS<br/>var--cl-*]
  P[pairs.ts<br/>contrast pairings] --> TT[tokens.test.ts<br/>both themes]
  P --> FT[Foundations/Tokens<br/>Colors page]
  T --> TT
  T -.->|light values copied by hand| M[.storybook/manager.ts]
  T -.->|palettes keep own values| PL[palettes.ts<br/>Storybook only]
  C --> X[Component .tsx]
  X --> I[src/index.ts]
  I --> L[dist/index.js + index.css + .d.ts]
  T -->|cpSync| D[dist/tokens.css]
  X --> S[Stories + play tests]
  S --> V[Vitest browser mode + axe]
  S --> SB[Storybook static build]
  SB --> CB[check:browser]
```

One rule holds it together: **the package's colours exist in one place**, `tokens.css`. Components read it through `var(--cl-*)`, the contrast test reads the same text, and the Storybook `ThemeSwitch` story checks that the theme switch really changes the computed values. Two copies sit outside it, both used only by Storybook. `.storybook/manager.ts` holds the light colours by hand, because the manager does not load `tokens.css`: change them together with `tokens.css`. `src/tokens/palettes.ts` holds the Ink and Brick palettes, which the Palette toolbar applies. The default palette is `tokens.css` itself. Palette values do not follow `tokens.css` on their own; `palettes.test.ts` checks their names, hex values and contrast. `pairs.ts` names tokens, not values, so it does not drift when a value changes. The one exception is the `forced-colors` blocks, which use system colours because forced colours replace the palette (see [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md), rule 2).

## Build pipeline (`npm run build`)

1. `tsc -b` typechecks `src` (app, stories, tests) and `.storybook/` (no emit).
2. `vite build` in library mode: one ESM bundle from `src/index.ts`. React and `react/jsx-runtime` are external, so the library never ships its own React. `copyPublicDir` is off.
3. `tsc -p tsconfig.build.json` emits only type declarations (`emitDeclarationOnly`, `rootDir: src`).
4. `node scripts/strip-css-imports.mjs` removes the `import './X.css'` lines that `tsc` leaves in the `.d.ts` files. The CSS ships as `index.css`, and a consumer's compiler cannot resolve those lines.
5. `node -e "require('fs').cpSync(...)"` copies `src/tokens/tokens.css` to `dist/tokens.css` (Node, not `cp`, so the build also runs on Windows) and ships the tokens as a separate file. The copy is the whole file, so it also carries the tokens only the Dashboard template uses (`highlight`, `sun`, `chart-1` to `chart-4`), although the template is not in `dist`. Open question in [PRD.md](PRD.md).

Package surface (`package.json` `exports`): `.` (types and ESM), `./index.css`, `./tokens.css`. `files` is `dist`; `sideEffects` lists CSS so bundlers keep it. React 19 is a peer dependency. `private: true` stays until the first release. publint checks the result in CI.

## Components and their design decisions

| Component | Decision | Why |
| --- | --- | --- |
| Button | Rest props go to a native `<button>`. `type="button"` default. `loading` is not `disabled`. | A button in a form must not submit by accident. `disabled` drops keyboard focus. |
| TextField | `error` is a prop; no validation inside. The error slot is always rendered and reserves one line. The consumer's `aria-describedby` is added to the hint and error ids, and an error wins over the consumer's `aria-invalid`. | Small API, the app owns the rules and the timing. No layout shift for a one-line error. Adding ids (not replacing them) keeps the hint and error linked. |
| Tabs | One component, `<Tabs label items />`. Roving tabindex. Selection follows focus. `value` gives the app the selection; without it Tabs keeps its own. If the selected id matches no item (items still loading), the first item takes the tab stop. A panel of text gets `tabindex="0"`; a panel that holds a control gets none, so Tab goes from the tab to that control (WAI-ARIA tabs pattern). The panel is checked after each render of Tabs, so the server HTML has no panel `tabindex` and a control the content adds by itself is seen only at the next render. The tab list scrolls sideways only: tabs have no negative margin over its border, which once gave it a 1px vertical scrollbar. The selected underline is one `::after` bar on the list, placed with `--tabs-x` and `--tabs-w` from the selected tab (a layout effect and a ResizeObserver set them, with `data-indicator`), so moving between tabs is one transform. | Simple interface; ARIA cannot be wired wrongly. Fits panels that are already loaded. |
| Dialog | Native `<dialog>` + `showModal()`. Escape and the Tab cycle handled in the component; a `summary` counts as a control in the cycle. The cycle and the initial focus share one list of controls, which leaves out disabled controls, hidden inputs, `tabindex` below 0, controls that `checkVisibility({ visibilityProperty: true })` reports as not visible (`hidden`, `display: none`, `visibility: hidden`, a hidden Tabs panel, the content of a closed `details`), and unchecked radios in a group with a checked radio, so Tab follows the browser's tab stops for the controls it shows itself. Only its first and last controls are used, and × is always last in the DOM. A browser without `checkVisibility` (before Chrome 121, Firefox 125, Safari 17.4) keeps hidden controls in the list. A positive `tabindex` follows DOM order. Backdrop click does nothing. The dialog scrolls itself, the × is `position: sticky`, and the padding sits on an inner `div.dialog__content`. The × button sits last in the DOM, and CSS (`order: -1`) shows it first, in the top corner. Trade-off: the visual order and the Tab order differ; Tab and screen readers reach × last. Open and close are CSS transitions with `@starting-style` and `transition-behavior: allow-discrete` on `display` and `overlay`, so `close()` still runs at once and returns focus while the dialog fades out. | The browser provides inert background and focus return. Synthetic test events do not drive native keys, and a stray click must not answer a destructive question. The initial focus is set to the first control of that list (normally the first action). A scrolling wrapper would take the initial focus in Chrome (tried, rejected). Sticky offsets are measured inside the padding, so the padding is on the inner div. |
| Checkbox | Native `input` inside its label. `hint` and `error` sit outside the label, so they describe the box. Checkbox renders a fragment (label, then hint and error as siblings), so the label keeps its place when they appear. | The browser already does the checked state, Space and the click on the label. A changing root remounts the input and drops focus to `body` (found and fixed 2026-10-15). |
| RadioGroup | Native radios in a `fieldset`, one `name` (generated unless given), so the browser makes the group one tab stop. `orientation="horizontal"` makes the fieldset a wrapping flex row (the rendered legend stays above; hint and error take a full line). Disabled radios are drawn with `appearance: none` (dashed circle, dot drawn by the row) and go back to the browser's control under forced colours. | The browser already does the checked state and the arrow keys. The legend names the group, so it reads as `group`, not `radiogroup`. |
| Accordion | Native `details` and `summary`. The component keeps no open state. Height motion is CSS only (`::details-content`, `interpolate-size`), inside `@supports`. | The browser gives the heading its keyboard and screen reader behaviour. No state to keep. |
| MenuButton | WAI-ARIA menu button pattern in JavaScript: the menu is a `div role="menu"` of buttons, rendered only while open. Escape is stopped at the menu (`stopPropagation`), so this library's Dialog stays open; this holds for this Dialog and this MenuButton only. With empty `items` the trigger is `aria-disabled`, not `disabled`, so it stays in the Tab order and does not open; emptying closes an open menu, and refilling does not reopen it. The menu opens from the trigger's start edge; if that puts it past an edge of the screen, it lines up with the trigger's end (`menu-button__menu--end`), unless that is worse. The side is measured once per opening, before paint. Its `min-width` is capped like its `max-width` (`100vw - 2rem`), because `min-width` wins over `max-width`. | No native element is a menu with arrow keys. Popover would not move focus into the menu. Focus moves in when the menu opens. When the focused item is removed, focus moves to the last item, or to the trigger if the menu closes; other changes to `items` leave focus alone. Dismissal is one `pointerdown` listener, so Safari's click focus does not matter. |
| Table | Native `<table>` with a required `caption`, `scope` on headers and a native sort button in each sortable header (`aria-sort` on the sorted `th`). Sorting is in the component (`Intl.Collator` with `numeric`), uncontrolled or controlled. The outer box is a container (`cl-table`): `narrow="scroll"` scrolls inside it and turns it into a focusable region named by the caption while a `ResizeObserver` sees it overflow; `narrow="stack"` stacks rows below 24em and writes the table roles out. | A table must have a name and real headers; a button is the native sortable control. A scroll box clips a popover, so the Dashboard (whose rows hold a MenuButton) stacks instead. Measuring the overflow keeps a box that does not scroll out of the Tab order. |
| Alert | A `div` live region (`role="status"` or `"alert"`, `aria-atomic`) that is always rendered; the visible box (icon, hidden `variantLabel`, `title`, message) is drawn only when there is something in it. | A live region added together with its text is often not announced, so the region must exist first. An empty region has no box, so it costs no room. |
| VisuallyHidden | A `span` with the `visually-hidden` class; the class is in `index.css` for other elements. | One clipped-box recipe instead of one per component or template. Badge keeps its own internal copy so its markup did not change. |
| Badge | Native `<span>`, non-interactive, `children` required. Variants `info`, `success`, `danger` (unknown runtime values fall back to `info`) with an `aria-hidden="true"` SVG icon, a visually hidden `variantLabel` (`Info`, `Success`, `Danger`), `.badge__label` wrapper, pill corners (half the one-line height: `calc(0.5lh + space-1 + 1px)`), and a 1px `currentColor` border. `aria-label` and `aria-labelledby` are gated on an explicit valid `role`. `success` pairs `--cl-color-success` on `--cl-color-surface`. | Status labels are read in context and must not enter the Tab order. Distinct icons, visually hidden status text and `currentColor` borders/strokes expose status to screen readers and under forced colours without adding new tokens; a radius tied to one line keeps the pill shape without clipping the corners when long text wraps (999px would), and gating `aria-label` prevents `aria-prohibited-attr` on `<span>`. |

Known limits: Tabs has no manual activation, vertical orientation or disabled tab. Dialog has no other sizes or exit animation. Accordion cannot allow one open section at a time. MenuButton has no submenus or typeahead. TextField's error slot keeps one line: a two-line error moves the content below by 36.9 px at 320 px. Checkbox and RadioGroup reserve no room for an error. RTL is not tested (Tabs' arrow keys, the scroll that keeps the selected tab in view, and the fade assume left-to-right). Browser tests run in Chromium only. Escape with focus on the MenuButton trigger does not close an open menu. The Dashboard template found more gaps: MenuButton takes no `aria-label` (the template names its trigger through its children); the library exports no visually-hidden utility; Dialog has no prop for the element that receives focus on close, so the app moves focus itself; the MenuButton menu picks its side only when it opens (resizing the window while it is open does not move it); the Tabs panel padding is fixed (`--cl-space-6`) and not a prop.

## Storybook

`@storybook/react-vite` with `addon-docs`, `addon-a11y` and `addon-vitest`. `preview.tsx` loads self-hosted fonts and `tokens.css`, adds a Theme toolbar that sets `data-theme` on `<html>` (in a single story) or on a wrapper around each story (on a docs page, which renders many stories at once), and sets `a11y.test` to `'error'`, so an axe violation fails the test. A Palette toolbar (Default, Ink, Brick) sets the `--cl-color-*` values of the chosen palette in the same places. It changes colours only, and nothing from it reaches the package. The sidebar starts with Introduction (`src/docs/Introduction.mdx`, which embeds the hidden story `Internal/Introduction`, so the Theme and Palette toolbars apply to it), then Foundations, Components and Templates (`options.storySort` in `preview.tsx`). Stories that test a regression or an internal detail are tagged `['!dev', '!autodocs']`: not in the sidebar or on the docs pages, still tested. `manager.ts` sets the Storybook UI theme (sidebar, toolbar) with the light colours copied from `tokens.css` and the StorybookUI brand (an SVG mark built from those colours, linking to the GitHub repository), and imports Instrument Sans 400 and 600 itself. Some stories have a `...Dark` twin (a separate story with `globals: { theme: 'dark' }`), so axe checks both themes for them; the others run in light only. Components sit in the `Components/` group. The token pages sit in `Foundations/` (`src/tokens/`): Tokens (colours, with contrast results from `pairs.ts`, the theme switch, and values that follow the chosen palette), Palettes (the three palettes as cards, each with its own values and contrast summary), Typography, Spacing, Shape and elevation, and Motion. Page templates sit in `Templates/` (for example `Templates/Dashboard`, from `src/templates/`): they are Storybook demos only, never exported and not in `dist`. Storybook's anonymous telemetry is off (`core.disableTelemetry` in `.storybook/main.ts`), so neither a developer machine nor CI sends usage data to storybook.js.org.

## CI and release

- **CI** (`ci.yml`, on push to `main` and on pull requests): install, Playwright Chromium, lint, `check:tokens` (no literal colours in component CSS), build, publint, `check:package` (installs the packed tarball into an empty project), tests, Storybook build, `check:coverage`, then `check:browser` against that build. Read-only permissions.
- **Pages** (`pages.yml`, on push to `main` or manual): builds Storybook and publishes it to GitHub Pages as a public demo. Two jobs, so only the deploy job holds `pages: write`. Needs Settings > Pages > Source: "GitHub Actions" once. No `base` setting is needed because Storybook writes relative URLs.
- **Release** (`release.yml`, `workflow_dispatch` only): installs with `npm ci --ignore-scripts` (no dependency install scripts in the job that holds the write token; the build does not need them), then runs `changesets/action` (pinned to the commit of tag v1.9.0) with `npx changeset version` and `npm run release`. Its comment says it opens a "Version Packages" pull request and that merging it publishes with npm trusted publishing and provenance (`id-token: write`). No npm token is stored. The package is still `private: true`, and with `private` Changesets does not change the version (checked in a scratch copy on 2026-10-15). Do not expect a version bump or a "Version Packages" pull request until `private` is removed.
- `changesets/action` in `release.yml` is pinned to a commit SHA. The other actions are pinned to major tags, not commit SHAs.

## Decisions not taken (on purpose)

No Tailwind or CSS-in-JS, no headless dependency for the components, no CommonJS build, no automatic dark mode, no Chromatic, no polymorphic `as` prop, no monorepo.
