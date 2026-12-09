import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor } from 'storybook/test'
import { Switch } from './Switch'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them.
const meta = {
  title: 'Components/Switch',
  component: Switch,
  tags: ['autodocs'],
  args: { label: 'Email me a weekly summary' },
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

const knobOf = (input: HTMLElement) => input.nextElementSibling as HTMLElement
// How far the knob has moved from the start of the track, in px.
const knobShift = (input: HTMLElement) => knobOf(input).getBoundingClientRect().left - input.getBoundingClientRect().left
const checkShown = (input: HTMLElement) => getComputedStyle(knobOf(input)).color !== 'rgba(0, 0, 0, 0)'

// A native checkbox with role switch. The name is the label only: no "On" or "Off" in it. Space turns it on and off,
// and the state shows as the knob's side and a check, not only as a colour.
export const Default: Story = {
  args: { onChange: fn() },
  play: async ({ canvas, args }) => {
    const toggle = canvas.getByRole('switch', { name: 'Email me a weekly summary' })
    await expect(toggle).toHaveAttribute('type', 'checkbox')
    await expect(toggle).not.toBeChecked()
    await expect(canvas.queryByText(/^(on|off)$/i)).toBeNull()
    const offShift = knobShift(toggle)
    await expect(checkShown(toggle)).toBe(false)
    await userEvent.tab()
    await expect(toggle).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(toggle).toBeChecked()
    await expect(args.onChange).toHaveBeenCalledTimes(1)
    // Reduced motion is not on here, so wait for the knob to finish sliding before measuring it.
    await new Promise((done) => setTimeout(done, 300))
    await expect(knobShift(toggle) - offShift).toBeGreaterThan(10)
    await expect(checkShown(toggle)).toBe(true)
    await userEvent.keyboard(' ')
    await expect(toggle).not.toBeChecked()
    // A click on the label text toggles it too.
    await userEvent.click(canvas.getByText('Email me a weekly summary'))
    await expect(toggle).toBeChecked()
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const On: Story = {
  args: { defaultChecked: true },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('switch', { name: 'Email me a weekly summary' })
    await expect(toggle).toBeChecked()
    await expect(checkShown(toggle)).toBe(true)
  },
}

export const OnDark: Story = { ...On, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A hint describes the switch and sits under it, in line with the label.
export const WithHint: Story = {
  args: { hint: 'Sent on Monday morning.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch')).toHaveAccessibleDescription('Sent on Monday morning.')
  },
}

// Disabled: a dashed track on the page colour, a muted knob and label. Tab skips it and a click does nothing.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('switch', { name: 'Email me a weekly summary' })
    await expect(toggle).toBeDisabled()
    await expect(getComputedStyle(toggle).borderTopStyle).toBe('dashed')
    await userEvent.click(canvas.getByText('Email me a weekly summary'))
    await expect(toggle).not.toBeChecked()
  },
}

export const DisabledDark: Story = { ...Disabled, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Disabled and on: the knob's side and the check still show the state.
export const DisabledOn: Story = {
  tags: ['!dev', '!autodocs'],
  args: { disabled: true, defaultChecked: true },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('switch', { name: 'Email me a weekly summary' })
    await expect(toggle).toBeChecked()
    await expect(getComputedStyle(toggle).borderTopStyle).toBe('dashed')
    await expect(checkShown(toggle)).toBe(true)
  },
}

export const DisabledOnDark: Story = { ...DisabledOn, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A long unbroken label wraps at 320 px instead of running past the edge.
export const LongLabel: Story = {
  tags: ['!dev', '!autodocs'],
  args: { label: 'Notify'.repeat(12) },
  render: (args) => (
    <div data-testid="box" style={{ maxWidth: 240 }}>
      <Switch {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByTestId('box')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

// ref, name and native attributes reach the input, and the consumer's aria-describedby is added after the hint.
let inputRef: HTMLInputElement | null = null
export const ForwardsRef: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <>
      <Switch {...args} hint="Sent on Monday morning." name="weekly" aria-describedby="extra" ref={(element) => { inputRef = element }} />
      <p id="extra">You can stop it at any time.</p>
    </>
  ),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('switch')
    await expect(inputRef).toBe(toggle)
    await expect(toggle).toHaveAttribute('name', 'weekly')
    await expect(toggle).toHaveAccessibleDescription('Sent on Monday morning. You can stop it at any time.')
  },
}

// Right-to-left text (dir="rtl" on an ancestor): the track comes first on the right, off is the start (right) side and
// on slides the knob to the end (left). The hint lines up with the label, on the right.
export const RightToLeft: Story = {
  args: { hint: 'Sent on Monday morning.' },
  render: (args) => (
    <div dir="rtl">
      <Switch {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('switch')
    const track = toggle.getBoundingClientRect()
    const label = canvas.getByText('Email me a weekly summary').getBoundingClientRect()
    await expect(track.left).toBeGreaterThan(label.right)
    // Off: the knob is at the right end of the track.
    const offKnob = knobOf(toggle).getBoundingClientRect()
    await expect(track.right - offKnob.right).toBeLessThan(8)
    await userEvent.click(toggle)
    await expect(toggle).toBeChecked()
    // On: the knob has slid to the left end.
    await waitFor(() => expect(knobOf(toggle).getBoundingClientRect().left - track.left).toBeLessThan(8))
    await expect(checkShown(toggle)).toBe(true)
    const hint = canvas.getByText('Sent on Monday morning.').getBoundingClientRect()
    await expect(Math.abs(hint.right - label.right)).toBeLessThan(2)
  },
}

export const RightToLeftDark: Story = { ...RightToLeft, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
