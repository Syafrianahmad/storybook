# @your-scope/ui

Accessible React components, tested for keyboard use and ARIA, written in TypeScript.

**Live demo:** [Storybook on GitHub Pages](https://syafrianahmad.github.io/storybook/). Try every component in light and dark, with the keyboard.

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

### Set up

Import both stylesheets once, at the root of your app:

```tsx
import '@your-scope/ui/tokens.css'
import '@your-scope/ui/index.css'
```

`tokens.css` holds the design tokens (`--cl-*`) and `index.css` the component styles. They are separate files so the library never touches your `:root` without you asking.

Dark theme: set `data-theme="dark"` on any ancestor, for example `<html data-theme="dark">`.

### Button

`loading` keeps focus on the button and ignores clicks, Enter, Space and form submit, so it also stops a double submit.

```tsx
import { useState } from 'react'
import { Button } from '@your-scope/ui'

export function SaveButton() {
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    await saveChanges() // your own function
    setSaving(false)
  }

  return (
    <Button loading={saving} onClick={save}>
      Save changes
    </Button>
  )
}
```

Other props: `variant` (`primary`, `secondary`, `danger`), `size` (`md`, `lg`), and every attribute of a native button.

### TextField

TextField never validates. You decide when to pass `error`. Showing it after blur and clearing it on the next keystroke works well:

```tsx
import { useState } from 'react'
import { TextField } from '@your-scope/ui'

export function EmailField() {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  return (
    <TextField
      label="Email"
      hint="We send the receipt here."
      type="email"
      autoComplete="email"
      required
      value={value}
      error={error}
      onChange={(event) => {
        setValue(event.target.value)
        setError('')
      }}
      onBlur={() => setError(/^\S+@\S+\.\S+$/.test(value) ? '' : 'Enter an email like name@domain.com')}
    />
  )
}
```

`required` adds "(required)" to the label in words. Write errors that say what to do, not what the person did wrong.

### Tabs

`label` names the tab list for screen readers. Selection follows focus, so each panel should already be loaded.

```tsx
import { Tabs } from '@your-scope/ui'

export function AboutTabs() {
  return (
    <Tabs
      label="About the library"
      items={[
        { id: 'overview', label: 'Overview', content: <p>Four components, tested for keyboard use.</p> },
        { id: 'keyboard', label: 'Keyboard', content: <p>Arrow keys move between tabs.</p> },
      ]}
      onChange={(id) => console.log(id)}
    />
  )
}
```

`defaultValue` picks the tab selected first (default: the first one).

### Dialog

You own `open`. Put the safest action first in `actions`: it receives focus when the dialog opens. Escape calls `onClose`. Clicking the dimmed page does nothing.

```tsx
import { useState } from 'react'
import { Button, Dialog } from '@your-scope/ui'

export function DeleteWorkspace({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete {name}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Delete workspace “${name}”?`}
        description="This removes the workspace and its saved stories. This can't be undone."
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep workspace
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onDelete()
                setOpen(false)
              }}
            >
              Delete workspace
            </Button>
          </>
        }
      />
    </>
  )
}
```

Name the thing in the title and repeat the verb on the buttons. Avoid "Are you sure?" with OK and Cancel.

## Components

| Component | Status |
| --- | --- |
| `Button` | Variants `primary`, `secondary`, `danger`. Sizes `md`, `lg`. `loading` keeps focus and ignores activation. |
| `TextField` | Label, hint and error tied to one input. The app decides when to pass `error` (usually after blur). The error line keeps its height, so nothing jumps. |
| `Tabs` | `<Tabs label items />`. One tab stop for the whole list; arrow keys, Home and End move between tabs and selection follows focus. |
| `Dialog` | A native `<dialog>` opened with `showModal()`. Focus goes to the first control, cycles inside, and returns to the opener. Escape closes; clicking the dimmed page does not. |

## Project docs

Product requirements, architecture, design system, code style, testing and rules for AI agents are in [docs/](docs/README.md).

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
npm run build-storybook && npm run check:browser   # real key presses in a real browser
```

## Release

Releases use [Changesets](https://github.com/changesets/changesets). Describe a change with `npx changeset`, merge, then merge the "Version Packages" pull request the release workflow opens.

## License

MIT
