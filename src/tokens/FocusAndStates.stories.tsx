import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { Accordion } from '../components/Accordion/Accordion'
import { Button } from '../components/Button/Button'
import { Checkbox } from '../components/Checkbox/Checkbox'
import { Combobox } from '../components/Combobox/Combobox'
import { Dialog } from '../components/Dialog/Dialog'
import { MenuButton } from '../components/MenuButton/MenuButton'
import { RadioGroup } from '../components/RadioGroup/RadioGroup'
import { Select } from '../components/Select/Select'
import { Switch } from '../components/Switch/Switch'
import { Table } from '../components/Table/Table'
import { Tabs } from '../components/Tabs/Tabs'
import { Textarea } from '../components/Textarea/Textarea'
import { TextField } from '../components/TextField/TextField'
import { TokenPage, TokenSection } from './TokenDocs'

// Hover, pressed and focus need a pointer or a key, so a page cannot show them all at once. This page copies the
// components' own :hover, :active and :focus-visible rules (and :focus, :focus-within) from the loaded style sheets,
// with each pseudo-class swapped for a data attribute, and sets that attribute on one element of each sample and, as a
// real pointer does, on its ancestors. Each sample is the real component with its real styles, not a picture.

const PSEUDO = /:(hover|active|focus-visible|focus-within|focus)(?![\w-])/
const PSEUDO_ALL = new RegExp(PSEUDO.source, 'g')
const FORCED: Record<string, string> = {
  hover: '[data-force-hover]',
  active: '[data-force-active]',
  'focus-visible': '[data-force-focus]',
  focus: '[data-force-focus]',
  'focus-within': '[data-force-focus-within]',
}
// Only the components' rules: Storybook's own interface styles are left alone.
const COMPONENT = /\.(btn|tf__|select__|checkbox|radio-group|switch|tabs__|accordion__|menu-button__|table|dialog__)/

const copyRules = (rules: CSSRuleList): string => {
  let out = ''
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule) {
      if (!PSEUDO.test(rule.selectorText) || !COMPONENT.test(rule.selectorText)) continue
      out += `${rule.selectorText.replace(PSEUDO_ALL, (_match, name: string) => FORCED[name])}{${rule.style.cssText}}\n`
    } else if (rule instanceof CSSMediaRule) {
      const inner = copyRules(rule.cssRules)
      if (inner) out += `@media ${rule.conditionText}{\n${inner}}\n`
    } else if (rule instanceof CSSSupportsRule) {
      const inner = copyRules(rule.cssRules)
      if (inner) out += `@supports ${rule.conditionText}{\n${inner}}\n`
    }
  }
  return out
}

const forcedSheet = () =>
  [...document.styleSheets]
    .map((sheet) => {
      try {
        return copyRules(sheet.cssRules)
      } catch {
        return '' // a sheet from another origin cannot be read
      }
    })
    .join('')

// The copied rules live in one <style> while the page is open. Built again once every style sheet has loaded.
function useForcedStates() {
  useEffect(() => {
    const style = document.createElement('style')
    style.dataset.forcedStates = ''
    const build = () => {
      style.textContent = forcedSheet()
    }
    build()
    document.head.append(style)
    window.addEventListener('load', build)
    return () => {
      window.removeEventListener('load', build)
      style.remove()
    }
  }, [])
}

type State = 'default' | 'hover' | 'pressed' | 'focus' | 'disabled' | 'invalid'

const STATE_NAMES: Record<State, string> = {
  default: 'Default (try it)',
  hover: 'Hover',
  pressed: 'Pressed',
  focus: 'Focus',
  disabled: 'Disabled',
  invalid: 'Error / invalid',
}

// A sample with a forced state: the target and its ancestors (up to the sample) get the attributes a pointer or a key
// would give them. Focus is the target alone; its ancestors get focus-within. Pressed is also hovered. Inert: a sample
// is a picture made of real parts, so it is not a tab stop and not read; the live sample in the first cell is.
function Sample({ state, target, children }: { state: State; target: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const root = ref.current
    const element = root?.querySelector(target)
    if (!root || !element) return
    const mark = (self: string[], above: string[]) => {
      for (const name of self) element.setAttribute(name, '')
      for (let node = element.parentElement; node && node !== root; node = node.parentElement) for (const name of above) node.setAttribute(name, '')
    }
    if (state === 'hover') mark(['data-force-hover'], ['data-force-hover'])
    if (state === 'pressed') mark(['data-force-hover', 'data-force-active'], ['data-force-hover', 'data-force-active'])
    if (state === 'focus') mark(['data-force-focus'], ['data-force-focus-within'])
  })
  return (
    <div ref={ref} className="tokdoc__sample-box" data-sample-state={state} inert={state !== 'default'}>
      {children}
    </div>
  )
}

