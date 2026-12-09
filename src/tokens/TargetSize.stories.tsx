import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { Accordion } from '../components/Accordion/Accordion'
import { Badge } from '../components/Badge/Badge'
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
import { TextField } from '../components/TextField/TextField'
import { SettingsForm } from '../templates/SettingsForm/SettingsForm'
import { AA, AAA, bigEnough, minimum, TARGET_EXCEPTIONS } from './targetSize'
import type { Box } from './targetSize'
import { CopyToken, TokenPage, TokenSection } from './TokenDocs'

// Each row is measured in this page with getBoundingClientRect, on the real components below. Nothing is typed in.
// `selector` finds the hit area inside the example: for a Checkbox, a Radio and a Switch that is the whole label, since
// a click anywhere on it changes the control; `inner` is the control alone, shown for comparison.
const CITIES = [
  { value: 'ams', label: 'Amsterdam' },
  { value: 'jkt', label: 'Jakarta' },
  { value: 'lis', label: 'Lisbon' },
]

type Spec = { id: string; name: string; selector: string; inner?: string; when?: string }

const SPECS: Spec[] = [
  { id: 'button-md', name: 'Button, md (default)', selector: 'button' },
  { id: 'button-lg', name: 'Button, lg', selector: 'button' },
  { id: 'checkbox', name: 'Checkbox (box and label)', selector: 'label.checkbox', inner: 'input' },
  { id: 'radio', name: 'Radio (circle and label)', selector: 'label.radio-group__option', inner: 'input' },
  { id: 'switch', name: 'Switch (track and label)', selector: 'label.switch__row', inner: 'input' },
  { id: 'tab', name: 'Tab', selector: '[role="tab"]' },
  { id: 'dialog-close', name: 'Dialog close button', selector: '.dialog__close', when: 'Open the dialog to measure it.' },
  { id: 'menu-trigger', name: 'MenuButton trigger', selector: '.menu-button__trigger' },
  { id: 'menu-item', name: 'MenuButton items', selector: '[role="menuitem"]', when: 'Open the menu to measure them.' },
  { id: 'accordion', name: 'Accordion trigger', selector: '.accordion__summary' },
  { id: 'table-sort', name: 'Table sort button', selector: '.table__sort' },
  { id: 'textfield', name: 'TextField input', selector: 'input' },
  { id: 'select', name: 'Select', selector: 'select' },
  { id: 'combobox', name: 'Combobox input', selector: 'input.combobox__input' },
  { id: 'combobox-toggle', name: 'Combobox arrow button', selector: '.combobox__toggle' },
  { id: 'combobox-option', name: 'Combobox options', selector: '[role="option"]', when: 'Open the list to measure them.' },
  { id: 'copy', name: 'Token copy button (Foundations pages)', selector: '.tokdoc__copy-button' },
  { id: 'summary-links', name: 'Error summary links (Settings form)', selector: '.sf__problems a', when: 'Press "Save settings" in the form below with it empty to measure them.' },
]

type Result = { width: number; height: number; count: number; verdict: 'size' | 'spacing' | 'fails'; inner?: string; seen: 'now' | 'before' }

const round = (value: number) => Math.round(value * 10) / 10
const toBox = (rect: DOMRect): Box => ({ left: rect.left, top: rect.top, width: rect.width, height: rect.height })

