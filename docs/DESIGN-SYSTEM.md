# Design system

The source of truth for the package is [`src/tokens/tokens.css`](../src/tokens/tokens.css). This page explains it; if they disagree, the file wins. The Storybook-only palettes (see Palettes below) keep their own copy of the colour values in [`src/tokens/palettes.ts`](../src/tokens/palettes.ts); the default palette is `tokens.css`. A new colour pairing starts in [`src/tokens/pairs.ts`](../src/tokens/pairs.ts), not in the CSS.

## Principles

- **Calm and high contrast.** One indigo accent on a warm peach page. Chart, highlight and sun colours are fills or decoration. They are never text; text on them uses an `on-*` token.
- **Accessibility is measured.** Contrast ratios are computed and tested for both themes.
- **Shape and text carry meaning, not colour alone.** Errors have an icon and words. The selected tab has an underline.
- **Native behaviour is kept.** We style native elements instead of replacing them.
- **Flat colour, layered shadows.** There are no colour gradients or glows. The one gradient is the Tabs edge fade, and it is a mask, not a colour. Shadows show height only.

## Using the tokens

```tsx
import '@your-scope/ui/tokens.css' // the --cl-* tokens
import '@your-scope/ui/index.css' // component styles
```

`@your-scope` is a placeholder until the package is published. The two files are separate so the library never touches your `:root` unasked. Dark theme: `data-theme="dark"` on any ancestor. There is no automatic `prefers-color-scheme`. Each theme block also sets `color-scheme` (`light` or `dark`), so native controls (checkboxes, radios, scrollbars) follow the theme. Without it an unchecked checkbox stays white on a dark page.

All tokens start with `--cl-`. Names are semantic (`--cl-color-accent`, not `--cl-blue-600`), so values can change without renaming.

## Colour

Light is the default. Dark overrides only the colours, the two shadows and `color-scheme`; everything else is inherited.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `color-bg` | `#FBE2D6` | `#12132A` | Page background |
| `color-surface` | `#FFFFFF` | `#22244C` | Cards, inputs, dialogs |
| `color-text` | `#1F1B33` | `#ECEBFF` | Body text |
| `color-text-muted` | `#5C5670` | `#B4B6D6` | Hints, secondary text |
| `color-divider` | `#EBD5CB` | `#343868` | Decorative lines only (exempt from contrast) |
| `color-border-control` | `#7D7188` | `#7A7DB0` | Borders of inputs and controls |
| `color-accent` | `#4338CA` | `#A8A5FF` | Primary action, focus ring, links |
| `color-accent-hover` | `#3328A8` | `#C9C7FF` | Hover on accent |
| `color-accent-soft` | `#ECEAFB` | `#2C2E64` | Hover background for secondary controls and tabs |
| `color-on-accent` | `#FFFFFF` | `#12113A` | Text on accent |
| `color-danger` | `#B3261E` | `#FF9C90` | Destructive action, error text |
| `color-danger-hover` | `#8C1D17` | `#FFC2BA` | Hover on danger |
| `color-danger-soft` | `#FCE2DE` | `#4A2230` | Error background |
| `color-on-danger` | `#FFFFFF` | `#2C0B0A` | Text on danger |
| `color-success` | `#14683F` | `#74DB97` | Success text |
| `color-highlight` | `#A9E4D3` | `#17524A` | Fill for highlights (mint). Never text |
| `color-on-highlight` | `#0B3B36` | `#D7F7EE` | Text on highlight |
| `color-sun` | `#FFD9A0` | `#5C3D0B` | Fill for a second status tint (warm). Never text |
| `color-on-sun` | `#3A2000` | `#FFE3BC` | Text on sun |
| `color-chart-1` | `#3B82F6` | `#6FA0FF` | Chart series 1 (blue). Never text |
| `color-chart-2` | `#12924A` | `#4FD08A` | Chart series 2 (green). Never text |
| `color-chart-3` | `#D4660A` | `#FFA45C` | Chart series 3 (orange). Never text |
| `color-chart-4` | `#8250E6` | `#B08CFF` | Chart series 4 (violet). Never text |

Data colours (`highlight`, `sun`, `chart-*`) are fills, lines or decoration. Text on `highlight` or `sun` uses its `on-*` token. Do not put accent or body text on a data colour.

## Palettes (Storybook only)

