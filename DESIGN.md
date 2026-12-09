# DESIGN.md — Agent Contract for StorybookUI (`storybookui`)

Machine- and human-readable design contract for AI coding agents and contributors working in this repository.

- **Single source of truth (values):** [`src/tokens/tokens.css`](src/tokens/tokens.css) (`--cl-*` semantic tokens)
- **Single source of truth (contrast floors):** [`src/tokens/pairs.ts`](src/tokens/pairs.ts) (checked in light & dark by `tokens.test.ts`)
- **Full design rationale & token tables:** [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md)
- **Vocabulary:** [`CONTEXT.md`](CONTEXT.md) (use `Token`, `Theme`, `Palette`, `Pairing`, `Contrast floor`, `Template`)
- **Workflow & CI gates:** [`docs/AGENTS.md`](docs/AGENTS.md)

If this file disagrees with `tokens.css` or component code, verify whether the code broke this contract before editing either side.

---

## 1. Core Guardrails

1. **Calm, flat, high contrast.** One bottle-green accent (`--cl-color-accent`) on a neutral stone page (`--cl-color-bg`) and white surface (`--cl-color-surface`). No pink, peach, violet or Tailwind default hues (the old `#4338CA` was indigo-700), no colour gradients, no neon glows, no glassmorphism. Shadows are tinted with stone, not a colour.
2. **Every colour comes from `var(--cl-*)`.** Never write hex, `rgb()`, `hsl()`, `oklch()`, or raw colour strings in component/template CSS or TSX. Enforced by `npm run check:tokens` (only `mask` declarations and reasoned entries in `ALLOWED` are exempt).
3. **Never put text on data/fill tokens without an `on-*` pair.** `highlight`, `sun`, and `chart-1..4` are fills/strokes only. Text on `highlight` uses `--cl-color-on-highlight`; text on `sun` uses `--cl-color-on-sun`. Never place `--cl-color-text` or `--cl-color-accent` on data fills.
4. **Shape and words carry meaning, never colour alone.** Errors include an icon + `role="alert"` text; `Badge` and `Alert` include an icon + visually hidden `variantLabel`; selected `Tabs` have a 3px underline.
5. **Native HTML first.** Style native `<button>`, `<input>`, `<dialog>`, `<details>/<summary>`, `<fieldset>/<legend>` before reaching for custom ARIA widgets.
6. **Minimum touch target = 44px (`2.75rem`)** on interactive controls (`Button`, `TextField`, `Select`, `Combobox` input, arrow button and options, `Textarea`, `Checkbox`, `Switch`, `RadioGroup`, `Tabs`, `MenuButton`, `Dialog` close button, `Table` sort buttons).
7. **Focus ring = `outline`, never `box-shadow`**, so `forced-colors` preserves it (`--cl-focus-width: 2px`, `--cl-focus-offset: 2px`, colour `--cl-color-accent`; inset `-2px` for `Tabs`, `MenuButton` items, and `Accordion` headings).
8. **One corner per kind.** Controls (`Button`, `MenuButton` trigger, `TextField`, `Select`, `Combobox` field and options, `Textarea`, `Checkbox`/`Switch`/`RadioGroup` rows, the `Switch` track, `Tabs`, menu items, `Table` sort buttons) and `Alert` boxes use `radius-control` (12px). Panels and popups use `radius-panel` (16px, `Accordion` item, menu, the `Combobox` list), cards and `Dialog` use `radius-card` (24px). Only `Badge` (and the status tags in templates, which are badges) is a pill: its radius is half its one-line height. Controls are never pills.
9. **Disabled = dashed outline + muted text.** A disabled `Button`, `MenuButton` trigger, `TextField`, `Select`, `Combobox`, `Textarea`, `Checkbox`, `Switch` or `RadioGroup` has a dashed `border-control` border (3:1 or more on `bg` and `surface` in both themes) on the page colour, and `text-muted` text and label (4.5:1). It never relies on the browser's grey, which reaches only about 3:1 in dark. Enabled controls keep a solid border or a fill.
10. **Minimal, gated motion.** CSS only. Animate `transform` and `opacity` only, using `--cl-motion-*` and `--cl-ease-*` (the one exception is the Accordion content height). Every animation must degrade inside `@media (prefers-reduced-motion: reduce)`: no transform moves there, a fade may stay. No bounce, overshoot or decorative loop. Focus never waits for an animation. Per-component table: `docs/DESIGN-SYSTEM.md` (Motion) and `Foundations/Motion`.

---

## 2. Use This, Not That (Component & Pattern Matrix)

