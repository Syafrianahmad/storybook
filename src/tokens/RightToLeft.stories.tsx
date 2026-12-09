import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { Alert } from '../components/Alert/Alert'
import { Button } from '../components/Button/Button'
import { Checkbox } from '../components/Checkbox/Checkbox'
import { Combobox } from '../components/Combobox/Combobox'
import { MenuButton } from '../components/MenuButton/MenuButton'
import { RadioGroup } from '../components/RadioGroup/RadioGroup'
import { Select } from '../components/Select/Select'
import { Switch } from '../components/Switch/Switch'
import { Table } from '../components/Table/Table'
import type { TableColumn } from '../components/Table/Table'
import { Tabs } from '../components/Tabs/Tabs'
import { TextField } from '../components/TextField/TextField'
import { rulesOf } from './cssRules'
import { componentAndTemplateCss } from './cssSources'
import { ALLOWED_PHYSICAL, auditPhysical, logicalDeclarations } from './rtlAudit'
import { DoDont, TokenPage, TokenSection } from './TokenDocs'

// The audit is read from the component and template CSS at build time; foundations.test.ts runs the same audit in Node.
const rules = rulesOf(componentAndTemplateCss)
const audit = auditPhysical(rules)
const logical = logicalDeclarations(rules)
const sheetCount = Object.keys(componentAndTemplateCss).length

// The properties the audit looks for, each counted, zero included, so the page says "0" rather than leave one out.
const COUNTED: [label: string, test: (property: string, value: string) => boolean][] = [
  ['left', (property) => property === 'left'],
  ['right', (property) => property === 'right'],
  ['margin-left / margin-right', (property) => /^margin-(left|right)$/.test(property)],
  ['padding-left / padding-right', (property) => /^padding-(left|right)$/.test(property)],
  ['border-left / border-right (and their -width, -style, -color)', (property) => /^border-(left|right)/.test(property)],
  ['text-align: left / right', (property, value) => property === 'text-align' && /left|right/.test(value)],
  ['float or clear: left / right', (property, value) => /^(float|clear)$/.test(property) && /left|right/.test(value)],
]
const counts = COUNTED.map(([label, test]) => ({ label, count: audit.found.filter((item) => test(item.property, item.value)).length }))

type Session = { id: string; device: string; place: string }
const sessions: Session[] = [
  { id: 'laptop', device: 'Firefox on Linux', place: 'Jakarta' },
  { id: 'phone', device: 'Safari on iPhone', place: 'Bandung' },
]
const sessionColumns: TableColumn<Session>[] = [
  { id: 'device', header: 'Device', rowHeader: true, cell: (row) => row.device, sortValue: (row) => row.device },
  { id: 'place', header: 'Location', cell: (row) => row.place, sortValue: (row) => row.place },
]

