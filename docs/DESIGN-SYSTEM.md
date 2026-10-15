# Design system

The single source of truth is [`src/tokens/tokens.css`](../src/tokens/tokens.css). This page explains it; if they disagree, the file wins. Colour changes start in `tokens.test.ts`, not in the CSS.

## Principles

- **Calm and high contrast.** One cobalt accent on cool neutrals. No gradients, glows or decorative backgrounds.
- **Accessibility is measured.** Contrast ratios are computed and tested for both themes.
- **Shape and text carry meaning, not colour alone.** Errors have an icon and words. The selected tab has an underline.
- **Native behaviour is kept.** We style native elements instead of replacing them.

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
| `color-bg` | `#F1F3F5` | `#0F1318` | Page background |
| `color-surface` | `#FFFFFF` | `#171C23` | Cards, inputs, dialogs |
| `color-text` | `#14181F` | `#E8EAED` | Body text |
| `color-text-muted` | `#4B5563` | `#A4ABB5` | Hints, secondary text |
| `color-divider` | `#D5D9DF` | `#2A313B` | Decorative lines only (exempt from contrast) |
| `color-border-control` | `#7B8492` | `#8A929E` | Borders of inputs and controls |
| `color-accent` | `#1649C9` | `#7FA6FF` | Primary action, focus ring, links |
| `color-accent-hover` | `#113A9E` | `#A5C0FF` | Hover on accent |
| `color-accent-soft` | `#E6EDFB` | `#1B2A4A` | Hover background for secondary controls and tabs |
| `color-on-accent` | `#FFFFFF` | `#0B1226` | Text on accent |
| `color-danger` | `#B42318` | `#FF8F85` | Destructive action, error text |
| `color-danger-hover` | `#8E1B12` | `#FFB1A9` | Hover on danger |
| `color-danger-soft` | `#FDECEA` | `#3A1B1A` | Error background |
| `color-on-danger` | `#FFFFFF` | `#2A0A08` | Text on danger |
| `color-success` | `#1B6B3A` | `#6FD08C` | Success text |

### Contrast floor

| Kind | Minimum | WCAG |
| --- | --- | --- |
| Text | 4.5:1 | 1.4.3 |
| Control borders, focus ring | 3:1 | 1.4.11 |

The list of pairings that must meet the floor (for example `color-on-accent` on `color-accent`) is in `tokens.test.ts`. A new pairing is added there first, then checked in both themes.

## Typography

| Token | Value |
| --- | --- |
| `font-sans` | `'Instrument Sans', system-ui, sans-serif` |
| `font-mono` | `'DM Mono', ui-monospace, monospace` |
| `text-xs` `sm` `md` `lg` `xl` `2xl` `3xl` | 0.75, 0.875, 1, 1.1875, 1.4375, 2.0625, 3.5 rem |

The library does not bundle fonts. Storybook loads them from `@fontsource` (self-hosted, no third-party request). Without the fonts, the stack falls back to the system font.

## Spacing, shape, elevation

- Space (4px base): `space-1` 0.25, `-2` 0.5, `-3` 0.75, `-4` 1, `-6` 1.5, `-8` 2, `-12` 3, `-16` 4 rem.
- Radius: `radius-control` 0.375rem, `radius-panel` 0.625rem.
- Shadow: `shadow-panel` (subtle in light, an inner highlight in dark), `shadow-overlay` for dialogs.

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

- **States.** Stories show the states that matter for each component (for example default, error, disabled, loading, checked). Some states have a `...Dark` twin story, so axe checks their colours in dark too. Hover has no story of its own: its colours are token pairings in `tokens.test.ts`. The focus ring is checked by `check:browser`.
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
2. Literals that tokens cannot cover: the Dialog `::backdrop` colour (custom properties are unreliable there), the `#000` in Tabs' `mask-image` (a mask, not a colour), and the system colours `Canvas` and `Highlight` in Tabs' `forced-colors` block and `GrayText` in MenuButton's (forced colours replace the palette, and `aria-disabled` is not mapped to `GrayText` the way `:disabled` is).
3. Class names: short prefix, then `__element` and `--modifier` (`btn--primary`, `tf__error`).
4. Never remove the focus outline without drawing a replacement that meets 3:1.

## Adding or changing a token

1. If it is a colour used as text or a control edge, add its pairing to `tokens.test.ts` and see it fail or pass.
2. Edit `tokens.css` in both themes.
3. Update the table above.
4. Run `npm test`.