Use this table before creating UI or modifying a component/template.

| Need | Use this | Not that | Why |
| --- | --- | --- | --- |
| Clickable action | `Button` (`variant`: `'primary' \| 'secondary' \| 'danger'`, `size`: `'md' \| 'lg'`) | Raw `<button>` or clickable `<div>` | `type="button"` default, 44px target, verified contrast, focus ring |
| Busy / submitting button | `<Button loading>` (`aria-busy`, focus kept, clicks ignored) | `<Button disabled>` for loading | `disabled` drops keyboard focus to `<body>` and shifts layout |
| Single-line text input | `TextField` (`label`, `hint`, `error`, `required`, `requiredLabel`) | Raw `<input>` + placeholder as label | Keeps stable 1-line error slot (`min-height: 1.5rem`), wires `aria-describedby` + `aria-invalid` + `role="alert"` |
| One choice from a fixed list (more than ~5, or no room for radios) | `Select` (`label`, `hint`, `error`, `<option>` children) | A hand-made listbox, or a `<select>` without a visible label | Native list, keys and type-ahead; TextField's error wiring and reserved slot |
| One choice from a long list people know by name (time zones, countries; more than ~15) | `Combobox` (`label`, `hint`, `error`, `options`, `value`/`defaultValue`, `onChange`, `name`) | A `Select` with hundreds of options, a `TextField` with a `<datalist>`, or free text checked afterwards | WAI-ARIA editable combobox with list autocomplete: typing filters, `aria-activedescendant` keeps focus in the field, Enter or a click chooses (Tab does not), a debounced polite count, disabled options |
| Several lines of text | `Textarea` (`rows`, `maxLength` + `showCount`) | `<input>` for long text, or a live counter that speaks on every key | Vertical resize only; the count speaks only near the limit |
| A setting that is on or off | `Switch` (`label`, `hint`) | A `Checkbox` styled as a toggle, a `<button aria-pressed>`, or On/Off text in the label | Native checkbox with `role="switch"`; knob side and check, not colour alone |
| Binary opt-in / toggle in a form | `Checkbox` (`label`, `hint`, `error`, `required`) | Custom `<div role="checkbox">` or wrapped root that remounts on error | Native checkbox in a fragment; focus survives when hint/error mounts |
| Mutually exclusive choices (2–5 items) | `RadioGroup` (`label`, `items`, `value`/`defaultValue`, `onChange`, `orientation: 'horizontal'` for a short filter on one row) | Multiple `Checkbox`es or ungrouped `<input type="radio">` | Native `<fieldset>/<legend>` + single Tab stop + arrow navigation |
| Switch views in place | `Tabs` (`label`, `items`, `value`/`defaultValue`, `onChange`) | Multiple `Button`s styled as tabs | Roving `tabindex`, Arrow/Home/End keys, overflow edge fade mask; wraps onto more rows when two tabs cannot sit side by side (320 px with 200% text) |
| Expandable independent sections | `Accordion` (`items`) | Custom JS `aria-expanded` divs | Native `<details>/<summary>` handles keyboard and screen readers |
| Action list triggered by a button | `MenuButton` (`items`, `onSelect`, `variant`) | `<select>` for commands or `Dialog` for short action lists | WAI-ARIA menu button: focus into menu, Arrow/Home/End, Escape stops propagation inside `Dialog` |
| Confirmation / blocking task | `Dialog` (`open`, `onClose`, `title`, `description`, `actions`) | `window.confirm()` or custom portal div | Native `<dialog>` via `showModal()`, inert backdrop, Tab trap, safest action first gets initial focus |
| Short status tag (non-interactive) | `Badge` (`variant`: `'info' \| 'success' \| 'danger'`, `variantLabel`) | Coloured `<span>` without icon/status text, or `aria-label` on `<span>` without valid `role` | Enforces icon + visually hidden status label; blocks invalid WAI-ARIA 1.2 naming on generic `<span>` |
| Data in rows and columns | `Table` (`caption`, `columns`, `rows`, `rowKey`; `sortValue` per sortable column; `narrow="stack"` when a cell holds a menu) | `<div>` grids, a table without a caption, or `onClick` on a `<th>` | Native table semantics, `scope`, sort buttons with `aria-sort`, no sideways page scroll at 320 px |
| A message after an action | `Alert` (`role` `status` or `alert`, `variant`, `title`), rendered empty before the message | Mounting a new `role="status"` together with its text, or `role="alert"` for routine news | The live region exists first, so the message is announced; icon + read-out word, not colour alone |
| Text for screen readers only | `VisuallyHidden`, or the `visually-hidden` class on another element | `display: none`, `aria-label` on a generic element, or a template's own hidden class | One tested utility; stays in the accessibility tree |
| Page layout example | `src/templates/<Name>/` (Storybook only) | Exporting templates from `src/index.ts` or importing templates inside `src/components/` | Enforced by `npm run check:coverage`; package ships primitives only |
| Dark appearance | `data-theme="dark"` on an ancestor | `@media (prefers-color-scheme: dark)` or dark-only hardcodes | Consumer controls theme explicitly; `color-scheme` follows `data-theme` |
| Component styling | `var(--cl-*)` in component `.css` (BEM: `btn--primary`, `tf__error`) | Inline `style={{...}}`, utility CSS framework, or literal `#hex`/`rgb()` | Keeps package zero-dependency and theme/palette swappable |
| High-contrast / forced colours | System colours (`Canvas`, `CanvasText`, `Highlight`, `GrayText`) inside `@media (forced-colors: active)` | Ignoring `forced-colors` or relying on `box-shadow` | Required by `check:browser` forced-colors checks |

