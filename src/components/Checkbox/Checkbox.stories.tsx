import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { Checkbox } from './Checkbox'
import type { CheckboxProps } from './Checkbox'

const label = 'Send me release notes'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  args: { label },
} satisfies Meta<typeof Checkbox>

export default meta
type Story = StoryObj<typeof meta>

// Roles and names: a native checkbox named by its label, unchecked by default.
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: label })).not.toBeChecked()
  },
}

// Tab reaches the box and Space checks it; a click on the label unchecks it. Each change reaches the app.
export const Toggle: Story = {
  tags: ['!dev', '!autodocs'],
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await userEvent.tab()
    await expect(box).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(box).toBeChecked()
    await userEvent.click(canvas.getByText(label))
    await expect(box).not.toBeChecked()
    await expect(args.onChange).toHaveBeenCalledTimes(2)
  },
}

// With `checked` the app owns the box: a click asks through onChange, and the box stays as `checked` says.
export const Controlled: Story = {
  tags: ['!dev', '!autodocs'],
  args: { checked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await userEvent.click(box)
    await expect(args.onChange).toHaveBeenCalledTimes(1)
    await expect(box).toBeChecked()
  },
}

// A ref reaches the input itself, not the label: a consumer can focus or measure the box.
const refSeen = fn()
export const RefReachesInput: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => <Checkbox label={label} ref={refSeen} />,
  play: async () => {
    await expect(refSeen).toHaveBeenCalledWith(expect.any(HTMLInputElement))
  },
}

// Same states in both themes, so the axe gate checks the box and label in light and dark.
// A box that loads checked does not play the check motion: only a change by the person marks it (data-changed).
export const Checked: Story = {
  args: { defaultChecked: true },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await expect(box).not.toHaveAttribute('data-changed')
    await expect(getComputedStyle(box).animationName).toBe('none')
    await userEvent.click(box)
    await userEvent.click(box)
    await expect(box).toBeChecked()
    await expect(box).toHaveAttribute('data-changed')
  },
}

export const DefaultDark: Story = { tags: ['!dev', '!autodocs'], globals: { theme: 'dark' } }

export const CheckedDark: Story = { args: { defaultChecked: true }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A disabled box is skipped by Tab and ignores clicks. It is drawn as a dashed square with a muted label, not the browser's grey box.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await expect(box).toBeDisabled()
    await userEvent.click(canvas.getByText(label))
    await expect(box).not.toBeChecked()
    await userEvent.tab()
    await expect(box).not.toHaveFocus()
  },
}

export const DisabledDark: Story = { ...Disabled, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Disabled and checked: the drawn check shows the value, and a click does not clear it.
export const DisabledChecked: Story = {
  tags: ['!dev', '!autodocs'],
  args: { disabled: true, defaultChecked: true },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await expect(box).toBeDisabled()
    await userEvent.click(canvas.getByText(label))
    await expect(box).toBeChecked()
  },
}

export const DisabledCheckedDark: Story = { ...DisabledChecked, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The word is added to the accessible name, so it is read with the label.
export const Required: Story = {
  args: { required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: `${label} (required)` })).toBeRequired()
  },
}

export const RequiredDark: Story = { ...Required, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// requiredLabel replaces "(required)" in the name, for another language or wording.
export const RequiredLabel: Story = {
  tags: ['!dev', '!autodocs'],
  args: { required: true, requiredLabel: '(mandatory)' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: `${label} (mandatory)` })).toBeRequired()
    await expect(canvas.queryByRole('checkbox', { name: /\(required\)/ })).toBeNull()
  },
}

export const RequiredLabelDark: Story = { ...RequiredLabel, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The hint sits outside the label, so it is the description and not part of the name.
export const WithHint: Story = {
  args: { hint: 'One email a month at most.' },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await expect(box).toHaveAccessibleDescription('One email a month at most.')
    await expect(box).not.toHaveAttribute('aria-invalid')
  },
}

export const WithHintDark: Story = { ...WithHint, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The error follows the hint in the description. It leads with the fix, and the alert announces it.
export const WithError: Story = {
  args: { hint: 'One email a month at most.', error: 'Tick this box to continue.' },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await expect(box).toHaveAttribute('aria-invalid', 'true')
    await expect(box).toHaveAccessibleDescription('One email a month at most. Tick this box to continue.')
    await expect(canvas.getByRole('alert')).toHaveTextContent('Tick this box to continue.')
  },
}

export const WithErrorDark: Story = { ...WithError, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// announceError={false} (a form with an error summary): still invalid and described, but not a second alert.
export const QuietError: Story = {
  tags: ['!dev', '!autodocs'],
  args: { hint: 'One email a month at most.', error: 'Tick this box to continue.', announceError: false },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await expect(box).toHaveAttribute('aria-invalid', 'true')
    await expect(box).toHaveAccessibleDescription('One email a month at most. Tick this box to continue.')
    await expect(canvas.queryByRole('alert')).toBeNull()
  },
}

// A consumer's aria-describedby is added to the hint and error, not swapped for them.
export const DescribedByMerged: Story = {
  tags: ['!dev', '!autodocs'],
  args: { hint: 'One email a month at most.', error: 'Tick this box to continue.', 'aria-describedby': 'extra' },
  render: (args) => (
    <>
      <Checkbox {...args} label={label} />
      <p id="extra">Sent to your work account.</p>
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: label })).toHaveAccessibleDescription(
      'One email a month at most. Tick this box to continue. Sent to your work account.',
    )
  },
}

// An aria-invalid from the consumer cannot undo the error: with an error the box is always invalid.
export const AriaInvalidWins: Story = {
  tags: ['!dev', '!autodocs'],
  args: { error: 'Tick this box to continue.', 'aria-invalid': 'false' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: label })).toHaveAttribute('aria-invalid', 'true')
  },
}

// Error is set on blur and cleared on focus. Focus must stay on the box when the error goes, not drop to <body>.
function ErrorOnBlur(args: CheckboxProps) {
  const [error, setError] = useState<string>()
  return <Checkbox {...args} error={error} onBlur={() => setError('Tick this box to continue.')} onFocus={() => setError(undefined)} />
}

export const ErrorClearsOnFocus: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <>
      <ErrorOnBlur {...args} label={label} />
      <button type="button">Next</button>
    </>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: label })
    await userEvent.tab()
    await expect(box).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('alert')).toHaveTextContent('Tick this box to continue.')
    await userEvent.tab({ shift: true })
    await expect(canvas.queryByRole('alert')).toBeNull()
    await expect(box).toHaveFocus()
  },
}

// 60 letters with no space, in a 240 px box: the label must wrap instead of running past the box.
const unbroken = 'Abcdefghij'.repeat(6)

export const LongText: Story = {
  tags: ['!dev', '!autodocs'],
  args: { label: unbroken },
  render: (args) => (
    <div data-testid="narrow" style={{ width: 240 }}>
      <Checkbox {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: unbroken })).toBeVisible()
    const box = canvas.getByTestId('narrow')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

export const LongTextDark: Story = { ...LongText, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A hint and an error of 60 letters with no space, in a 320 px box: both wrap instead of widening the page.
export const LongHintAndError: Story = {
  tags: ['!dev', '!autodocs'],
  args: { hint: unbroken, error: unbroken },
  render: (args) => (
    <div data-testid="narrow" style={{ width: 'min(20rem, 100%)' }}>
      <Checkbox {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: label })).toHaveAccessibleDescription(`${unbroken} ${unbroken}`)
    const box = canvas.getByTestId('narrow')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

export const LongHintAndErrorDark: Story = { ...LongHintAndError, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
