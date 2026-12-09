import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { Dialog } from '../Dialog/Dialog'
import { Combobox } from './Combobox'
import type { ComboboxProps } from './Combobox'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const zones = [
  { value: 'Europe/Amsterdam', label: 'Amsterdam' },
  { value: 'Pacific/Auckland', label: 'Auckland' },
  { value: 'Europe/Berlin', label: 'Berlin' },
  { value: 'Asia/Jakarta', label: 'Jakarta' },
  { value: 'Africa/Lagos', label: 'Lagos' },
  { value: 'Europe/London', label: 'London' },
  { value: 'America/Los_Angeles', label: 'Los Angeles' },
  { value: 'America/New_York', label: 'New York' },
  { value: 'Atlantic/Reykjavik', label: 'Reykjavik (not on your plan)', disabled: true },
  { value: 'America/Sao_Paulo', label: 'São Paulo' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
]

const meta = {
  title: 'Components/Combobox',
  component: Combobox,
  tags: ['autodocs'],
  args: { label: 'Time zone', hint: 'Type a city to filter the list.', options: zones, onChange: fn() },
  // Room under the field, so the open list is not cut off by the story frame.
  decorators: [(Story) => <div style={{ minHeight: '22rem', maxWidth: '24rem' }}>{Story()}</div>],
} satisfies Meta<typeof Combobox>

export default meta
type Story = StoryObj<typeof meta>

const field = (canvas: { getByRole: (role: string, options?: object) => HTMLElement }) => canvas.getByRole('combobox', { name: 'Time zone' }) as HTMLInputElement
const active = (input: HTMLInputElement) => {
  const id = input.getAttribute('aria-activedescendant')
  return id ? document.getElementById(id) : null
}

// Roles and names: a text field with role="combobox" that controls a listbox named by the same label. ArrowDown opens the
// list on its first option; the highlight is aria-activedescendant, and DOM focus stays in the field.
export const Default: Story = {
  play: async ({ canvas }) => {
    const input = field(canvas)
    await expect(input.tagName).toBe('INPUT')
    await expect(input).toHaveAttribute('aria-autocomplete', 'list')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).toHaveAccessibleDescription('Type a city to filter the list.')
    const list = document.getElementById(input.getAttribute('aria-controls')!)!
    await expect(list).toHaveAttribute('role', 'listbox')
    await expect(list).not.toBeVisible()

    await userEvent.tab()
    await expect(input).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    // It fades in (opacity from 0), so wait for the end of the fade.
    await waitFor(() => expect(canvas.getByRole('listbox', { name: 'Time zone' })).toBeVisible())
    await expect(canvas.getAllByRole('option')).toHaveLength(zones.length)
    await expect(active(input)).toHaveTextContent('Amsterdam')
    await expect(active(input)).toHaveAttribute('role', 'option')
    await expect(input).toHaveFocus()
    // The drawn arrow and tick are not read; the toggle button is not a tab stop.
    await expect(canvas.getByRole('button', { name: 'Show options', hidden: true })).toHaveAttribute('tabindex', '-1')
    for (const svg of input.closest('.combobox')!.querySelectorAll('svg')) await expect(svg).toHaveAttribute('aria-hidden', 'true')
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Typing filters the list (contains, any case) and opens it with nothing highlighted. Once typing pauses, a polite
// status says how many options match; no match shows "No results" and the list is closed.
export const Filtering: Story = {
  play: async ({ canvas }) => {
    const input = field(canvas)
    const status = canvas.getByRole('status')
    await userEvent.click(input)
    await userEvent.keyboard('LO')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(canvas.getAllByRole('option').map((option) => option.textContent)).toEqual(['London', 'Los Angeles', 'São Paulo'])
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    // Debounced: nothing is said while typing, then the count once.
    await expect(status).toHaveTextContent(/^$/)
    await waitFor(() => expect(status).toHaveTextContent('3 results'))
    await userEvent.keyboard('nd')
    await waitFor(() => expect(status).toHaveTextContent('1 result'))
    await expect(status.textContent).toBe('1 result')

    await userEvent.keyboard('x')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(canvas.queryAllByRole('option')).toHaveLength(0)
    await waitFor(() => expect(canvas.getByText('No results')).toBeVisible())
    await waitFor(() => expect(status).toHaveTextContent('No results'))
  },
}

export const FilteringDark: Story = { ...Filtering, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// ArrowDown and ArrowUp move the highlight, skip the disabled option and wrap at the ends. ArrowUp on a closed field
// opens on the last option. Enter chooses the highlighted option, closes the list and calls onChange.
export const Keyboard: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas, args }) => {
    const input = field(canvas)
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowUp}')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(active(input)).toHaveTextContent('Tokyo')
    await userEvent.keyboard('{ArrowDown}')
    await expect(active(input)).toHaveTextContent('Amsterdam') // wraps to the start
    await userEvent.keyboard('{ArrowUp}')
    await expect(active(input)).toHaveTextContent('Tokyo') // and back to the end
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await expect(active(input)).toHaveTextContent('New York') // Reykjavik is disabled and skipped
    await expect(active(input)).toHaveAttribute('data-active')
    await expect(input).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    await expect(input).toHaveValue('New York')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await expect(args.onChange).toHaveBeenCalledWith('America/New_York')

    // Opening again shows every option, with a tick and aria-selected on the chosen one.
    await userEvent.keyboard('{ArrowDown}')
    await expect(canvas.getAllByRole('option')).toHaveLength(zones.length)
    const chosen = canvas.getByRole('option', { name: 'New York' })
    await expect(chosen).toHaveAttribute('aria-selected', 'true')
    await expect(getComputedStyle(chosen.querySelector('.combobox__check')!).visibility).toBe('visible')
    await expect(canvas.getByRole('option', { name: 'Reykjavik (not on your plan)' })).toHaveAttribute('aria-disabled', 'true')
  },
}

