# Design system

The source of truth for the package is [`src/tokens/tokens.css`](../src/tokens/tokens.css). This page explains it; if they disagree, the file wins. The Storybook-only palettes (see Palettes below) keep their own copy of the colour values in [`src/tokens/palettes.ts`](../src/tokens/palettes.ts); the default palette is `tokens.css`. A new colour pairing starts in [`src/tokens/pairs.ts`](../src/tokens/pairs.ts), not in the CSS.

## Principles

- **Calm and high contrast.** One bottle-green accent on a neutral stone page (a grey with a little warmth, never pink or peach). Chart, highlight and sun colours are fills or decoration. They are never text; text on them uses an `on-*` token.
- **Accessibility is measured.** Contrast ratios are computed and tested for both themes.
- **Shape and text carry meaning, not colour alone.** Errors have an icon and words. The selected tab has an underline.
- **Native behaviour is kept.** We style native elements instead of replacing them.
- **Flat colour, layered shadows.** There are no colour gradients or glows. The one gradient is the Tabs edge fade, and it is a mask, not a colour. Shadows show height only.

## Using the tokens

```tsx
import 'storybookui/tokens.css' // the --cl-* tokens
import 'storybookui/index.css' // component styles
```

The package is `storybookui`, not published yet (`private`). The two files are separate so the library never touches your `:root` unasked. Dark theme: `data-theme="dark"` on any ancestor. There is no automatic `prefers-color-scheme`. Each theme block also sets `color-scheme` (`light` or `dark`), so native controls (checkboxes, radios, scrollbars) follow the theme. Without it an unchecked checkbox stays white on a dark page.

All tokens start with `--cl-`. Names are semantic (`--cl-color-accent`, not `--cl-blue-600`), so values can change without renaming.

## Colour

Light is the default. Dark overrides only the colours, the two shadows and `color-scheme`; everything else is inherited.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `color-bg` | `#F4F3F0` | `#161512` | Page background |
| `color-surface` | `#FFFFFF` | `#1F1E1A` | Cards, inputs, dialogs |
| `color-text` | `#1B1A17` | `#F0EEE8` | Body text |
| `color-text-muted` | `#56524A` | `#AAA599` | Hints, secondary text |
| `color-divider` | `#E2DFD8` | `#33312B` | Decorative lines only (exempt from contrast) |
| `color-border-control` | `#77726A` | `#86817A` | Borders of inputs and controls |
| `color-accent` | `#0E5C4C` | `#7FD1B9` | Primary action, focus ring, links |
| `color-accent-hover` | `#0A4438` | `#A6E3D0` | Hover on accent |
| `color-accent-soft` | `#D7EDE6` | `#15332C` | Hover background for secondary controls and tabs |
| `color-on-accent` | `#FFFFFF` | `#06201A` | Text on accent |
| `color-danger` | `#B42318` | `#F4A097` | Destructive action, error text |
| `color-danger-hover` | `#8C1B12` | `#F8C2BB` | Hover on danger |
| `color-danger-soft` | `#FBE4E1` | `#3A1714` | Error background |
| `color-on-danger` | `#FFFFFF` | `#2A0A07` | Text on danger |
| `color-success` | `#1E6B3A` | `#8AD9A2` | Success text |
| `color-highlight` | `#D4ECE2` | `#1D4A3F` | Fill for highlights (mint, accent family; distinct in hue from sun). Never text |
| `color-on-highlight` | `#0A3A2F` | `#D6F0E6` | Text on highlight |
| `color-sun` | `#E3AE3B` | `#7A5A16` | Fill for a second status tint (deeper gold than highlight). Never text |
| `color-on-sun` | `#2A1E00` | `#FFF0CC` | Text on sun |
| `color-chart-1` | `#0C4C3F` | `#8AD5BF` | Chart series 1 (deep green; the darkest series in light, the lightest in dark). Never text |
| `color-chart-2` | `#B98A12` | `#88660D` | Chart series 2 (ochre). Never text |
| `color-chart-3` | `#E07428` | `#A85418` | Chart series 3 (clay orange). Never text |