The Storybook toolbar has a **Palette** picker next to Theme: Default, Petrol, Amber and Berry. A palette changes the 23 `--cl-color-*` tokens in both themes and nothing else. Radius, shadow, type and motion stay the same. Default is `tokens.css`. The other three are in [`src/tokens/palettes.ts`](../src/tokens/palettes.ts). That file is not exported from `src/index.ts` and is not in `dist/`.

In a story, the palette sets the values inline on `<html>`. On a docs page it sets them on a wrapper around each story, so each story keeps its own theme. `PALETTE_TOKENS` in `palettes.ts` is a static copy of the colour token names. `palettes.test.ts` fails if it differs from `tokens.css`. Palette values do not follow `tokens.css` when it changes; the test checks their shape and contrast, not their equality.

The `Foundations/Palettes` page shows the four palettes as cards, each with its own values, and a contrast summary per palette.

To add a palette: add an entry to `PALETTES` in `palettes.ts` with all the colour tokens in light and dark, then run `npm test`. `palettes.test.ts` checks that each palette has exactly the `PALETTE_TOKENS` names, that every value is a 6-digit hex, and that every pair in `pairs.ts` meets its floor in both themes.

## Contrast floor

| Kind | Minimum | WCAG |
| --- | --- | --- |
| Text | 4.5:1 | 1.4.3 |
| Control borders, focus ring, chart colours | 3:1 | 1.4.11 |

The pairings that must meet the floor are a list in [`src/tokens/pairs.ts`](../src/tokens/pairs.ts). `tokens.test.ts` checks each pair in both themes, and the Colors page on `Foundations/Tokens` shows the same pairs with their ratios. The newest pairs are `on-highlight` on `highlight` and `on-sun` on `sun` (text, 4.5:1), `accent` on `highlight` (non-text, 3:1: the focus ring where it falls on the mint band), and `chart-1` to `chart-4` on `surface` (non-text, 3:1). `divider` is decorative and not in the list.

## Typography

| Token | Value |
| --- | --- |
| `font-sans` | `'Instrument Sans', system-ui, sans-serif` |
| `font-mono` | `'DM Mono', ui-monospace, monospace` |
| `font-display` | `ui-serif, Georgia, 'Times New Roman', serif` |
| `text-xs` `sm` `md` `lg` `xl` `2xl` `3xl` | 0.75, 0.875, 1, 1.25, 1.75, 2.5, 4 rem |

The library does not bundle fonts. Storybook loads them from `@fontsource` (self-hosted, no third-party request): Instrument Sans 400, 500 and 600, and DM Mono 400 and 500. Without the fonts, the stack falls back to the system font.

**`font-display` is for `h1` only.** It is a system serif stack, so it looks different on each OS. The Dashboard `h1` uses weight 700, which is the fourth weight in the system; interface text uses 400, 500 and 600. The Foundations pages' `h1` uses sans 600. Numbers stay in sans, because old-style serif figures rise and fall and read poorly in metrics. The token is optional: set `--cl-font-display` to `var(--cl-font-sans)` to drop the serif. Then drop the `h1` weight to 600.

Status: the token is declared and shown on the Typography page. The Foundations pages' own headings still use sans 600. Whether to keep the system serif, or use an installed font, is an open question in [PRD.md](PRD.md).

## Spacing, shape, elevation

- Space (4px base): `space-1` 0.25, `-2` 0.5, `-3` 0.75, `-4` 1, `-6` 1.5, `-8` 2, `-12` 3, `-16` 4 rem.
- Radius, declared once in `:root` (the dark block inherits them):
  - `radius-control` 0.75rem (12px): small controls and their hover fills.
  - `radius-panel` 1rem (16px): popups and panels.
  - `radius-card` 1.5rem (24px): large surfaces such as cards and dialogs.
  - `radius-pill` 999px: buttons, pills and avatars.
  - Nested corners: the inner radius is the outer radius minus the padding between them.
- Shadow, layered in both themes:
  - `shadow-panel`: in light, three soft drop shadows. In dark, a 1px inner top highlight and one drop shadow.
  - `shadow-overlay`: for overlays such as dialogs and menus. Same layering, with larger spread.
  - Shadows mark height only. Do not use them to carry meaning.

## Focus