// Alt+ArrowDown opens the list without moving the highlight. Alt+ArrowUp chooses the highlighted option and closes.
export const AltArrows: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas, args }) => {
    const input = field(canvas)
    await userEvent.click(input)
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect(active(input)).toHaveTextContent('Auckland')
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    await expect(input).toHaveValue('Auckland')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(args.onChange).toHaveBeenCalledWith('Pacific/Auckland')
  },
}

// Escape closes the open list and keeps the text; a second Escape clears the field and the choice.
export const EscapeTwice: Story = {
  tags: ['!dev', '!autodocs'],
  args: { defaultValue: 'Asia/Jakarta' },
  play: async ({ canvas, args }) => {
    const input = field(canvas)
    await expect(input).toHaveValue('Jakarta')
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowDown}')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).toHaveValue('Jakarta')
    await expect(args.onChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{Escape}')
    await expect(input).toHaveValue('')
    await expect(args.onChange).toHaveBeenCalledWith('')
    await expect(input).toHaveFocus()
  },
}

// Home and End move the text cursor, as in any text field; they take the highlight back to the field.
export const HomeEnd: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas }) => {
    const input = field(canvas)
    await userEvent.click(input)
    await userEvent.keyboard('lon')
    await userEvent.keyboard('{ArrowDown}')
    await expect(active(input)).toHaveTextContent('London')
    await userEvent.keyboard('{Home}')
    await expect(input.selectionStart).toBe(0)
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{End}')
    await expect(input.selectionStart).toBe(3)
  },
}

// Tab leaves and closes the list without choosing the highlighted option. A choice made before stays.
export const TabCloses: Story = {
  tags: ['!dev', '!autodocs'],
  args: { defaultValue: 'Europe/Berlin' },
  render: (args) => (
    <>
      <Combobox {...args} />
      <button type="button">Next</button>
    </>
  ),
  play: async ({ canvas, args }) => {
    const input = field(canvas)
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect(active(input)).toHaveTextContent('Auckland')
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Next' })).toHaveFocus()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).toHaveValue('Berlin')
    await expect(args.onChange).not.toHaveBeenCalled()
  },
}

// A mouse or a finger: the arrow button opens the list, a press on an option chooses it, a disabled option does nothing,
// and a press outside closes the list. Focus stays in the field throughout.
export const Pointer: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <>
      <Combobox {...args} />
      <p>Outside</p>
    </>
  ),
  play: async ({ canvas, args }) => {
    const input = field(canvas)
    const toggle = canvas.getByRole('button', { name: 'Show options' })
    await userEvent.click(toggle)
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(input).toHaveFocus()
    await userEvent.click(canvas.getByRole('option', { name: 'Reykjavik (not on your plan)' }))
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(args.onChange).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('option', { name: 'Lagos' }))
    await expect(input).toHaveValue('Lagos')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).toHaveFocus()
    await expect(args.onChange).toHaveBeenCalledWith('Africa/Lagos')

    await userEvent.click(toggle)
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(canvas.getByText('Outside'))
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).toHaveValue('Lagos')
  },
}

// Editing the chosen text undoes the choice: the field no longer names an option, so onChange gets ''.
export const EditingClearsChoice: Story = {
  tags: ['!dev', '!autodocs'],
  args: { defaultValue: 'Asia/Tokyo' },
  play: async ({ canvas, args }) => {
    const input = field(canvas)
    await userEvent.click(input)
    await userEvent.keyboard('{End}{Backspace}')
    await expect(input).toHaveValue('Toky')
    await expect(args.onChange).toHaveBeenCalledWith('')
    await expect(canvas.getAllByRole('option').map((option) => option.textContent)).toEqual(['Tokyo'])
    await expect(canvas.getByRole('option', { name: 'Tokyo' })).toHaveAttribute('aria-selected', 'false')
  },
}