// Measures every spec now: the smallest box of each kind and its 2.5.8 verdict. Each target gets data-hit, which the
// overlay outlines.
function measureAll(container: HTMLElement) {
  const found = SPECS.map((spec) => ({
    spec,
    elements: [...container.querySelectorAll<HTMLElement>(`[data-example="${spec.id}"] ${spec.selector}`)].filter((element) => {
      const rect = element.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    }),
  }))
  const all = found.flatMap(({ elements }) => elements.map((element) => ({ element, box: toBox(element.getBoundingClientRect()) })))
  const measured: Record<string, Result> = {}
  for (const { spec, elements } of found) {
    if (elements.length === 0) continue
    const judged = elements.map((element) => {
      const box = toBox(element.getBoundingClientRect())
      const verdict = minimum(box, all.filter((other) => other.element !== element).map((other) => other.box))
      element.dataset.hit = verdict
      return { box, verdict }
    })
    // The row shows the smallest target of its kind, and takes the worst verdict.
    const smallest = judged.reduce((low, item) => (item.box.width * item.box.height < low.box.width * low.box.height ? item : low))
    const verdict = judged.some((item) => item.verdict === 'fails') ? 'fails' : judged.some((item) => item.verdict === 'spacing') ? 'spacing' : 'size'
    const inner = spec.inner ? elements[0].querySelector(spec.inner)?.getBoundingClientRect() : undefined
    measured[spec.id] = {
      width: round(smallest.box.width),
      height: round(smallest.box.height),
      count: elements.length,
      verdict,
      inner: inner ? `${round(inner.width)} × ${round(inner.height)}` : undefined,
      seen: 'now',
    }
  }
  return measured
}

// Measured again on every change in the examples. A target that is gone (a closed menu) keeps its last size.
function useMeasure(root: RefObject<HTMLElement | null>) {
  const [results, setResults] = useState<Record<string, Result>>({})
  useEffect(() => {
    const container = root.current
    if (!container) return
    let frame = 0
    const measure = () => {
      const measured = measureAll(container)
      setResults((previous) => {
        const kept = Object.fromEntries(Object.entries(previous).map(([id, result]): [string, Result] => [id, { ...result, seen: 'before' }]))
        return { ...kept, ...measured }
      })
    }
    const later = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    later()
    // Opening a menu, a dialog or the summary adds nodes; data-hit is not watched, so writing it does not loop.
    const mutations = new MutationObserver(later)
    mutations.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'aria-expanded'] })
    const sizes = new ResizeObserver(later)
    sizes.observe(container)
    window.addEventListener('resize', later)
    return () => {
      cancelAnimationFrame(frame)
      mutations.disconnect()
      sizes.disconnect()
      window.removeEventListener('resize', later)
    }
  }, [root])
  return results
}

function Example({ id, children }: { id: string; children: ReactNode }) {
  const spec = SPECS.find((item) => item.id === id)!
  return (
    <li className="tokdoc__card tokdoc__target" data-example={id}>
      <p className="tokdoc__use">{spec.name}</p>
      {children}
    </li>
  )
}

function DialogExample() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open the dialog
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Measure the close button"
        description="Its hit area is outlined in the top corner."
        actions={<Button onClick={() => setOpen(false)}>Done measuring</Button>}
      />
    </>
  )
}

// Short, so the badge stays on one line in its column; the column header says what passing means.
const VERDICT_WORDS = { size: 'Passes', spacing: 'Passes by spacing only', fails: 'Fails' } as const
const BADGE = { size: 'success', spacing: 'info', fails: 'danger' } as const

