# @your-scope/ui

Accessible React components, tested for keyboard use and ARIA, written in TypeScript.

> **Status: work in progress, source only.** Not published to npm. `Button`, `TextField`, `Tabs` and `Dialog` exist. `@your-scope` in `package.json` is a placeholder for a future npm scope.

## Run it

```sh
git clone <this repo>
cd <this repo>
npm ci
npm run storybook
```

React 19 is a peer dependency.

## Use (once published)

```tsx
import { Button } from '@your-scope/ui'
import '@your-scope/ui/tokens.css'
import '@your-scope/ui/index.css'

export function Save() {
  return <Button variant="primary">Save changes</Button>
}
```

`tokens.css` holds the design tokens (`--cl-*`) and `index.css` the component styles. Both are separate files so the library never touches your `:root` without you asking.

Dark theme: set `data-theme="dark"` on any ancestor, for example `<html data-theme="dark">`.

## Components

| Component | Status |
| --- | --- |
| `Button` | Variants `primary`, `secondary`, `danger`. Sizes `md`, `lg`. `loading` keeps focus and ignores activation. |
| `TextField` | Label, hint and error tied to one input. The app decides when to pass `error` (usually after blur). The error line keeps its height, so nothing jumps. |
| `Tabs` | `<Tabs label items />`. One tab stop for the whole list; arrow keys, Home and End move between tabs and selection follows focus. |
| `Dialog` | A native `<dialog>` opened with `showModal()`. Focus goes to the first control, cycles inside, and returns to the opener. Escape closes; clicking the dimmed page does not. |

## Accessibility

- Native elements first; ARIA only where no native element does the job.
- Every story is checked with the Storybook accessibility addon, in light and dark. Axe catches only part of WCAG, so keyboard and screen reader checks are also done by hand.
- The by-hand checks and their results are in [docs/manual-checks.md](docs/manual-checks.md).
- Text contrast is 4.5:1 and control borders and the focus ring are 3:1. A test enforces this for every colour token in both themes.

## Develop

```sh
npm run storybook   # docs and sandbox on :6006
npm test            # token tests and every story, in a real browser
npm run build       # library into dist/
```

## Release

Releases use [Changesets](https://github.com/changesets/changesets). Describe a change with `npx changeset`, merge, then merge the "Version Packages" pull request the release workflow opens.

## License

MIT