type Variant = { disabled?: boolean; invalid?: boolean }
type Row = {
  name: string
  /** The element that takes the pointer or focus, as a selector inside the sample. */
  target: string
  /** For hover and pressed, when it differs (a tab that is not selected). */
  hoverTarget?: string
  render: (variant: Variant) => ReactNode
  /** Why a state is not shown, when the component does not have it. */
  missing?: Partial<Record<State, string>>
}

const people = [
  { id: 'mira', name: 'Mira', role: 'Designer' },
  { id: 'arif', name: 'Arif', role: 'Engineer' },
]

const ROWS: Row[] = [
  {
    name: 'Button',
    target: '.btn',
    render: ({ disabled }) => <Button disabled={disabled}>Save</Button>,
    missing: { invalid: 'A button has no invalid state.' },
  },
  {
    name: 'TextField',
    target: 'input',
    render: ({ disabled, invalid }) => (
      <TextField label="Email" defaultValue={invalid ? 'mira@' : ''} disabled={disabled} error={invalid ? 'Enter an email like name@example.com.' : undefined} />
    ),
    missing: { pressed: 'No pressed style: a field shows focus when clicked.' },
  },
  {
    name: 'Select',
    target: 'select',
    render: ({ disabled, invalid }) => (
      <Select label="Region" disabled={disabled} error={invalid ? 'Choose a region.' : undefined}>
        <option value="">Choose one</option>
        <option value="asia">Asia</option>
      </Select>
    ),
    missing: { pressed: 'No pressed style: the browser opens its list.' },
  },
  {
    name: 'Combobox',
    target: 'input',
    render: ({ disabled, invalid }) => (
      <Combobox
        label="Time zone"
        options={[
          { value: 'Asia/Jakarta', label: 'Jakarta' },
          { value: 'Asia/Tokyo', label: 'Tokyo' },
        ]}
        disabled={disabled}
        error={invalid ? 'Choose a time zone from the list.' : undefined}
      />
    ),
    missing: { pressed: 'No pressed style: a field shows focus when clicked, and the arrow button opens the list.' },
  },
  {
    name: 'Textarea',
    target: 'textarea',
    render: ({ disabled, invalid }) => (
      <Textarea label="Message" rows={2} disabled={disabled} error={invalid ? 'Write a message.' : undefined} />
    ),
    missing: { pressed: 'No pressed style: a field shows focus when clicked.' },
  },
  {
    name: 'Checkbox',
    target: 'input',
    render: ({ disabled, invalid }) => (
      <Checkbox label="Email me updates" disabled={disabled} error={invalid ? 'Tick this box to continue.' : undefined} />
    ),
    missing: { pressed: 'No pressed style: the box checks on release.' },
  },
  {
    name: 'RadioGroup',
    target: 'input',
    render: ({ disabled, invalid }) => (
      <RadioGroup
        label="Contact"
        items={[
          { value: 'email', label: 'Email' },
          { value: 'sms', label: 'SMS' },
        ]}
        disabled={disabled}
        error={invalid ? 'Choose one.' : undefined}
      />
    ),
    missing: { pressed: 'No pressed style: the choice is made on release.' },
  },
  {
    name: 'Switch',
    target: 'input',
    render: ({ disabled }) => <Switch label="Weekly summary" disabled={disabled} defaultChecked />,
    missing: { pressed: 'No pressed style: it switches on release.', invalid: 'A switch has no invalid state.' },
  },
  {
    name: 'Tabs',
    target: '[role="tab"][aria-selected="true"]',
    hoverTarget: '[role="tab"][aria-selected="false"]',
    render: () => (
      <Tabs
        label="Sample tabs"
        items={[
          { id: 'one', label: 'Plan', content: 'Plan details.' },
          { id: 'two', label: 'Billing', content: 'Billing details.' },
        ]}
      />
    ),
    missing: {
      pressed: 'No pressed style: a tab is chosen on press.',
      disabled: 'Tabs have no disabled state.',
      invalid: 'Tabs have no invalid state.',
    },
  },
  {
    name: 'Accordion',
    target: '.accordion__summary',
    render: () => <Accordion items={[{ id: 'one', title: 'Shipping', content: 'Ships in two days.' }]} />,
    missing: {
      pressed: 'No pressed style: it opens on press.',
      disabled: 'An accordion has no disabled state.',
      invalid: 'An accordion has no invalid state.',
    },
  },
  {
    name: 'MenuButton',
    target: '.menu-button__trigger',
    // With no items the trigger looks disabled but keeps focus (aria-disabled).
    render: ({ disabled }) => (
      <MenuButton variant="secondary" items={disabled ? [] : [{ id: 'export', label: 'Export' }]} onSelect={() => {}}>
        Actions
      </MenuButton>
    ),
    missing: { invalid: 'A menu button has no invalid state.' },
  },
  {
    name: 'Table',
    target: '.table__sort',
    render: () => (
      <Table
        caption="Team"
        columns={[
          { id: 'name', header: 'Name', rowHeader: true, cell: (row) => row.name, sortValue: (row) => row.name },
          { id: 'role', header: 'Role', cell: (row) => row.role },
        ]}
        rows={people}
        rowKey={(row) => row.id}
      />
    ),
    missing: {
      pressed: 'No pressed style: the sort changes on press.',
      disabled: 'A table has no disabled state.',
      invalid: 'A table has no invalid state.',
    },
  },
]