No violet, purple or pink, and no Tailwind default hues (the old `#4338CA` accent was Tailwind's indigo-700). Shadows are tinted with the stone of `color-text`, not a colour. Chart series that touch in the Dashboard (1 beside 2 in the bars, 1 beside 3 in the donut) differ by at least 3:1 in lightness, so they part without hue; chart 1 is dark and 2 and 3 are mid-tone in light, the other way round in dark.

Each chart series also has a shape, so colour is never the only difference: in the Dashboard bars, series 1 is filled and series 2 is hollow with a 2px border; the legend swatches are a filled circle, a hollow square and a diamond; in the donut, Paused is a thinner band than Active, with a gap between them. A line whose axis does not start at 0 gets gridlines and no area fill (the response chart and the sparklines), because a fill to a cut-off baseline overstates the change.

Data colours (`highlight`, `sun`, `chart-*`) are fills, lines or decoration. Text on `highlight` or `sun` uses its `on-*` token. Do not put accent or body text on a data colour.

## Palettes (Storybook only)

The Storybook toolbar has a **Palette** picker next to Theme: Default, Ink and Brick. A palette changes the 23 `--cl-color-*` tokens in both themes and nothing else. Radius, shadow, type and motion stay the same. Default is `tokens.css`. The other two are in [`src/tokens/palettes.ts`](../src/tokens/palettes.ts). That file is not exported from `src/index.ts` and is not in `dist/`.

In a story, the palette sets the values inline on `<html>`. On a docs page it sets them on a wrapper around each story, so each story keeps its own theme. `PALETTE_TOKENS` in `palettes.ts` is a static copy of the colour token names. `palettes.test.ts` fails if it differs from `tokens.css`. Palette values do not follow `tokens.css` when it changes; the test checks their shape and contrast, not their equality.

The `Foundations/Palettes` page shows the three palettes as cards, each with its own values, and a contrast summary per palette.

- **Ink:** cool grey page, white surface, navy accent `#1D4F91` (dark `#8FB8F0`), mint highlight.
- **Brick:** warm paper page, cream surface, brick accent `#A8461A` (dark `#F0A277`), wine danger `#8E1B3A`, yellow highlight.

They replace Petrol, Amber and Berry (2026-12-04). To add a palette: add an entry to `PALETTES` in `palettes.ts` with all the colour tokens in light and dark, then run `npm test`. `palettes.test.ts` checks that each palette has exactly the `PALETTE_TOKENS` names, that every value is a 6-digit hex, and that every pair in `pairs.ts` meets its floor in both themes.

## Contrast floor

| Kind | Minimum | WCAG |
| --- | --- | --- |
| Text | 4.5:1 | 1.4.3 |
| Control borders, focus ring, chart colours | 3:1 | 1.4.11 |

The pairings that must meet the floor are a list in [`src/tokens/pairs.ts`](../src/tokens/pairs.ts). `tokens.test.ts` checks each pair in both themes, and the Colors page on `Foundations/Tokens` shows the same pairs with their ratios. The newest pairs are `on-highlight` on `highlight` and `on-sun` on `sun` (text, 4.5:1), `accent` on `highlight` (non-text, 3:1: the focus ring where it falls on the highlight band), `chart-1` to `chart-3` on `surface` (non-text, 3:1), `border-control` on `accent-soft` (non-text, 3:1: a secondary button's border on its hover fill), and `chart-1` beside `chart-2` and beside `chart-3` (non-text, 3:1: series that touch). `divider` is decorative and not in the list.

## Typography

| Token | Value |
| --- | --- |
| `font-sans` | `'Instrument Sans', system-ui, sans-serif` |
| `font-mono` | `'DM Mono', ui-monospace, monospace` |
| `text-xs` `sm` `md` `lg` `xl` `2xl` `3xl` | 0.75, 0.875, 1, 1.25, 1.75, 2.5, 4 rem |

The library does not bundle fonts. Storybook loads them from `@fontsource` (self-hosted, no third-party request): Instrument Sans 400, 500 and 600, and DM Mono 400 and 500. Without the fonts, the stack falls back to the system font.

Fonts, checked 2026-12-04 (an `ERR_CACHE_MISS` warning was reported): both families are SIL OFL 1.1, and the build already serves them from its own origin. `storybook-static/assets/` holds 10 woff2 files (latin and latin-ext, 6.9 to 17.4 KB each) plus their woff fallbacks; a page loads only the latin woff2 of each face it uses (14.8 to 17.4 KB each). There is no font CDN to remove, so nothing was moved into the repo: copying the woff2 files out of `@fontsource` would only duplicate them. The warning did not show up in the built Storybook, the dev server or the live Pages site (console and failed requests read with Playwright): `ERR_CACHE_MISS` is what Chrome reports for a request it was told to take from the cache only (DevTools, back and forward), not a missing font. `check:browser` now fails if a story makes any request to another origin, or if either font does not load. No preload: the faces are found from the CSS within the first request wave, and a preload of the hashed file names would need a build step.

**Every `h1` is Instrument Sans 600** (since stage 12, 2026-12-05): the Dashboard and Settings form templates, the Foundations pages and the docs pages. Interface text uses 400, 500 and 600, so there is no fourth weight. Numbers stay in sans.

There is no display face: the serif heading token was removed in stage 13 (see Decided in [PRD.md](PRD.md)).

## Spacing, shape, elevation

- Space (4px base): `space-1` 0.25, `-2` 0.5, `-3` 0.75, `-4` 1, `-6` 1.5, `-8` 2, `-12` 3 rem. There is no larger step: the 4rem step was removed on 2026-12-05 because nothing used it (see Decided in PRD.md).
- Radius, declared once in `:root` (the dark block inherits them):
  - `radius-control` 0.75rem (12px): every control and its hover fill: Button, the MenuButton trigger, TextField, Checkbox and RadioGroup rows, Tabs, menu items, links styled as controls and the Dashboard nav rows.
  - `radius-panel` 1rem (16px): popups and panels (the menu, Accordion items).
  - `radius-card` 1.5rem (24px): large surfaces such as cards and dialogs.
  - `radius-pill` 999px: round shapes in templates (the status tags and deltas, which are badges, and chart bar tops). Not for controls.
  - Badge is the one pill in the library. Its radius is half its one-line height (`0.5lh` plus the block padding and border), so one line is a pill and a wrapped label keeps corners that do not cut into the text. A 999px radius would make a wrapped badge a stadium.
  - Nested corners: the inner radius is the outer radius minus the padding between them.
- Shadow, layered in both themes:
  - `shadow-panel`: in light, three soft drop shadows. In dark, a 1px inner top highlight and one drop shadow.
  - `shadow-overlay`: for overlays such as dialogs and menus. Same layering, with larger spread.
  - Shadows mark height only. Do not use them to carry meaning.

## Focus

`focus-width` 2px and `focus-offset` 2px. The ring is an `outline`, never a `box-shadow`, so forced-colours mode keeps it. It uses `color-accent` and sits outside the control, so it is measured against the page. Exceptions: Tabs, MenuButton items and Accordion headings draw it inside (offset -2px), so it stays within its row or box. Table sort buttons draw it at offset 0, so it stays inside the header cell.

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `motion-press` | 100ms | Button press |
| `motion-exit` | 150ms | Leaving, and small things that appear (check, radio dot, menu) |
| `motion-enter` | 200ms | Entering (dialog), the Tabs underline, the Accordion content |
| `ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Default: anything that enters or follows input |
| `ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Leaving (the dialog closing) |

Animate only `transform` and `opacity`, CSS only, with no animation library. One exception: the Accordion content height (`block-size`), because a panel that grows must push the items below it or they jump. No bounce, no overshoot, no decorative loops (the loading spinner is a state, and it stops under reduced motion).

| Component | Technique | Duration, easing | Reduced motion | Browsers |
| --- | --- | --- | --- | --- |
| Button | `:active` `scale(0.98)`, a `transform` transition | press 100ms, ease-out | no transition (instant) | all |
| Checkbox, RadioGroup | keyframes from `scale(0.8)` and opacity 0.6 on `[data-changed]:checked`. The browser draws the check, so the whole box moves. `data-changed` is set by the first change, so a box that loads checked does not move | exit 150ms, ease-out | no animation | all |
| Tabs | one `::after` bar on the list, `translate(--tabs-x, --tabs-y) scaleX(--tabs-w)` from the selected tab's `offsetLeft`, `offsetTop` (so it follows a tab on an upper row when the tabs wrap) and `offsetWidth` (measured in a layout effect and by a ResizeObserver). It scrolls with the list. Before the first measure each selected tab keeps its own border | enter 200ms, ease-out | no transition | all; forced colours draw no bar and keep the Highlight border |
| Dialog | transitions on `opacity`, `transform`, `overlay` and `display` (`allow-discrete`) with `@starting-style`: in from `scale(0.96)`, out to `scale(0.96)`; the `::backdrop` fades | in: enter 200ms, ease-out; out: exit 150ms, ease-in | fade only | in: Chrome 117+, Safari 17.5+, Firefox 129+; out: Chrome 117+ only. Without `overlay` (Firefox, Safari) the dialog is hidden at once on close, with focus back on the opener; checked in Firefox 159 and WebKit 27.2, with no flash. A JS fallback would have to delay `close()`, and with it the focus return, so there is none (decision 2026-12-04) |
| MenuButton | `@starting-style` from opacity 0 and `translateY(-0.25rem)`; the menu is removed on close, so there is no exit. No scale, because the menu's edges are measured to pick its side | exit 150ms, ease-out | fade only | Chrome 117+, Safari 17.5+, Firefox 129+; older browsers show it at once |
| Accordion | `interpolate-size: allow-keywords` and `::details-content` (`block-size` 0 to `auto`, `content-visibility` allow-discrete) inside `@supports`; chevron `rotate` | enter 200ms, ease-out | instant, chevron instant | height: Chrome 131+ and current WebKit (checked in WebKit 27.2); Firefox has `::details-content` but no `interpolate-size`, so it opens at once. A JS fallback would have to stop the native toggle to animate the close, which changes how `details` behaves (keyboard, find-in-page), so there is none (decision 2026-12-04) |
| Badge | none | — | — | — |
| Alert | `@starting-style` from opacity 0 and `translateY(-0.25rem)` when the box first appears; a change of text does not move it | enter 200ms, ease-out | fade only | Chrome 117+, Safari 17.5+, Firefox 129+; older browsers show it at once |
| Combobox | the list: `@starting-style` from opacity 0 and `translateY(-0.25rem)`, as the MenuButton menu; the arrow turns 180° (`transform`) while the list is open | exit 150ms, ease-out | fade only; the arrow turns at once | Chrome 117+, Safari 17.5+, Firefox 129+; older browsers show it at once |
| Table, VisuallyHidden, Select, Textarea | none | — | — | — |
| Switch | the knob `transform: translateX(1rem)` on `:checked` | exit 150ms, ease-out | none (the knob jumps) | all |

Focus never waits for motion: showModal() and the menu focus their first control at once (an element at opacity 0 can take focus), and close() returns focus before the fade ends. `check:browser` reads the computed transition or animation of each row, with and without reduced motion.

## Sizes

Controls are at least 44px tall (Button `md` 2.75rem, TextField input 2.75rem), Button `lg` is 3.25rem, Tabs 3rem. Checkbox, Switch and RadioGroup rows, MenuButton items and the Dialog close button are 2.75rem. Select and the Combobox field are 2.75rem like TextField; the Combobox arrow button is 2.75rem square and its options 2.75rem tall; the Switch track is 2.5rem by 1.5rem inside its 2.75rem row. WCAG 2.2 asks for 24px at least; 44px is the house guideline for touch.

## Component patterns

- **States.** Stories show the states that matter for each component (for example default, error, disabled, loading, checked). Some states have a `...Dark` twin story, so axe checks their colours in dark too. Hover has no story of its own: its colours are token pairings in `src/tokens/pairs.ts`. The focus ring is checked by `check:browser`.
- **Disabled is a dashed outline.** A disabled Button, MenuButton trigger and TextField have a dashed `border-control` border on `bg`, with `text-muted` text; the TextField label turns `text-muted` too. Checkbox and RadioGroup draw their own disabled box and circle (dashed `border-control`, no fill, with the check or dot in `text-muted`), because the browser's grey reaches only about 3:1 against the dark page and leaves the label looking enabled. Under forced colours they fall back to the browser's control, which uses `GrayText`. All of these are token pairs already checked: `border-control` on `bg` and `surface` (3:1), `text-muted` on `bg` and `surface` (4.5:1). `check:browser` measures them in the dark Disabled stories.
- **Loading is not disabled.** The button keeps focus, ignores activation, hides the label (still the accessible name) and shows a spinner, so its width never changes.
- **One field frame.** TextField, Select and Textarea share `Field` (label, hint, error slot, `aria-describedby`), so they look and behave the same. Select only swaps the browser's arrow for one in the text colour; its open list stays the browser's.
- **Counts speak rarely.** Textarea's count is plain text under the field (muted, then text colour and bold in the last 10%). It is read with the description on focus; a polite status says it only when the text comes near the limit and when it reaches it.
- **Switches show their state twice.** The knob sits at the start (a solid `border-control` disc) when off and at the end (an `on-accent` disc with an accent check) when on, on an accent track. No On/Off words: the label names the setting and the screen reader says the state. The track uses `radius-control`; at 1.5rem tall that rounds its ends.
- **Error slot.** TextField, Select and Textarea reserve one line for their error (`min-height: 1.5rem`), so a one-line error moves nothing. A two-line error moves the content below by 36.9 px at 320 px. Checkbox and RadioGroup reserve no room, so showing an error moves what follows.
- **No wrapper.** Checkbox renders a fragment, so the label keeps its place when a hint or error appears. A changed root remounts the input and drops focus to `body`.
- **Required text.** `required` adds `requiredLabel` (default `(required)`) after the label, with one space. The brackets are part of the text, so a translation includes them.
- **Placeholder.** Placeholder text uses `--cl-color-text-muted`, the token hints use. The browser's default placeholder failed 4.5:1 on the dark surface.
- **Tab underline.** The selected tab has a 3px underline and the same font weight as the others, so widths do not shift.
- **Overflowing tabs fade.** When tabs are scrolled out of view, that edge fades (a mask, 2rem) so a clipped tab reads as "scroll for more". Nothing fades when every tab fits. The fade is a visual hint only; hidden tabs stay reachable by keyboard and screen reader.
- **Narrow screens.** Below 30rem the dialog actions take the full width, one per row, safest action first.
- **Dialogs ask clearly.** Name the thing in the title and repeat the verb on the buttons ("Delete workspace"). Avoid "Are you sure?" with OK and Cancel. Put the safest action first; it gets the focus.
- **Error text** says what to do, not what the person did wrong.
- **Messages.** An `Alert` is in the page, empty, before its message, and the box appears only with a message. Its colours are checked pairs: `info` accent on accent-soft, `success` success on surface, `warning` on-sun on sun, `error` danger on danger-soft. No new token. The border is the text colour, so forced colours keep an edge. The icon is the first inline item of the first line of text (the title, or the message), so later lines start under it and a word that does not fit beside it moves to the next line whole; a box sized to its content still fits a short message on one line. Use `role="alert"` only for something that stops the person.
- **Tables.** Every table has a caption (hidden when a heading already names it). Sort buttons are 44px tall, pulled into the cell padding so their text lines up with the column, and show a muted pair of chevrons until sorted, then one arrow. Narrow: the table scrolls inside its own box, or stacks (`narrow="stack"`) with each value under its header's label in `text-muted`.
- **Hidden text.** One recipe, `visually-hidden` (`VisuallyHidden`): a 1px box clipped to nothing, never `display: none`.

## Form validation (pattern)

Shown in `Templates/Settings form`. No form library: React state and the components' own `error` props.

- **On submit, not while typing.** The form has `noValidate`, so the browser's own bubbles do not stop the submit first. Required fields say "(required)" in their label from the start.
- **A failed submit** sets each field's `error` (TextField, Select, Textarea and Checkbox show it with an icon and mark the control invalid), and fills an error summary above the form: an `Alert` with `role="alert"`, a title that counts the problems, and one link per field in page order, each with the field's own message. Focus moves to the summary (`tabindex="-1"`, with a focus ring), so it is read and its links are the next Tab stops.
- **A summary link focuses its field.** A plain `#id` jump only scrolls; the link's click handler focuses the control and scrolls it to the middle.
- **Only the summary speaks on submit.** A field's error is a live alert by default, and five alerts filling at once fight each other (Orca 51 with Firefox read the summary on one run and only "alert, Enter your name." on another). So a field whose error is in the summary gets `announceError={false}`: its error is its description (`aria-describedby`), read when the person reaches it, not a second alert. An error that a blur adds for a field the summary does not list keeps `role="alert"`, since nothing else says it.
- **Fixing removes the error at once;** typing never adds one. After the first submit a field checks itself again when it loses focus. The summary keeps its list until the next submit, so the alert does not speak again on every fix.
- **A successful submit** empties the summary and fills a polite `Alert` (`role="status"`, "Settings saved."). Focus stays on Save. Both regions are in the page, empty, from the start.
- **Messages say what to do:** "Enter your name.", "Enter an email address like name@example.com.", "Choose a time zone.".
- **Only a destructive action asks first** (Reset all fields, Delete account), with the safe action focused. Save does not.

## Right-to-left text

Components follow `dir="rtl"` on `<html>` or on a box around them. Use logical properties (`inset-inline-start`, `margin-inline-start`, `padding-inline`) so start and end swap by themselves. Two places need more:

- **Tabs** measures its tabs with `offsetLeft`, which counts from the left in both directions, so the sliding bar is placed with `left`, not `inset-inline-start`. The arrows follow the screen (ArrowLeft goes to the next tab in right-to-left text), and the edge fades use `data-rtl`, which Tabs sets from the list's computed direction.
- **Switch** slides its knob with a transform, which has no logical form: `[dir='rtl']` flips it, at the base rule's weight through `:where()`, and `[dir='rtl'] [dir='ltr']` flips it back.
- **Not `:dir(rtl)`.** The build lowers it to a list of `:lang()` values (Arabic, Hebrew, Persian and others), which misses `dir="rtl"` on a page in any other language.

## Rules for component CSS

1. Use `var(--cl-*)`. No hex colours or raw sizes that a token already covers.
2. Literals that tokens cannot cover: the Dialog `::backdrop` colour (custom properties are unreliable there), the `#000` in Tabs' `mask-image` (a mask, not a colour), and the system colours `Canvas` and `Highlight` in Tabs' `forced-colors` block and `GrayText` in MenuButton's (forced colours replace the palette, and `aria-disabled` is not mapped to `GrayText` the way `:disabled` is). The Dashboard template's `forced-colors` block does the same for its chart fills, strokes, gridlines, tracks and legend swatches, using `Highlight`, `CanvasText`, `Canvas` and `GrayText`. Its status dots take `currentColor` and do not need a system colour.
3. Class names: short prefix, then `__element` and `--modifier` (`btn--primary`, `tf__error`).
4. Never remove the focus outline without drawing a replacement that meets 3:1.

## Foundations pages (Storybook only)

- **Copy.** Under every token a real button copies `var(--cl-…)`. Its name is "Copy var(--cl-…)"; the result shows as a word on the button (Copied, or Not copied) and is read from the page's one polite status, which is in the page from the start. Without the Clipboard API the older copy command takes over; without both, the text is selected so the person can copy it.
- **Used by** (folded: a `<details>` whose summary counts them, such as "Used by 9 components, 1 template") lists the components and templates whose CSS or TSX use the token, including CSS a component imports from another folder (Select and Textarea use TextField.css). `scripts/token-usage.mjs` writes it to `src/tokens/token-usage.json` (`npm run tokens:usage`); `tokens.test.ts` fails when the file is stale or a token is used by nobody. A token kept unused on purpose would be listed in `KEPT_UNUSED` in that script with its reason; the list is empty. Report an unused token; do not delete it without a decision (two unused tokens were removed on 2026-12-05; see Decided in PRD.md).
- **Rules** on Spacing, Typography, Shape and elevation and Colors: the rule in words, then a Do and a Don't example. They differ by the word, a tick or a cross and a solid or dashed edge, not by colour alone. Colors ends with one contrast matrix: every colour that sits on top (rows, text at 4.5:1 and non-text at 3:1 in two groups) against every background (columns). A checked pair's cell has a sample over its ratio in the current theme, with a tick (pass) or a cross on a danger-soft tint (fail) and a visually hidden "Pass" or "Fail", so the result is in words for a screen reader and not in colour alone; any other cell says "Not checked" to screen readers, so text goes only where a cell has a ratio. The column headers break at the hyphens of the token names, so all twelve backgrounds fit across 1280 px without scrolling (`check:browser` measures it). On a narrower screen it scrolls in its own focusable, named box; the row headers stay in view.
- **On this page.** Colors and Typography start with a list of links to their sections (Spacing has two sections and does not need one). Section ids come from the titles (`#tok-surface-text`), so a link can be shared.
- **Focus & States** shows every interactive component in its default (live), hover, pressed, focus, disabled and error states. The page copies the components' own `:hover`, `:active`, `:focus-visible`, `:focus` and `:focus-within` rules with each pseudo-class swapped for a data attribute, and sets it on one element and its ancestors, as a pointer would. The samples are inert; the first cell of each row is live. Dialog opens over the page, so it has a live button instead of cells.
- **Layout & Reflow** reads the page widths (a fixed `max-width` on a centred root class in a template's or the docs' style sheet; the components' `max-width: 100%` guards are listed apart, as a note), the template grids, the breakpoints and container queries, and the preference queries from the CSS sources at build time, so no number on it is typed by hand. A real range input narrows an auto-fit grid and shows its column count.
- **Right-to-left & language** renders Tabs, Switch, TextField with an error, Checkbox, RadioGroup, Select, Combobox, Alert, MenuButton and Table twice, with `dir="ltr"` and `dir="rtl"` on a wrapper, and long German labels (`lang="de"`) in Button, Tabs and TextField in an 18rem box. Rules: logical properties only; flip an icon only when it points the way the text runs; arrow keys follow the screen. An audit counts physical left and right declarations (`left`, `right`, `margin-left`, `padding-right`, `border-left`, `text-align: left`, `float`, …) in the component and template CSS (`src/tokens/rtlAudit.ts`); each one left must be in `ALLOWED_PHYSICAL` with its reason (the Tabs underline's `left`, and borders that draw a tick, chevrons pointing down and the spinner's gap).
- **Target size** measures each control's hit area in the page with `getBoundingClientRect` (Button md and lg, Checkbox, Radio and Switch with their labels, Tab, Dialog close, MenuButton trigger and items, Accordion, Table sort, TextField, Select, the Combobox input, arrow button and options, the token copy button and the Settings form's error summary links), with an overlay of the measured boxes. WCAG 2.5.8 (24 by 24, or the spacing rule) and 2.5.5 (44 by 44, information) per row. This library asks for the size itself: a target that passes only by spacing needs an entry in `TARGET_EXCEPTIONS` (`src/tokens/targetSize.ts`) with its reason; the list is empty.
- **User preferences** lists, for reduced motion, forced colours, more contrast, colour scheme and reduced transparency, what changes and the files and rule counts read from the CSS, with a live line from `matchMedia` and an example. More contrast, the colour scheme (the theme is `data-theme`, set by the app) and reduced transparency are written as not supported. 200% text: the text tokens are rem, queries are em, and no component sets a font size in px.
- **Data visualization** (its own page rather than a section of Palettes, which is about swapping whole palettes; this page is about using three colours in a chart): the order of chart-1 to chart-3 and what each is for, their contrast on the surface and against each other in every palette and mode (the chart pairs of `pairs.ts`), Do and Don't for colour alone and legend order, and the sample chart through SVG filters for protanopia, deuteranopia, tritanopia and achromatopsia. The filters and the numbers use the same matrices (`src/tokens/colourVision.ts`). Series 2 and 3 have the same lightness on purpose (each about 3.1:1 on the surface), so they always differ by shape: a filled circle, a hollow square, a diamond.
- **Writing for the interface** shows the rules for errors (say the fix), button labels (verb and object; a destructive one names what goes), status messages, labels, hints and placeholders (never instead of a label), and the error summary ("There are N problems to fix"). Every string it quotes comes from `src/tokens/writing-audit.json`, which `scripts/writing-audit.mjs` reads from the components' and templates' TSX with the TypeScript parser (`npm run writing:audit`).

## Component docs pages (Storybook only)

One template for every component (sixteen) (`src/docs/ComponentDocs.tsx`, set as `docs.page` in `.storybook/preview.tsx`), in this order: the title and a one-sentence lead, the main example (the first story), the other docs stories in one grid, When to use it (Use it for / Do not use it for), a Keyboard table, an ARIA table (role, attributes, name, announcements) and the props with their JSDoc. The words live in `src/docs/componentGuides.ts`. Every keyboard and ARIA row names its proof, a story whose play (or a helper it calls) contains the key or the attribute, or a real-key check in `check:browser`; `componentGuides.test.ts` fails when that story or check is gone or no longer contains it. Keys the browser handles itself (a native select's list) are said in a note, not in the table, since nothing here tests them. One rhythm on every page: `space-2` between the title and the lead, `space-8` between the blocks after it; Storybook's own margins on the title and the story frames are removed, so the grid gaps are the only spacing.

The sidebar shows 3 to 6 stories per component: the ones a reader wants to see. Dark variants come from the Theme toolbar. Regression and edge-case stories stay as tests (`tags: ['!dev', '!autodocs']`).

## Adding or changing a token

1. If it is a colour used as text or a control edge, add its pairing to [`src/tokens/pairs.ts`](../src/tokens/pairs.ts) with the floor for its use. `tokens.test.ts` and the Colors page both read that list.
2. Run `npm run tokens:usage` after a component starts or stops using a token.
3. Edit `tokens.css` in both themes. Keep braces and `--name: value;` lines out of comments inside a theme block: `parseBlock` stops at the first `}` after the selector and matches any `--name: value;`, comments included.
4. If a light colour changes, update its copy in `.storybook/manager.ts`. The manager does not load `tokens.css`. The same file copies `appBorderRadius` (12, the value of `--cl-radius-control`), so change it when the control radius changes.
5. If it is a colour, add it to `PALETTE_TOKENS` and to each palette in `palettes.ts`. `npm test` fails until both are done.
6. Update the table above.
7. Run `npm test`.
