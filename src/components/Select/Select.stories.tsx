import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { Select } from './Select'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them.
const options = (
  <>
    <option value="monday">Monday</option>
    <option value="wednesday">Wednesday</option>
    <option value="friday">Friday</option>
  </>
)

const meta = {
  title: 'Components/Select',
  component: Select,
  tags: ['autodocs'],
  args: { label: 'Summary day', hint: 'We send the weekly summary on this day.', children: options, defaultValue: 'monday' },
} satisfies Meta<typeof Select>

export default meta
type Story = StoryObj<typeof meta>

// A native select (role combobox, from the browser), named by the label and described by the hint.
export const Default: Story = {
  args: { onChange: fn() },
  play: async ({ canvas, args }) => {
    const select = canvas.getByRole('combobox', { name: 'Summary day' })
    await expect(select.tagName).toBe('SELECT')
    await expect(select).toHaveAccessibleDescription('We send the weekly summary on this day.')
    await expect(select).not.toHaveAttribute('aria-invalid')
    await expect(select).toHaveValue('monday')
    // Tab reaches it, and a choice changes the value and calls onChange.
    await userEvent.tab()
    await expect(select).toHaveFocus()
    await userEvent.selectOptions(select, 'Friday')
    await expect(select).toHaveValue('friday')
    await expect(args.onChange).toHaveBeenCalledTimes(1)
    // The browser's own arrow is gone; the drawn one is hidden from screen readers.
    await expect(getComputedStyle(select).appearance).toBe('none')
    await expect(select.parentElement?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// An error marks the select invalid, joins its description after the hint, and is announced as an alert.
export const WithError: Story = {
  args: {
    label: 'Region',
    hint: 'Where your data is stored.',
    error: 'Choose a region to continue.',
    required: true,
    defaultValue: '',
    children: (
      <>
        <option value="">Choose a region</option>
        <option value="eu">Europe</option>
        <option value="asia">Asia</option>
      </>
    ),
  },
  play: async ({ canvas }) => {
    const select = canvas.getByRole('combobox', { name: 'Region (required)' })
    await expect(select).toBeInvalid()
    await expect(select).toBeRequired()
    await expect(select).toHaveAccessibleDescription('Where your data is stored. Choose a region to continue.')
    await expect(canvas.getByRole('alert')).toHaveTextContent('Choose a region to continue.')
  },
}

export const WithErrorDark: Story = { ...WithError, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The error slot is always there, as in TextField: an error appearing does not move what is below.
export const ErrorKeepsLayout: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      <div data-testid="plain" style={{ width: 240 }}>
        <Select {...args} label="Plain" />
      </div>
      <div data-testid="error" style={{ width: 240 }}>
        <Select {...args} label="Failed" error="Pick another day." />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const plain = canvas.getByTestId('plain').getBoundingClientRect().height
    const failed = canvas.getByTestId('error').getBoundingClientRect().height
    await expect(Math.abs(plain - failed)).toBeLessThan(1)
  },
}

// Disabled: a dashed border-control edge on the page colour, with a muted label and arrow, as in TextField.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const select = canvas.getByRole('combobox', { name: 'Summary day' })
    await expect(select).toBeDisabled()
    await expect(getComputedStyle(select).borderTopStyle).toBe('dashed')
    await userEvent.tab()
    await expect(select).not.toHaveFocus()
  },
}

export const DisabledDark: Story = { ...Disabled, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A long option never runs under the arrow or past a 320 px screen.
export const LongOption: Story = {
  tags: ['!dev', '!autodocs'],
  args: {
    label: 'Project',
    hint: undefined,
    defaultValue: 'long',
    children: <option value="long">Customer onboarding revamp for the enterprise workspace in Europe and Asia</option>,
  },
  render: (args) => (
    <div data-testid="box" style={{ maxWidth: 280 }}>
      <Select {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByTestId('box')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

// A consumer's aria-describedby and aria-invalid are merged as in TextField: added after, and the error wins.
export const DescribedByMerged: Story = {
  tags: ['!dev', '!autodocs'],
  args: { error: 'Pick another day.', 'aria-invalid': false },
  render: (args) => (
    <>
      <Select {...args} aria-describedby="extra" />
      <p id="extra">Times are in your time zone.</p>
    </>
  ),
  play: async ({ canvas }) => {
    const select = canvas.getByRole('combobox', { name: 'Summary day' })
    await expect(select).toBeInvalid()
    await expect(select).toHaveAccessibleDescription('We send the weekly summary on this day. Pick another day. Times are in your time zone.')
  },
}

// ref, id and native attributes reach the select.
let selectRef: HTMLSelectElement | null = null
export const ForwardsRef: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <Select {...args} id="day" name="day" ref={(element) => { selectRef = element }} />,
  play: async ({ canvas }) => {
    const select = canvas.getByRole('combobox', { name: 'Summary day' })
    await expect(selectRef).toBe(select)
    await expect(select).toHaveAttribute('id', 'day')
    await expect(select).toHaveAttribute('name', 'day')
  },
}