function TargetDocs() {
  const lab = useRef<HTMLDivElement>(null)
  const results = useMeasure(lab)
  const [overlay, setOverlay] = useState(true)
  const rows = SPECS.map((spec) => ({ spec, result: results[spec.id] }))
  return (
    <TokenPage
      title="Target size"
      intro={
        <>
          How big each control is to hit, measured in this page with <code>getBoundingClientRect</code> on the real components.
          WCAG 2.2 asks for {AA} by {AA} CSS px (2.5.8, AA); {AAA} by {AAA} (2.5.5, AAA) is shown for information.
        </>
      }
    >
      <TokenSection title="Measured">
        <p>
          WCAG passes a row when its smallest target is {AA} by {AA} or more, or when a {AA} px circle on its centre touches no
          other target. This library asks for the size itself: spacing alone is too easy to lose when the text size or the
          layout changes, so a target that passes only by spacing needs a listed exception, like one that fails. The overlay
          outlines each hit area as measured: dashed is {AA} by {AA} or more, dotted is smaller.
        </p>
        <Table
          caption="Hit areas of the components"
          columns={[
            { id: 'name', header: 'Component', rowHeader: true, cell: ({ spec, result }) => <>{spec.name}{result && result.count > 1 && ` (${result.count}, smallest shown)`}</> },
            {
              id: 'size',
              header: 'Width × height (px)',
              cell: ({ spec, result }) =>
                result ? (
                  <span data-size={spec.id} data-verdict-kind={result.verdict}>
                    {result.width} × {result.height}
                    {result.inner && ` (the control alone: ${result.inner})`}
                    {result.seen === 'before' && ', measured while open'}
                  </span>
                ) : (
                  spec.when ?? 'Not measured yet.'
                ),
            },
            {
              id: 'aa',
              header: `2.5.8 AA: passes at ${AA} × ${AA} or more`,
              cell: ({ spec, result }) =>
                !result ? (
                  '—'
                ) : result.verdict !== 'size' && TARGET_EXCEPTIONS[spec.name] ? (
                  <>Exception: {TARGET_EXCEPTIONS[spec.name]}</>
                ) : (
                  <Badge variant={BADGE[result.verdict]} variantLabel="" data-verdict={spec.id}>
                    {VERDICT_WORDS[result.verdict]}
                  </Badge>
                ),
            },
            {
              id: 'aaa',
              header: `2.5.5 AAA (${AAA} × ${AAA}), information`,
              cell: ({ result }) => (!result ? '—' : bigEnough(result, AAA) ? 'Meets it' : `Below ${AAA} (${Math.min(result.width, result.height)} px)`),
            },
          ]}
          rows={rows}
          rowKey={(row) => row.spec.id}
          narrow="scroll"
        />
      </TokenSection>

      <TokenSection title="The examples, with their hit areas">
        <Switch label="Outline the measured hit areas" checked={overlay} onChange={(event) => setOverlay(event.target.checked)} />
        <div ref={lab} className="tokdoc__targets" data-overlay={overlay || undefined}>
          <ul className="tokdoc__grid">
            <Example id="button-md">
              <Button>Save settings</Button>
            </Example>
            <Example id="button-lg">
              <Button size="lg">Save settings</Button>
            </Example>
            <Example id="checkbox">
              <Checkbox label="I agree to the terms of service" />
            </Example>
            <Example id="radio">
              <RadioGroup
                label="Theme"
                defaultValue="light"
                items={[
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
            </Example>
            <Example id="switch">
              <Switch label="Product updates" />
            </Example>
            <Example id="tab">
              <Tabs
                label="Sections"
                items={[
                  { id: 'profile', label: 'Profile', content: <p>Your name and photo.</p> },
                  { id: 'billing', label: 'Billing', content: <p>Your plan and invoices.</p> },
                ]}
              />
            </Example>
            <Example id="dialog-close">
              <DialogExample />
            </Example>
            <Example id="menu-trigger">
              <MenuButton items={[{ id: 'export', label: 'Export my data' }]} onSelect={() => {}}>
                Account actions
              </MenuButton>
            </Example>
            <Example id="menu-item">
              <MenuButton
                items={[
                  { id: 'rename', label: 'Rename' },
                  { id: 'archive', label: 'Archive' },
                ]}
                onSelect={() => {}}
              >
                Project actions
              </MenuButton>
            </Example>
            <Example id="accordion">
              <Accordion items={[{ id: 'billing', title: 'How billing works', content: <p>You pay at the start of each month.</p> }]} />
            </Example>
            <Example id="table-sort">
              <Table
                caption="Projects"
                columns={[
                  { id: 'name', header: 'Project', rowHeader: true, cell: (row: { name: string; owner: string }) => row.name, sortValue: (row) => row.name },
                  { id: 'owner', header: 'Owner', cell: (row) => row.owner },
                ]}
                rows={[
                  { name: 'Atlas', owner: 'Dewi' },
                  { name: 'Borealis', owner: 'Arif' },
                ]}
                rowKey={(row) => row.name}
                narrow="stack"
              />
            </Example>
            <Example id="textfield">
              <TextField label="Name" />
            </Example>
            <Example id="select">
              <Select label="Language" defaultValue="en">
                <option value="en">English</option>
                <option value="nl">Nederlands</option>
              </Select>
            </Example>
            <Example id="combobox">
              <Combobox label="City" options={CITIES} />
            </Example>
            <Example id="combobox-toggle">
              <Combobox label="Office" options={CITIES} />
            </Example>
            <Example id="combobox-option">
              <Combobox label="Home city" options={CITIES} />
            </Example>
            <Example id="copy">
              <CopyToken name="cl-space-4" />
            </Example>
          </ul>
          <div className="tokdoc__target-template" data-example="summary-links">
            <p className="tokdoc__use">
              The Settings form template, as it is. Press <strong>Save settings</strong> with the form empty: its error summary
              lists a link for each field to fix, and those links are measured.
            </p>
            <SettingsForm />
          </div>
        </div>
      </TokenSection>

      <TokenSection title="How to keep it">
        <ol className="tokdoc__list">
          <li>Give every control a box of at least {AA} by {AA} CSS px; the components use {AAA} px rows and buttons.</li>
          <li>Make the label part of the target: a click on a Checkbox, Radio or Switch label changes the control.</li>
          <li>
            A link in a list (an error summary, a menu) is a target of its own, not a link in a sentence: give it height with
            padding, not only line height.
          </li>
          <li>
            A target that must stay smaller needs an entry with its reason in <code>TARGET_EXCEPTIONS</code>{' '}
            (<code>src/tokens/targetSize.ts</code>). This page&apos;s test fails on any other target below {AA} by {AA}.
          </li>
        </ol>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Target size',
  component: TargetDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof TargetDocs>

export default meta
type Story = StoryObj<typeof meta>

// Opens the menu, the dialog and the Settings form's error summary, so every row is measured, then fails on any row
// below 24 by 24 without a listed exception, even one that WCAG passes by spacing. The summary links were 20 px tall
// and passed by spacing alone (their centres exactly 24 px apart); they failed here until SettingsForm.css gave them height.
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const example = (id: string) => within(canvasElement.querySelector(`[data-example="${id}"]`) as HTMLElement)

    await userEvent.click(example('menu-item').getByRole('button', { name: 'Project actions' }))
    await waitFor(() => expect(canvasElement.querySelector('[data-size="menu-item"]')).not.toBeNull())
    await userEvent.keyboard('{Escape}')

    await userEvent.click(example('combobox-option').getByRole('button', { name: 'Show options' }))
    await waitFor(() => expect(canvasElement.querySelector('[data-size="combobox-option"]')).not.toBeNull())
    await userEvent.keyboard('{Escape}')

    await userEvent.click(example('dialog-close').getByRole('button', { name: 'Open the dialog' }))
    await waitFor(() => expect(canvasElement.querySelector('[data-size="dialog-close"]')).not.toBeNull())
    await userEvent.click(example('dialog-close').getByRole('button', { name: 'Close' }))

    await userEvent.click(example('summary-links').getByRole('button', { name: 'Save settings' }))
    await waitFor(() => expect(canvasElement.querySelector('[data-size="summary-links"]')).not.toBeNull())

    // Every row measured, and every target passes 2.5.8 or has a listed reason.
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-size]')).toHaveLength(SPECS.length))
    const failing = SPECS.filter((spec) => {
      const kind = canvasElement.querySelector<HTMLElement>(`[data-size="${spec.id}"]`)?.dataset.verdictKind
      return kind !== 'size' && !TARGET_EXCEPTIONS[spec.name]
    }).map((spec) => `${spec.name}: ${canvasElement.querySelector(`[data-size="${spec.id}"]`)?.textContent}`)
    await expect(failing.join('; ')).toBe('')

    // The overlay: each measured target carries its verdict and, with the switch on, a dashed outline.
    const outlined = [...canvasElement.querySelectorAll<HTMLElement>('[data-hit]')].filter((element) => element !== document.activeElement)
    await expect(outlined.length).toBeGreaterThan(SPECS.length)
    await expect(getComputedStyle(outlined[0]).outlineStyle).toBe('dashed')
    await userEvent.click(canvas.getByRole('switch', { name: 'Outline the measured hit areas' }))
    await expect(getComputedStyle(outlined[0]).outlineStyle).toBe('none')
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