`focus-width` 2px and `focus-offset` 2px. The ring is an `outline`, never a `box-shadow`, so forced-colours mode keeps it. It uses `color-accent` and sits outside the control, so it is measured against the page. Exceptions: Tabs, MenuButton items and Accordion headings draw it inside (offset -2px), so it stays within its row or box.

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `motion-press` | 100ms | Button press |
| `motion-exit` | 150ms | Leaving |
| `motion-enter` | 200ms | Entering (dialog) |
| `ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Default |
| `ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Leaving |

Animate only `transform` and `opacity`. Every animated component has a `prefers-reduced-motion: reduce` block: the spinner stops, the dialog only fades.

## Sizes

Controls are at least 44px tall (Button `md` 2.75rem, TextField input 2.75rem), Button `lg` is 3.25rem, Tabs 3rem. Checkbox and RadioGroup rows, MenuButton items and the Dialog close button are 2.75rem. WCAG 2.2 asks for 24px at least; 44px is the house guideline for touch.

## Component patterns

- **States.** Stories show the states that matter for each component (for example default, error, disabled, loading, checked). Some states have a `...Dark` twin story, so axe checks their colours in dark too. Hover has no story of its own: its colours are token pairings in `src/tokens/pairs.ts`. The focus ring is checked by `check:browser`.
- **Loading is not disabled.** The button keeps focus, ignores activation, hides the label (still the accessible name) and shows a spinner, so its width never changes.
- **Error slot.** TextField reserves one line for its error (`min-height: 1.5rem`), so a one-line error moves nothing. A two-line error moves the content below by 36.9 px at 320 px. Checkbox and RadioGroup reserve no room, so showing an error moves what follows.
- **No wrapper.** Checkbox renders a fragment, so the label keeps its place when a hint or error appears. A changed root remounts the input and drops focus to `body`.
- **Required text.** `required` adds `requiredLabel` (default `(required)`) after the label, with one space. The brackets are part of the text, so a translation includes them.
- **Placeholder.** Placeholder text uses `--cl-color-text-muted`, the token hints use. The browser's default placeholder failed 4.5:1 on the dark surface.
- **Tab underline.** The selected tab has a 3px underline and the same font weight as the others, so widths do not shift.
- **Overflowing tabs fade.** When tabs are scrolled out of view, that edge fades (a mask, 2rem) so a clipped tab reads as "scroll for more". Nothing fades when every tab fits. The fade is a visual hint only; hidden tabs stay reachable by keyboard and screen reader.
- **Narrow screens.** Below 30rem the dialog actions take the full width, one per row, safest action first.
- **Dialogs ask clearly.** Name the thing in the title and repeat the verb on the buttons ("Delete workspace"). Avoid "Are you sure?" with OK and Cancel. Put the safest action first; it gets the focus.
- **Error text** says what to do, not what the person did wrong.

## Rules for component CSS

1. Use `var(--cl-*)`. No hex colours or raw sizes that a token already covers.
2. Literals that tokens cannot cover: the Dialog `::backdrop` colour (custom properties are unreliable there), the `#000` in Tabs' `mask-image` (a mask, not a colour), and the system colours `Canvas` and `Highlight` in Tabs' `forced-colors` block and `GrayText` in MenuButton's (forced colours replace the palette, and `aria-disabled` is not mapped to `GrayText` the way `:disabled` is). The Dashboard template's `forced-colors` block does the same for its chart fills, strokes, gridlines, tracks and legend swatches, using `Highlight`, `CanvasText`, `Canvas` and `GrayText`. Its status dots take `currentColor` and do not need a system colour.
3. Class names: short prefix, then `__element` and `--modifier` (`btn--primary`, `tf__error`).
4. Never remove the focus outline without drawing a replacement that meets 3:1.

## Adding or changing a token

1. If it is a colour used as text or a control edge, add its pairing to [`src/tokens/pairs.ts`](../src/tokens/pairs.ts) with the floor for its use. `tokens.test.ts` and the Colors page both read that list.
2. Edit `tokens.css` in both themes. Keep braces and `--name: value;` lines out of comments inside a theme block: `parseBlock` stops at the first `}` after the selector and matches any `--name: value;`, comments included.
3. If a light colour changes, update its copy in `.storybook/manager.ts`. The manager does not load `tokens.css`. The same file copies `appBorderRadius` (12, the value of `--cl-radius-control`), so change it when the control radius changes.
4. If it is a colour, add it to `PALETTE_TOKENS` and to each palette in `palettes.ts`. `npm test` fails until both are done.
5. Update the table above.
6. Run `npm test`.
