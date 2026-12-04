# StorybookUI

Accessible React components, tested for keyboard use and ARIA, written in TypeScript.

**Live demo:** [Storybook on GitHub Pages](https://syafrianahmad.github.io/storybook/). It opens on an Introduction page (what this is, the numbers behind it, a Dashboard preview and links). Try every component in light and dark, with the keyboard. The Foundations pages show the tokens: the colours with a pass or fail result for each contrast pair, the Palettes page, type, spacing, shape and elevation, and motion. The Palette picker in the Storybook toolbar (Default, Ink, Brick) changes the colours only, next to the Theme picker. It is part of the demo, not the package. The Dashboard page template is in Storybook only, not in the package.

> **Status: work in progress, source only.** Not published to npm. `Button`, `TextField`, `Tabs`, `Dialog`, `Checkbox`, `RadioGroup`, `Accordion`, `MenuButton` and `Badge` exist. The npm name is `storybookui` (lower case, as npm requires); it is `private` until a release.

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
import 'storybookui/tokens.css'
import 'storybookui/index.css'
```

`tokens.css` holds the design tokens (`--cl-*`) and `index.css` the component styles. They are separate files so the library never touches your `:root` without you asking.

Dark theme: set `data-theme="dark"` on any ancestor, for example `<html data-theme="dark">`.

TypeScript checks CSS imports by default. Vite projects already declare them (through `vite/client`); elsewhere add `declare module '*.css'` once.

### Button

`loading` keeps focus on the button and ignores clicks, Enter, Space and form submit, so it also stops a double submit.

```tsx
import { useState } from 'react'
import { Button } from 'storybookui'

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

Other props: `variant` (`primary`, `secondary`, `danger`), `size` (`md`, `lg`), and every attribute of a native button. `ref` is a plain prop (React 19).

### TextField

TextField never validates. You decide when to pass `error`. Showing it after blur and clearing it on the next keystroke works well:

```tsx
import { useState } from 'react'
import { TextField } from 'storybookui'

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

`required` adds "(required)" to the label in words; `requiredLabel` replaces those words, so translate them there. It is added after the label with one space, so write the brackets too if you want them (`requiredLabel="(wajib)"`). Your own `aria-describedby` is added to the hint and error ids, not swapped in. An error sets `aria-invalid` even if you pass your own value. Write errors that say what to do, not what the person did wrong.

### Tabs

`label` names the tab list for screen readers. Selection follows focus, so each panel should already be loaded.

```tsx
import { Tabs } from 'storybookui'

export function AboutTabs() {
  return (
    <Tabs
      label="About the library"
      items={[
        { id: 'overview', label: 'Overview', content: <p>Each tab shows one panel.</p> },
        { id: 'keyboard', label: 'Keyboard', content: <p>Arrow keys move between tabs.</p> },
      ]}
      onChange={(id) => console.log(id)}
    />
  )
}
```

`defaultValue` picks the tab selected first (default: the first one). To decide the selection yourself, pass `value` and update it in `onChange`:

```tsx
import { useState } from 'react'
import { Tabs } from 'storybookui'

export function ControlledTabs() {
  const [value, setValue] = useState('overview')

  return (
    <Tabs
      label="About the library"
      value={value}
      onChange={setValue}
      items={[
        { id: 'overview', label: 'Overview', content: <p>Each tab shows one panel.</p> },
        { id: 'keyboard', label: 'Keyboard', content: <p>Arrow keys move between tabs.</p> },
      ]}
    />
  )
}
```

### Dialog

You own `open`. Put the safest action first in `actions`: it receives focus when the dialog opens, unless `children` has a control before it. Escape and the × button in the corner call `onClose`. Clicking the dimmed page does nothing. The × has the accessible name `closeLabel` (default `Close`); translate it there.

```tsx
import { useState } from 'react'
import { Button, Dialog } from 'storybookui'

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

### Checkbox

A native checkbox with its label. It is uncontrolled unless you pass `checked`; use `defaultChecked` for a starting state. `hint` sits under the box, `error` shows under it and marks it invalid, and `required` adds `requiredLabel` (default `(required)`, after a space) to the label.

```tsx
import { useState } from 'react'
import { Checkbox } from 'storybookui'

export function ReleaseNotesOptIn() {
  const [checked, setChecked] = useState(false)

  return <Checkbox label="Send me release notes" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
}
```

### RadioGroup

One choice from a list, named by `label`. Arrow keys move and choose, and the group is one tab stop. Pass `value` to control it, or `defaultValue` for a starting choice. `name` is generated unless you pass one. `disabled` turns off every choice; `required` marks them and adds `requiredLabel` (default `(required)`, after a space) to the legend; `hint` and `error` work as in TextField.

```tsx
import { useState } from 'react'
import { RadioGroup } from 'storybookui'

export function ContactPreference() {
  const [value, setValue] = useState('email')

  return (
    <RadioGroup
      label="How should we contact you?"
      items={[
        { value: 'email', label: 'Email' },
        { value: 'sms', label: 'Text message' },
      ]}
      value={value}
      onChange={setValue}
    />
  )
}
```

### Accordion

Sections that open and close. Each heading is a native `<details>` summary, so the keyboard and screen readers work without extra code. Sections open independently.

```tsx
import { Accordion } from 'storybookui'

export function Faq() {
  return (
    <Accordion
      items={[
        { id: 'what', title: 'What is it?', content: <p>A component library, tested for keyboard use.</p> },
        { id: 'dark', title: 'Does it support dark mode?', content: <p>Set data-theme="dark" on any ancestor.</p> },
      ]}
    />
  )
}
```

### MenuButton

A button that opens a menu of actions. Arrow keys move through the items, Escape or a choice returns focus to the button, and a press outside closes the menu. With no `items` the button is not `disabled`: it stays in the Tab order (`aria-disabled`) and does not open.

```tsx
import { useState } from 'react'
import { MenuButton } from 'storybookui'

export function RowActions() {
  const [last, setLast] = useState('none yet')

  return (
    <>
      <MenuButton
        items={[
          { id: 'duplicate', label: 'Duplicate' },
          { id: 'archive', label: 'Archive' },
        ]}
        onSelect={setLast}
      >
        Actions
      </MenuButton>
      <p>Last action: {last}</p>
    </>
  )
}
```

### Badge

A non-interactive `<span>` status label with an `aria-hidden="true"` icon and a visually hidden status prefix (`variantLabel`) so meaning never rests on colour alone.

```tsx
import { Badge } from 'storybookui'

export function StatusBadges() {
  return (
    <>
      <Badge>In review</Badge>
      <Badge variant="success">Published</Badge>
      <Badge variant="danger" variantLabel="">Danger: failed</Badge>
    </>
  )
}
```

`children` is required. `variant` is `info` (default), `success` or `danger` (unknown values fall back to `info`). `variantLabel` defaults to `Info`, `Success` or `Danger`; pass `""` when `children` already states the status. Native `<span>` attributes and `ref` pass through (`aria-label` and `aria-labelledby` require an explicit valid `role`).

## Components

| Component | Status |
| --- | --- |
| `Button` | Variants `primary`, `secondary`, `danger`. Sizes `md`, `lg`. `loading` keeps focus and ignores activation. |
| `TextField` | Label, hint and error tied to one input. The app decides when to pass `error` (usually after blur). The error line keeps one line of height; a two-line error moves what follows. |
| `Tabs` | `<Tabs label items />`. One tab stop for the whole list; arrow keys, Home and End move between tabs and selection follows focus. `value` makes selection controlled. |
| `Dialog` | A native `<dialog>` opened with `showModal()`. Focus goes to the first control, cycles inside, and returns to the opener. Escape and the × button close (the × is named by `closeLabel`); clicking the dimmed page does not. |
| `Checkbox` | A native checkbox with its label. Controlled with `checked`, or uncontrolled with `defaultChecked`. `hint`, `error` (marks it invalid) and `requiredLabel`. |
| `RadioGroup` | Native radios in a fieldset, named by a legend. `value` to control it, or `defaultValue`. One tab stop; arrow keys choose. `name`, `disabled`, `required`, `hint`, `error`, `orientation` (`horizontal` for one row). |
| `Accordion` | Native `<details>` sections. Each opens and closes on its own. |
| `MenuButton` | A button that opens a menu, following the WAI-ARIA menu button pattern: arrow keys, Home and End, Escape returns focus to the button. With empty `items` the trigger is `aria-disabled` and does not open. Escape stops at the menu, so a Dialog around it stays open. Near the right edge of the screen the menu lines up with the button's end, so it stays on screen. |
| `Badge` | Non-interactive `<span>` status label (`info`, `success`, `danger`) with an `aria-hidden="true"` variant icon and translatable `variantLabel`. |

## Known limits

- TextField's error slot keeps one line. A two-line error moves the content below it by 36.9 px at 320 px.
- Checkbox and RadioGroup reserve no room for an error, so showing one moves what follows.
- RTL is not tested. Tabs' arrow keys, the scroll that keeps the selected tab in view, and the tab fade assume left-to-right.
- Tests run in Chromium only. Dialog's sticky close button and initial focus are not checked in Firefox or WebKit.
- Escape with focus on the MenuButton trigger does not close an open menu.
- Dialog's Tab cycle follows DOM order for a positive `tabindex`, not the browser's order. Hidden controls are skipped with `checkVisibility()`; a browser without it (before Chrome 121, Firefox 125, Safari 17.4) does not skip a hidden control placed first.
- MenuButton picks the side of its menu when it opens; resizing the window while it is open does not move it.

## Project docs

Product requirements, architecture, design system, code style, testing and rules for AI agents are in [docs/](docs/README.md).

## Accessibility

- Native elements first; ARIA only where no native element does the job.
- Every story is checked with the Storybook accessibility addon (axe), and a violation fails the test. Some stories have a `...Dark` twin, which axe checks in dark. Axe catches only part of WCAG, so keyboard and screen reader checks are also done by hand.
- The by-hand checks and their results are in [docs/manual-checks.md](docs/manual-checks.md).
- Text contrast is 4.5:1 and control borders, the focus ring and chart colours are 3:1. The colour pairings are listed in `src/tokens/pairs.ts`, and `src/tokens/tokens.test.ts` checks them in both themes.

## Develop

```sh
npm run storybook   # docs and sandbox on :6006
npm test            # token tests and every story, in a real browser
npm run build       # library into dist/
npm run check:package   # packs the tarball, installs it in an empty project, compiles the README examples (after build)
npm run build-storybook && npm run check:browser   # real key presses in a real browser
npm run build-storybook && npm run check:coverage  # every component named in the exports, stories, docs and checks
npm run check:intro # Introduction counts and Dashboard screenshots are current (after test and check:browser)
npm run shots:intro # builds Storybook and takes the Introduction's Dashboard screenshots again
npm run verify      # all the CI gates, stops at the first failure
```

## Release

Not published yet: `package.json` is `private: true`. Changes are recorded with [Changesets](https://github.com/changesets/changesets) (`npm run changeset`). The release workflow is manual for now; see [ARCHITECTURE](docs/ARCHITECTURE.md#ci-and-release).

## License

MIT