// One set of components, rendered once per direction. Only `dir` on the wrapper differs.
const COMPONENTS: [name: string, render: () => ReactNode][] = [
  [
    'Tabs',
    () => (
      <Tabs
        label="Settings sections"
        items={[
          { id: 'profile', label: 'Profile', content: <p>Your name and photo.</p> },
          { id: 'billing', label: 'Billing', content: <p>Your plan and invoices.</p> },
          { id: 'team', label: 'Team', content: <p>People in this workspace.</p> },
        ]}
      />
    ),
  ],
  ['Switch', () => <Switch label="Email me a weekly summary" />],
  ['TextField with an error', () => <TextField label="Email" defaultValue="anna@" error="Enter an email address like name@example.com." />],
  ['Checkbox', () => <Checkbox label="I agree to the terms of service" />],
  [
    'RadioGroup',
    () => (
      <RadioGroup
        label="Theme"
        defaultValue="light"
        items={[
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
      />
    ),
  ],
  [
    'Select',
    () => (
      <Select label="Time zone" defaultValue="Asia/Jakarta">
        <option value="Asia/Jakarta">Jakarta (UTC+7)</option>
        <option value="Europe/Amsterdam">Amsterdam (UTC+1)</option>
      </Select>
    ),
  ],
  [
    'Combobox',
    () => (
      <Combobox
        label="Office city"
        defaultValue="jkt"
        options={[
          { value: 'jkt', label: 'Jakarta' },
          { value: 'ams', label: 'Amsterdam' },
        ]}
      />
    ),
  ],
  [
    'Alert',
    () => (
      <Alert variant="success" title="Settings saved.">
        Your changes are live.
      </Alert>
    ),
  ],
  [
    'MenuButton',
    () => (
      <MenuButton
        items={[
          { id: 'export', label: 'Export my data' },
          { id: 'delete', label: 'Delete account' },
        ]}
        onSelect={() => {}}
      >
        Account actions
      </MenuButton>
    ),
  ],
  ['Table', () => <Table caption="Signed-in devices" columns={sessionColumns} rows={sessions} rowKey={(row) => row.id} narrow="stack" />],
]

// An arrow that points the way the text goes: it flips. CSS: [dir='rtl'] .tokdoc__flip { transform: scaleX(-1) }.
function BackLink({ flip }: { flip: boolean }) {
  return (
    <span className="tokdoc__icon-sample">
      <svg className={flip ? 'tokdoc__flip' : undefined} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      Back to projects
    </span>
  )
}

function Tick({ flip }: { flip: boolean }) {
  return (
    <span className="tokdoc__icon-sample">
      <svg className={flip ? 'tokdoc__flip' : undefined} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
      Saved
    </span>
  )
}

function RtlDocs() {
  return (
    <TokenPage
      title="Right-to-left & language"
      intro="Every component works with dir=&quot;rtl&quot; on any box around it, and keeps long translated labels whole. The text below stays English so the two sides can be compared; only the direction changes."
    >
      <TokenSection title="Rules">
        <ol className="tokdoc__list">
          <li>
            Use logical properties (<code>margin-inline-start</code>, <code>padding-inline</code>, <code>inset-inline-end</code>,{' '}
            <code>text-align: start</code>), never <code>left</code> or <code>right</code>. They follow <code>dir</code>, so one
            style sheet serves both directions.
          </li>
          <li>Flip an icon only when it points the way the text runs (back, next, a reply arrow). A tick, a cross, a chevron that points down and a spinner stay as they are.</li>
          <li>
            Arrow keys follow what is on screen. In right-to-left text the next tab is to the left, so <kbd>ArrowLeft</kbd> moves
            to it and <kbd>ArrowRight</kbd> moves back. <kbd>Home</kbd> and <kbd>End</kbd> still go to the first and last.
          </li>
          <li>
            Set <code>dir</code> and <code>lang</code> on the page (or the box) that holds the text. <code>lang</code> lets the
            screen reader pick the right voice and the browser break long words in the right places.
          </li>
        </ol>
        <DoDont
          rule="Flip the arrow, not the tick. Both samples are in right-to-left text."
          good={{
            title: 'The back arrow flips; the tick does not',
            example: (
              <div dir="rtl" className="tokdoc__icon-row">
                <BackLink flip />
                <Tick flip={false} />
              </div>
            ),
            why: 'Back points to where the text came from: the right, in right-to-left text. A tick means done in either direction.',
          }}
          bad={{
            title: 'The back arrow stays; the tick flips',
            example: (
              <div dir="rtl" className="tokdoc__icon-row">
                <BackLink flip={false} />
                <Tick flip />
              </div>
            ),
            why: 'The arrow now points forward, and the mirrored tick reads as a mistake.',
          }}
        />
      </TokenSection>

      <TokenSection title="Left to right and right to left, side by side">
        <p>
          Each pair is the same component twice. The right-hand box has <code>dir=&quot;rtl&quot;</code>: the label, the box,
          the error icon, the arrow and the menu move to the other side, and nothing else changes.
        </p>
        <div className="tokdoc__pairs-rtl">
          {COMPONENTS.map(([name, render]) => (
            <section key={name} className="tokdoc__direction-pair" aria-label={name} data-component={name}>
              <h3>{name}</h3>
              <div className="tokdoc__directions">
                <div dir="ltr" className="tokdoc__direction" data-direction="ltr">
                  <p className="tokdoc__direction-name">Left to right</p>
                  {render()}
                </div>
                <div dir="rtl" className="tokdoc__direction" data-direction="rtl">
                  <p className="tokdoc__direction-name">Right to left</p>
                  {render()}
                </div>
              </div>
            </section>
          ))}
        </div>
      </TokenSection>

      <TokenSection title="Translated labels are longer">
        <p>
          German labels run long, often as one word. Here they sit in a box 18rem wide, with <code>lang=&quot;de&quot;</code>:
          each label wraps inside its control, and nothing is cut off with an ellipsis or pushed out of the box.
        </p>
        <div lang="de" className="tokdoc__translated" data-length-box>
          <Button>Datenschutzeinstellungen speichern</Button>
          <Tabs
            label="Kontobereiche"
            items={[
              { id: 'notify', label: 'Benachrichtigungseinstellungen', content: <p>Wann wir Ihnen schreiben.</p> },
              { id: 'account', label: 'Kontoverwaltung', content: <p>Name, Passwort und Anmeldungen.</p> },
              { id: 'pay', label: 'Zahlungsinformationen', content: <p>Karte und Rechnungen.</p> },
            ]}
          />
          <TextField
            label="Rechnungsempfänger-E-Mail-Adresse"
            hint="Wir senden Rechnungen und Sicherheitswarnungen an diese Adresse."
            defaultValue="anna@"
            error="Geben Sie eine E-Mail-Adresse wie name@example.com ein."
          />
        </div>
      </TokenSection>

      <TokenSection title="Audit: left and right in the CSS">
        <p data-audit-summary>
          {sheetCount} component and template style sheets, read at build time: {audit.found.length} physical left or right
          declarations, {audit.unlisted.length} without a reason, and {logical.length} logical ones (<code>*-inline-*</code>).
        </p>
        <ul className="tokdoc__counts">
          {counts.map(({ label, count }) => (
            <li key={label} data-count={count}>
              <code>{label}</code>: {count}
            </li>
          ))}
        </ul>
        <Table
          caption="Physical declarations that stay, and why"
          columns={[
            { id: 'where', header: 'Where', rowHeader: true, cell: (row) => <><code>{row.selector}</code> in {row.file}{row.at.length > 0 && ` (${row.at.join(', ')})`}</> },
            { id: 'what', header: 'Declaration', cell: (row) => <code>{`${row.property}: ${row.value}`}</code> },
            { id: 'why', header: 'Why it stays', cell: (row) => ALLOWED_PHYSICAL[row.key] ?? 'No reason given: change it to a logical property.' },
          ]}
          rows={audit.found.map((item, index) => ({ ...item, id: `${item.key}-${index}` }))}
          rowKey={(row) => row.id}
          narrow="stack"
        />
        <p className="tokdoc__note">
          <code>src/tokens/foundations.test.ts</code> runs the same audit on the files and fails when a new left or right has no
          entry in <code>ALLOWED_PHYSICAL</code> (<code>src/tokens/rtlAudit.ts</code>) with its reason. Transforms are not
          counted: the Switch knob moves with <code>translateX</code> and has its own right-to-left rule, which{' '}
          <code>check:browser</code> proves with real pixels.
        </p>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Right-to-left & language',
  component: RtlDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof RtlDocs>

export default meta
type Story = StoryObj<typeof meta>

const box = (element: Element | null | undefined) => {
  if (!element) throw new Error('Missing element')
  return element.getBoundingClientRect()
}
const centre = (rect: DOMRect) => rect.left + rect.width / 2

// For each pair, the part that moves sits on the start side: the left in the left-to-right box, the right in the other.
// `part` is measured against `rest` (the text it goes with).
const SIDES: [component: string, part: string, rest: string][] = [
  ['TextField with an error', '.tf__icon', '.tf__error'],
  ['Checkbox', '.checkbox__input', '.checkbox__label'],
  ['RadioGroup', 'input[type="radio"]', 'label'],
  ['Alert', '.alert__icon', '.alert__title'],
  ['Switch', '.switch__track', '.switch__label'],
]

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const pairs = [...canvasElement.querySelectorAll<HTMLElement>('[data-component]')]
    await expect(pairs.map((pair) => pair.dataset.component)).toEqual(COMPONENTS.map(([name]) => name))
    const side = (name: string, direction: 'ltr' | 'rtl') => canvasElement.querySelector(`[data-component="${name}"] [data-direction="${direction}"]`) as HTMLElement
    for (const pair of pairs) {
      await expect(getComputedStyle(pair.querySelector('[data-direction="rtl"] > :last-child')!).direction).toBe('rtl')
    }

    // The part before its text in left-to-right, after it (to the right) in right-to-left.
    for (const [name, part, rest] of SIDES) {
      const ltr = side(name, 'ltr')
      const rtl = side(name, 'rtl')
      await expect(centre(box(ltr.querySelector(part)))).toBeLessThan(centre(box(ltr.querySelector(rest))))
      await expect(centre(box(rtl.querySelector(part)))).toBeGreaterThan(centre(box(rtl.querySelector(rest))))
    }

    // The Select arrow sits at the end: right in left-to-right, left in right-to-left.
    for (const [direction, nearLeft] of [['ltr', false], ['rtl', true]] as const) {
      const control = box(side('Select', direction).querySelector('.select__control'))
      const arrow = box(side('Select', direction).querySelector('.select__arrow'))
      await expect(arrow.left - control.left < control.right - arrow.right).toBe(nearLeft)
    }

    // Combobox: the arrow button at the end, and the open list lined up with the field's start edge (the right one in
    // right-to-left), the highlight bar on that edge too.
    for (const [direction, nearLeft] of [['ltr', false], ['rtl', true]] as const) {
      const input = within(side('Combobox', direction)).getByRole('combobox')
      const field = box(input)
      const arrow = box(side('Combobox', direction).querySelector('.combobox__toggle'))
      await expect(arrow.left - field.left < field.right - arrow.right).toBe(nearLeft)
      await userEvent.click(input)
      await userEvent.keyboard('{ArrowDown}')
      const list = box(within(side('Combobox', direction)).getByRole('listbox'))
      await expect(Math.abs(direction === 'rtl' ? list.right - field.right : list.left - field.left)).toBeLessThan(2)
      const active = document.getElementById(input.getAttribute('aria-activedescendant')!)!
      await expect(getComputedStyle(active)[direction === 'rtl' ? 'borderRightWidth' : 'borderLeftWidth']).toBe('3px')
      await userEvent.keyboard('{Escape}')
      await expect(input).toHaveAttribute('aria-expanded', 'false')
    }

    // Tabs: the first tab is on the right in right-to-left.
    const [first, second] = within(side('Tabs', 'rtl')).getAllByRole('tab')
    await expect(box(first).left).toBeGreaterThan(box(second).left)

    // MenuButton: the menu lines up with the trigger's start edge, the right one in right-to-left.
    const trigger = within(side('MenuButton', 'rtl')).getByRole('button', { name: 'Account actions' })
    await userEvent.click(trigger)
    const menu = await within(side('MenuButton', 'rtl')).findByRole('menu')
    await waitFor(() => expect(Math.abs(box(menu).right - box(trigger).right)).toBeLessThan(2))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(within(side('MenuButton', 'rtl')).queryByRole('menu')).toBeNull())

    // Long German labels: nothing cut off or pushed out of the 18rem box.
    const lengthBox = canvasElement.querySelector('[data-length-box]') as HTMLElement
    const outer = box(lengthBox)
    for (const element of lengthBox.querySelectorAll<HTMLElement>('button, [role="tab"], label, .tf__hint, .tf__error, input')) {
      const rect = box(element)
      await expect({ text: element.textContent, left: rect.left >= outer.left - 1, right: rect.right <= outer.right + 1 }).toEqual({ text: element.textContent, left: true, right: true })
      await expect({ text: element.textContent, clipped: element.scrollWidth > element.clientWidth + 1 }).toEqual({ text: element.textContent, clipped: false })
      await expect(getComputedStyle(element).textOverflow).not.toBe('ellipsis')
    }

    // The audit on the page: every physical declaration has its reason.
    await expect(audit.unlisted).toEqual([])
    await expect(canvas.getByText(/physical left or right declarations, 0 without a reason/)).toBeVisible()
    await expect(canvas.getAllByRole('row').length).toBeGreaterThan(audit.found.length)
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
