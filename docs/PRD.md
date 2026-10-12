# Product requirements

Status as of 2026-10-09. Terms such as Token, Theme, Pairing and Contrast floor are defined in [CONTEXT.md](../CONTEXT.md).

## Problem

Many UI kits look right and still fail with a keyboard or a screen reader. The people who depend on those find out first. This library makes accessibility the product: components are built on native elements, tested for keyboard use and ARIA, and colour contrast is enforced by tests instead of by eye.

It is also a portfolio piece. Every claim (keyboard works, contrast holds, the package is clean) should be checkable by running one command.

## Goals

1. Four components that work by keyboard, screen reader, zoom and reduced motion: Button, TextField, Tabs, Dialog.
2. Every claim has a gate: lint, build, publint, token tests, story tests with axe in both themes, and a real-browser check.
3. A small typed API a developer can learn from one README section per component.
4. A package that can be published to npm without surprises.
5. Learn TypeScript on a real codebase.

## Non-goals (0.x)

- A full UI kit. Complex widgets (Combobox, DatePicker, nested menus) are out. If one is ever needed, wrap React Aria or Radix and say so in the README.
- Tailwind, CSS-in-JS, or a runtime theming engine.
- Automatic `prefers-color-scheme`. The consumer picks the theme with `data-theme`.
- Visual regression service (Chromatic).
- CommonJS output. The package is ESM only.

## Users

- **End users of apps built with the library:** keyboard-only, screen reader (checked with Orca on Linux), browser zoom up to 400%, reduced motion, forced colours.
- **Developers:** React 19 teams that want accessible parts without a styling framework. They import two stylesheets and use typed components.
- **Reviewers:** open Storybook, run `npm test`, read these docs.

## Requirements

### Cross-cutting

| ID | Requirement | Enforced by |
| --- | --- | --- |
| X1 | Every interactive element can be reached and used with the keyboard alone. | Story `play` tests, `check:browser` |
| X2 | Text contrast is at least 4.5:1. Control borders and the focus ring are at least 3:1. Both themes. | `src/tokens/tokens.test.ts` |
| X3 | The focus ring is always visible and survives forced-colours mode. | axe, `check:browser` |
| X4 | Meaning never rests on colour alone (icon, shape or text as well). | Review, stories |
| X5 | Motion respects `prefers-reduced-motion`. | `check:browser` |
| X6 | No horizontal scroll at 320 CSS px. | `check:browser` |
| X7 | Native elements first. ARIA only where no native element does the job. | Review |
| X8 | Light and dark through `data-theme`. The library never writes to the consumer's `:root` unasked, so tokens ship as a separate file. | Package `exports` |
| X9 | React 19 as a peer dependency. ESM. Types included. | publint, build |

### Components

| Component | Requirements |
| --- | --- |
| **Button** | Variants `primary`, `secondary`, `danger`. Sizes `md`, `lg`. `type="button"` by default. A disabled button is skipped by Tab. `loading` sets `aria-busy`, keeps focus, ignores click, Enter, Space and form submit, and keeps the button width. Native attributes pass through. |
| **TextField** | Visible label, with "(required)" written in words. Optional hint. `error` comes from the consumer; the component never validates. `aria-invalid` and `aria-describedby` (hint, then error). The error has an icon and text, and sits in a slot that reserves its height. `id` is generated unless given. |
| **Tabs** | `label`, `items`, `value` (controlled) or `defaultValue`, `onChange`. One tab stop for the whole list. Left and Right Arrow wrap; Home and End jump. Selection follows focus. Panels are hidden, not unmounted, so `aria-controls` always resolves. Panels are focusable. Edges fade when tabs are scrolled out of view. |
| **Dialog** | Native `<dialog>` opened with `showModal()`. Controlled by `open` and `onClose`. Escape and the × button in the corner call `onClose`. Tab and Shift+Tab cycle inside, the × included; focus on open still lands on the first action. Focus returns to the opener. A click on the dimmed page does nothing. Named by the title, described by the description. Actions go full width below 30rem. |
| **Checkbox** | Native checkbox inside its label. `checked` or `defaultChecked`. Space toggles; a click on the label toggles. |
| **RadioGroup** | Native radios in a `fieldset` with a `legend`. `value` (controlled) or `defaultValue`, `onChange(value)`. One tab stop; arrow keys choose. |
| **Accordion** | Native `details` and `summary`. Each section opens on its own. No state of its own. |
| **MenuButton** | WAI-ARIA menu button pattern. `aria-haspopup`, `aria-expanded`, `role="menu"` named by the trigger. ArrowDown opens on the first item, ArrowUp on the last; arrows, Home and End move and wrap. Escape and a choice return focus to the trigger. Tab and a press outside close the menu. `onSelect(id)`. |

## Acceptance

A change is done when CI is green: `npm run lint`, `npm run build`, `npm run lint:package`, `npm run check:package`, `npm test`, `npm run build-storybook`, `npm run check:browser`. Before a release, the screen reader table in [manual-checks.md](manual-checks.md) is filled in.

## Status

| Item | State |
| --- | --- |
| Spike, tokens, Button, TextField, Tabs, Dialog | Done |
| README usage examples | Done |
| Real-browser keyboard, reflow, reduced motion, forced colours checks | Done (2026-10-09), `npm run check:browser`, also run in CI |
| UI/UX mockup (six artboards: overview, foundations, four components) | Done as a design file outside the repo. Token names there are short (`--ac`); the code names in `tokens.css` are the real ones |
| Screen reader pass (Orca) | Pending, run by hand |
| Distribution | GitHub only for now (no npm account) |
| npm release | Deferred: needs an npm account, a real scope instead of `@your-scope`, a `repository` field, and removing `private`. `release.yml` is manual until then |
| Storybook demo on GitHub Pages | Live (2026-10-12) at https://syafrianahmad.github.io/storybook/, deployed by `pages.yml` on pushes to `main` |
| Checkbox, RadioGroup, Accordion, MenuButton; Tabs `value`; Dialog close button | Done (2026-10-12), each with stories in light and dark, README examples compiled by `check:package` |

## Open questions

- The npm scope, and the product name.
- GitHub Pages demo: `pages.yml` deploys on pushes to `main`. Storybook writes relative URLs, so no `base` subpath is needed (checked by running `check:browser` against a copy served under a fake subpath).
- Docs language is English. Keep it?

## Risks

- axe catches only part of WCAG. The manual checks are the other half.
- README examples can go stale: no CI step compiles them.
- GitHub Actions are pinned to major tags, not commit SHAs.
- `npm run build` uses `cp`, so it needs Linux or macOS.
