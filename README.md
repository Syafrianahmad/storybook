# StorybookUI

Accessible React components, tested for keyboard use and ARIA, written in TypeScript.

**Live demo:** [Storybook on GitHub Pages](https://syafrianahmad.github.io/storybook/). It opens on an Introduction page (what this is, live components to Tab through, the numbers behind it, how to install from source, a Dashboard preview and links). Each component has one docs page in the same order: a one-sentence lead, the main example, its variants in a grid, when to use it and when not, a keyboard table, an ARIA table (roles, attributes, announcements) and the props, each with a description. Every keyboard and ARIA row links to the story or browser check that proves it. Try every component in light and dark, with the keyboard. The Foundations pages show the tokens: the colours with one contrast matrix (colours on top by backgrounds, each checked pair with its ratio and a pass or fail), the Palettes page, type, spacing, shape and elevation, and motion. Each token has a button that copies `var(--cl-…)`, the list of components that use it (folded under "Used by"), and Do and Don't examples for when to use it. `Foundations/Focus & States` shows every interactive component's focus ring, hover, pressed, disabled and error states, and `Foundations/Layout & Reflow` the page widths, grids, breakpoints and the 320 px rule, read from the CSS. Five more pages cover how the components meet people's settings: `Right-to-left & language` (each component side by side in both directions, long German labels, and an audit of left and right in the CSS), `Target size` (every control's hit area measured in the page against WCAG 2.2's 24 by 24), `User preferences` (reduced motion, forced colours, more contrast, colour scheme, reduced transparency and 200% text: what each changes, or that it is not supported), `Data visualization` (the chart colours, their contrast in every palette and mode, and a colour vision simulation) and `Writing for the interface` (error, button, status and field text, with the real strings from the sources). The Palette picker in the Storybook toolbar (Default, Ink, Brick) changes the colours only, next to the Theme picker. It is part of the demo, not the package. The page templates are in Storybook only, not in the package: `Templates/Dashboard` (cards, charts, a sortable project table, settings) and `Templates/Settings form` (a form with every field kind, validated on submit: an error summary with links to each field, then a saved status).

> **Status: work in progress, source only.** Not published to npm. `Button`, `TextField`, `Tabs`, `Dialog`, `Checkbox`, `RadioGroup`, `Accordion`, `MenuButton`, `Badge`, `Table`, `Alert`, `VisuallyHidden`, `Select`, `Textarea`, `Switch` and `Combobox` exist. The npm name is `storybookui` (lower case, as npm requires); it is `private` until a release.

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

An error is read out when it appears (`role="alert"`). In a form with an error summary that is announced on submit and takes focus, pass `announceError={false}` to the fields the summary lists, so only the summary speaks; the error is still the field's description. Select, Textarea, Checkbox and RadioGroup take the same prop.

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

### Select

A native `<select>` in TextField's frame: the same `label`, `hint`, `error`, `required` and `requiredLabel`, and the same reserved error line. The options are `<option>` children. The browser opens its own list, so the keyboard, type-ahead and a phone's picker work as usual; only the closed box and its arrow are styled.

```tsx
import { useState } from 'react'
import { Select } from 'storybookui'

export function SummaryDay() {
  const [day, setDay] = useState('monday')

  return (
    <Select label="Summary day" hint="We send the weekly summary on this day." value={day} onChange={(event) => setDay(event.target.value)}>
      <option value="monday">Monday</option>
      <option value="wednesday">Wednesday</option>
      <option value="friday">Friday</option>
    </Select>
  )
}
```

For a required choice, start with an empty option such as `<option value="">Choose a region</option>` and pass `error` when it is still empty on submit.

### Combobox

A text field that filters a list as you type (the WAI-ARIA editable combobox with list autocomplete). Use it for a long list people know by name, such as time zones or countries; for a short list, use `Select`. The same `label`, `hint`, `error`, `required`, `requiredLabel` and `announceError` as the other fields. `options` is an array of `{ value, label, disabled? }`; `value` with `onChange` controls it, `defaultValue` does not, and `name` submits the chosen value (not the typed text) with a form.

```tsx
import { useState } from 'react'
import { Combobox } from 'storybookui'

const zones = [
  { value: 'Europe/Amsterdam', label: 'Amsterdam' },
  { value: 'Asia/Jakarta', label: 'Jakarta' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
]

export function TimeZone() {
  const [zone, setZone] = useState('')

  return <Combobox label="Time zone" hint="Type a city to filter the list." options={zones} name="zone" value={zone} onChange={setZone} />
}
```

The arrow keys move a highlight while focus stays in the field; Enter or a click chooses. Escape closes the list, and a second Escape clears the field. Tab leaves without choosing the highlighted option. After typing, a polite status says how many options match ("3 results", "No results"), once typing pauses for half a second; translate it with `resultsLabel`, and the arrow button's name with `toggleLabel`.

### Textarea

TextField's frame around a native `<textarea>` (`rows` defaults to 4; it can be made taller, not wider). With `maxLength` and `showCount`, a count of the characters left sits under it and is read with its description. A screen reader hears the count on its own only when the text comes near the limit (the last 10%, at least 10 characters) and when it reaches it. `countLabel` translates the count.

```tsx
import { Textarea } from 'storybookui'

export function StatusMessage() {
  return (
    <Textarea
      label="Status page message"
      hint="Shown to visitors while a project is paused."
      maxLength={160}
      showCount
      countLabel={(left) => (left === 1 ? '1 character left' : `${left} characters left`)}
    />
  )
}
```

### Switch

An on/off setting: a native checkbox with `role="switch"`, named by its visible `label`. Space turns it on and off, and a screen reader says "on" or "off" from its state, so do not put On or Off in the label. On screen the knob moves to the end and shows a check: the right in left-to-right text, the left in right-to-left text (`dir="rtl"` on the page or a box around it). Use it for a setting that is on or off; use Checkbox for a choice in a form that is sent later, or for agreeing to something.

```tsx
import { useState } from 'react'
import { Switch } from 'storybookui'

export function WeeklySummary() {
  const [on, setOn] = useState(true)

  return <Switch label="Email me a weekly summary" hint="Sent on Monday morning." checked={on} onChange={(event) => setOn(event.target.checked)} />
}
```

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

### Table

A native `<table>` with a `caption` (required; `captionHidden` keeps it for screen readers only), `scope` on every header, and sort buttons in the headers of the columns that have a `sortValue`. The sorted header has `aria-sort`. A table that is too wide scrolls inside its own box, which becomes a named tab stop only while it scrolls. Pass `narrow="stack"` to stack the rows below 24em instead, for cells that hold a menu (a scroll box would clip it).

```tsx
import { Table } from 'storybookui'
import type { TableColumn } from 'storybookui'

type Member = { id: string; name: string; projects: number }

const columns: TableColumn<Member>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, rowHeader: true, sortValue: (row) => row.name },
  { id: 'projects', header: 'Projects', cell: (row) => row.projects, sortValue: (row) => row.projects, align: 'end' },
]

export function TeamTable({ members }: { members: Member[] }) {
  return <Table caption="Team members" columns={columns} rows={members} rowKey={(row) => row.id} empty="No team members yet." />
}
```

Sorting is the table's own unless you pass `sort` and `onSortChange`; `defaultSort` sets the first order. A click sorts ascending, the next one descending. Numbers in text sort as numbers ("Item 9" before "Item 10"). The `ref` and other `div` attributes go to the outer box.

### Alert

A message in a live region: `role="status"` (default, polite) or `role="alert"` (interrupts; only for something the person must act on now). Variants `info`, `success`, `warning` and `error` each have their own icon and a visually hidden word read first (`variantLabel`, default `Info`, `Success`, `Warning`, `Error`). Render the Alert before there is anything to say, and put the message into it later: a live region added together with its text is often not announced.

```tsx
import { useState } from 'react'
import { Alert, Button } from 'storybookui'

export function SaveDraft() {
  const [saves, setSaves] = useState(0)

  return (
    <>
      <Button onClick={() => setSaves((count) => count + 1)}>Save draft</Button>
      <Alert variant="success">{saves > 0 && <span key={saves}>Draft saved.</span>}</Alert>
    </>
  )
}
```

The `key` mounts a new node on each save, so the same words are read again. An empty Alert draws nothing. `title` adds a bold first line. `ref`, `id` and other `div` attributes go to the live region, so `aria-describedby` can point at it.

### VisuallyHidden

Text for screen readers only: a name for an icon-only button, a count, a word before a symbol. It renders a `<span>`; for another element (a heading, a caption) use the class `visually-hidden`, which `index.css` includes. Never put a focusable control inside.

```tsx
import { Button, VisuallyHidden } from 'storybookui'

export function DeleteRowButton({ name }: { name: string }) {
  return (
    <Button variant="secondary">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 7h16M6 7l1 13h10l1-13" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <VisuallyHidden>Delete {name}</VisuallyHidden>
    </Button>
  )
}
```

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
| `Table` | Native `<table>` with a required `caption`, `scope` on headers, sort buttons with `aria-sort`, and a narrow layout: a named, focusable scroll box (default) or stacked rows (`narrow="stack"`). |
| `Alert` | A live region (`role="status"` or `role="alert"`) in the page before its message, with `info`, `success`, `warning` and `error` variants that each have an icon and a read-out word. |
| `VisuallyHidden` | Text for screen readers only, as a `<span>` or the `visually-hidden` class. |
| `Select` | A native `<select>` with TextField's label, hint, error and reserved error line; the browser's own list. |
| `Textarea` | A native `<textarea>` with TextField's frame, `rows`, vertical resize only, and an optional count (`maxLength` + `showCount`) that speaks only near the limit. |
| `Switch` | A native checkbox with `role="switch"`: Space toggles, the knob's side and a check show the state. |
| `Combobox` | A text field with `role="combobox"` that filters a listbox as you type. The highlight is `aria-activedescendant`, so focus stays in the field. Enter or a click chooses; Tab does not. A debounced polite count of the results. Disabled options, `name` for forms, controlled or not. |

## Known limits

- TextField's error slot keeps one line. A two-line error moves the content below it by 36.9 px at 320 px.
- Checkbox and RadioGroup reserve no room for an error, so showing one moves what follows.
- Right-to-left is tested for Tabs and Switch only (`dir="rtl"` on `<html>` or a box around them). Tabs reads the direction when it measures: a `dir` changed later, with nothing resized, moves the underline only on the next measure. Switch follows the nearest `dir` attribute; a third level of nesting (right-to-left inside left-to-right inside right-to-left) is not followed. Other components are not checked in right-to-left text.
- Tests run in Chromium only. Dialog's sticky close button and initial focus are not checked in Firefox or WebKit.
- Escape with focus on the MenuButton trigger does not close an open menu.
- Dialog's Tab cycle follows DOM order for a positive `tabindex`, not the browser's order. Hidden controls are skipped with `checkVisibility()`; a browser without it (before Chrome 121, Firefox 125, Safari 17.4) does not skip a hidden control placed first.
- MenuButton picks the side of its menu when it opens; resizing the window while it is open does not move it.
- Table does not announce a new sort order: the header's `aria-sort` changes, and a screen reader reads it when it reaches the header. The scroll box of a wide table is measured with `ResizeObserver`; without it the box scrolls but is not a tab stop.
- Combobox matches by "contains", in any case, but not across accents ("Sao" does not find "São Paulo"). It has no option groups, no free text (only an option can be chosen) and no async loading. Its list always opens below the field, never upwards near the bottom of the screen. Screen reader support for `aria-activedescendant` varies: it is not yet heard with Orca or NVDA.
- Select styles only the closed box. The open list is drawn by the browser and looks different in each one.
- Alert has no close button and no timeout: the app removes the message (an empty Alert) when it no longer applies.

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
npm run tokens:usage # writes src/tokens/token-usage.json ("Used by" on the Foundations pages); npm test fails when it is stale
npm run writing:audit # writes src/tokens/writing-audit.json (the strings on Writing for the interface); npm test fails when it is stale or finds a generic label
npm run check:intro # Introduction counts are current, and the Dashboard screenshots show what the built Dashboard shows (after test, build-storybook and check:browser)
npm run shots:intro # builds Storybook and takes the Introduction's Dashboard screenshots again
npm run verify      # all the CI gates, stops at the first failure
```

## Release

Not published yet: `package.json` is `private: true`. Changes are recorded with [Changesets](https://github.com/changesets/changesets) (`npm run changeset`). The release workflow is manual for now; see [ARCHITECTURE](docs/ARCHITECTURE.md#ci-and-release).

## License

MIT