const STATES: State[] = ['default', 'hover', 'pressed', 'focus', 'disabled', 'invalid']

function ComponentStates({ row }: { row: Row }) {
  const id = useId()
  return (
    <section className="tokdoc__states" aria-labelledby={id}>
      <h3 id={id}>{row.name}</h3>
      <ul className="tokdoc__state-grid">
        {STATES.map((state) => (
          <li key={state} className="tokdoc__state" data-state-cell={state}>
            <p className="tokdoc__state-name">{STATE_NAMES[state]}</p>
            {row.missing?.[state] ? (
              <p className="tokdoc__use">{row.missing[state]}</p>
            ) : (
              <Sample state={state} target={(state === 'hover' || state === 'pressed') && row.hoverTarget ? row.hoverTarget : row.target}>
                {row.render({ disabled: state === 'disabled', invalid: state === 'invalid' })}
              </Sample>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

// Dialog opens over the page (showModal), so its states are shown in a real dialog: its actions are Buttons (above),
// and its close button has the same ring and a hover fill.
function DialogStates() {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <section className="tokdoc__states" aria-labelledby={id}>
      <h3 id={id}>Dialog</h3>
      <p className="tokdoc__use">
        A dialog opens over the page, so it cannot sit in a cell. Its actions are Buttons (above). Open it and press Tab to see
        the close button's ring; point at it for its hover fill.
      </p>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open a dialog
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Leave this page?"
        description="Changes you made are kept as a draft."
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Stay
            </Button>
            <Button onClick={() => setOpen(false)}>Leave</Button>
          </>
        }
      />
    </section>
  )
}

function FocusAndStatesDocs() {
  useForcedStates()
  return (
    <TokenPage
      title="Focus & States"
      intro="Every interactive component in each of its states, in the theme chosen in the toolbar. The first cell of each row is live: point at it, press it, Tab to it. The other cells are the same components with the state set for you."
    >
      <TokenSection title="The rules">
        <ul className="tokdoc__list">
          <li>
            Focus is a <code>--cl-focus-width</code> outline in <code>--cl-color-accent</code>, <code>--cl-focus-offset</code>{' '}
            away (inside where a list clips it). It is an outline, so forced colours keep it, in Highlight.
          </li>
          <li>Hover adds a fill or darkens one; it never moves anything. Pressed shrinks a button to 98%.</li>
          <li>Disabled is muted and, on controls with an edge, dashed: it never relies on colour alone.</li>
          <li>An error marks the control invalid and puts the message, with an icon, under it.</li>
        </ul>
      </TokenSection>
      <TokenSection title="Components">
        {ROWS.map((row) => (
          <ComponentStates key={row.name} row={row} />
        ))}
        <DialogStates />
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Focus & States',
  component: FocusAndStatesDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof FocusAndStatesDocs>

export default meta
type Story = StoryObj<typeof meta>

const outlineOf = (element: Element | null | undefined) => {
  if (!element) return { width: 0, style: 'none' }
  const style = getComputedStyle(element)
  return { width: parseFloat(style.outlineWidth), style: style.outlineStyle }
}

// Each row has its six cells. The forced styles were copied, so a Focus cell's control has the real ring and a Hover
// cell's button its real fill. The live cell is a real tab stop.
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(document.querySelector('style[data-forced-states]')?.textContent?.length).toBeGreaterThan(100))
    const rows = canvasElement.querySelectorAll('.tokdoc__states')
    await expect(rows).toHaveLength(ROWS.length + 1)
    for (const row of ROWS) {
      const section = within(canvas.getByRole('region', { name: row.name }))
      const focusCell = section.getByText('Focus').closest('li')!
      const target = focusCell.querySelector(row.target)
      await expect(target).toHaveAttribute('data-force-focus')
      // The ring sits on the control, or on the part drawn for it (a custom box after the native input).
      const ring = [target, target?.nextElementSibling].map(outlineOf).find((outline) => outline.style !== 'none')
      await expect(ring?.width ?? 0).toBeGreaterThanOrEqual(2)
    }
    // Hover on a primary button is the darker accent, not the resting one.
    const button = within(canvas.getByRole('region', { name: 'Button' }))
    const resting = getComputedStyle(button.getByText('Default (try it)').closest('li')!.querySelector('.btn')!).backgroundColor
    const hovered = getComputedStyle(button.getByText('Hover').closest('li')!.querySelector('.btn')!).backgroundColor
    await expect(hovered).not.toBe(resting)
    // Only the live cells take focus: the samples are inert.
    await userEvent.tab()
    await expect(document.activeElement?.closest('[data-sample-state]')).toHaveAttribute('data-sample-state', 'default')
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