---

## 3. Token Contract Summary

All 51 tokens live in `src/tokens/tokens.css`. Never invent ad-hoc `--cl-*` names without adding them to `tokens.css` (and `pairs.ts` + `palettes.ts` if colour, plus `.storybook/manager.ts` if light colour).

- **Surfaces & text (6):** `bg`, `surface`, `text`, `text-muted`, `divider` (decorative only), `border-control`
- **Interactive & status (11):** `accent`, `accent-hover`, `accent-soft`, `on-accent`, `danger`, `danger-hover`, `danger-soft`, `on-danger`, `success`, `highlight`/`on-highlight`, `sun`/`on-sun`
- **Data series (3):** `chart-1`, `chart-2`, `chart-3` (fills/strokes only; min 3:1 vs `surface`)
- **Elevation (2):** `shadow-panel`, `shadow-overlay` (height only, never semantic meaning)
- **Type (9):** `font-sans`, `font-mono`, `text-xs`..`text-3xl` (every `h1` is `font-sans` 600; keep numbers in sans)
- **Space (7):** `space-1` (0.25rem) through `space-12` (3rem) on a 4px grid
- **Radius (4):** `radius-control` (12px, every control), `radius-panel` (16px), `radius-card` (24px), `radius-pill` (999px, round shapes in templates; `Badge` uses half its one-line height so a wrapped badge does not cut its text)
- **Focus & motion (7):** `focus-width`, `focus-offset`, `motion-press` (100ms), `motion-exit` (150ms), `motion-enter` (200ms), `ease-out`, `ease-in`

*Note:* the exported scale tokens are part of the public CSS API (`dist/tokens.css`) and the Foundations docs even when only a template uses them (`text-3xl`, for one); do not remove one as a "dead token" without the owner's decision. `npm test` fails when a token is used by no component or template (`scripts/token-usage.mjs`). The owner removed the two unused ones, the fourth chart colour and the top spacing step (4rem), on 2026-12-05.

---

## 4. Anti-Slop Rules

Reject any AI-generated UI or story that introduces:
- Purple/indigo-to-pink gradients, glowing borders, or glassmorphism cards.
- Generic placeholder copy ("Are you sure?" + "OK / Cancel" dialogs; use verb-specific actions like "Delete workspace" with safest action first).
- Hardcoded hex/rgb/oklch values or inline `style={{...}}` colour overrides in components/templates.
- Extra component variants or props without a real user state (keep choice narrow; avoid variant bloat).
- New runtime dependencies for behaviour native HTML/CSS already provides.
- An area fill under a line whose axis does not start at 0 (it overstates the change). Draw the line and gridlines only, or start the axis at 0.
- Chart series that differ by colour alone. Give each series a shape too: filled vs hollow bar (2px border), circle/square/diamond swatches, a thinner donut band.

---

## 5. Automated Enforcement

Before considering any UI or token change done, run:
- `npm run check:tokens` — blocks literal colours in `src/components` and `src/templates` (`.css` and non-story `.tsx`).
- `npm test` — verifies all colour pairings in `pairs.ts` (light & dark, all 4 palettes) plus every story + `axe-core` in real Chromium.
- `npm run verify` — full 10-gate CI sequence (`lint`, `check:tokens`, `build`, `lint:package`, `check:package`, `test`, `build-storybook`, `check:coverage`, `check:browser`, `check:intro`). `check:intro` fails when the Introduction counts or Dashboard screenshots are stale: fix with `npm run check:intro -- --write` and `npm run shots:intro`.