// With an error: invalid, the error joins the description after the hint and is announced as an alert.
export const WithError: Story = {
  args: { required: true, error: 'Choose a time zone from the list.' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('combobox', { name: 'Time zone (required)' })
    await expect(input).toBeInvalid()
    await expect(input).toBeRequired()
    await expect(input).toHaveAccessibleDescription('Type a city to filter the list. Choose a time zone from the list.')
    await expect(canvas.getByRole('alert')).toHaveTextContent('Choose a time zone from the list.')
  },
}

export const WithErrorDark: Story = { ...WithError, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Disabled: no focus, no list, the dashed edge of every disabled field.
export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'Europe/London' },
  play: async ({ canvas }) => {
    const input = field(canvas)
    await expect(input).toBeDisabled()
    await expect(input).toHaveValue('London')
    await expect(getComputedStyle(input).borderTopStyle).toBe('dashed')
    await userEvent.tab()
    await expect(input).not.toHaveFocus()
  },
}

export const DisabledDark: Story = { ...Disabled, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Controlled: the app owns the value. A choice calls onChange, and the field shows what the app sets, also from outside.
function ControlledDemo(args: ComboboxProps) {
  const [zone, setZone] = useState('Asia/Jakarta')
  return (
    <>
      <Combobox
        {...args}
        value={zone}
        onChange={(next) => {
          args.onChange?.(next)
          setZone(next)
        }}
      />
      <p data-testid="value">{zone || 'none'}</p>
      <button type="button" onClick={() => setZone('Asia/Tokyo')}>
        Use Tokyo
      </button>
    </>
  )
}

export const Controlled: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <ControlledDemo {...args} />,
  play: async ({ canvas, args }) => {
    const input = field(canvas)
    await expect(input).toHaveValue('Jakarta')
    await userEvent.click(input)
    await userEvent.clear(input)
    await userEvent.keyboard('ber{ArrowDown}{Enter}')
    await expect(input).toHaveValue('Berlin')
    await expect(canvas.getByTestId('value')).toHaveTextContent('Europe/Berlin')
    await expect(args.onChange).toHaveBeenLastCalledWith('Europe/Berlin')
    await userEvent.click(canvas.getByRole('button', { name: 'Use Tokyo' }))
    await expect(input).toHaveValue('Tokyo')
  },
}

// In a form: `name` submits the chosen value, not the text; Enter on a highlighted option chooses and does not submit.
export const InForm: Story = {
  tags: ['!dev', '!autodocs'],
  args: { name: 'zone' },
  render: (args) => (
    <form data-testid="form" onSubmit={(event) => { event.preventDefault(); args.onChange?.('submitted') }}>
      <Combobox {...args} />
      <button type="submit">Save</button>
    </form>
  ),
  play: async ({ canvas, args }) => {
    const input = field(canvas)
    await userEvent.click(input)
    await userEvent.keyboard('tok{ArrowDown}{Enter}')
    await expect(args.onChange).not.toHaveBeenCalledWith('submitted')
    const data = new FormData(canvas.getByTestId('form') as HTMLFormElement)
    await expect(data.get('zone')).toBe('Asia/Tokyo')
    // With the list closed, Enter submits as in any text field.
    await userEvent.keyboard('{Enter}')
    await expect(args.onChange).toHaveBeenLastCalledWith('submitted')
  },
}

// In a Dialog: Escape closes the list only; the dialog stays open.
function InDialogDemo(args: ComboboxProps) {
  const [open, setOpen] = useState(true)
  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Meeting">
      <Combobox {...args} />
    </Dialog>
  )
}

export const InDialog: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <InDialogDemo {...args} />,
  play: async ({ canvasElement }) => {
    const dialog = await within(canvasElement.ownerDocument.body).findByRole('dialog')
    const input = within(dialog).getByRole('combobox', { name: 'Time zone' })
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowDown}')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(dialog).toBeVisible()
  },
}

// Right to left: the list lines up with the field's start edge, which is on the right, and the arrow sits on the left.
export const RightToLeft: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <div dir="rtl">
      <Combobox {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = field(canvas)
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowDown}')
    const box = input.getBoundingClientRect()
    const list = canvas.getByRole('listbox').getBoundingClientRect()
    await expect(Math.abs(list.right - box.right)).toBeLessThan(1)
    const arrow = canvas.getByRole('button', { name: 'Show options' }).getBoundingClientRect()
    await expect(arrow.left - box.left).toBeLessThan(box.right - arrow.right)
    // The highlight bar is on the start edge: the right in right to left.
    await expect(getComputedStyle(active(input)!).borderRightWidth).toBe('3px')
  },
}
