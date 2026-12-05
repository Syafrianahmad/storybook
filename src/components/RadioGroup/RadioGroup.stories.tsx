import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { RadioGroup } from './RadioGroup'
import type { RadioGroupProps } from './RadioGroup'

const items = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'Text message' },
  { value: 'none', label: 'No notifications' },
]

const legend = 'How should we contact you?'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/RadioGroup',
  component: RadioGroup,
  tags: ['autodocs'],
  args: { label: legend, items },
} satisfies Meta<typeof RadioGroup>

export default meta
type Story = StoryObj<typeof meta>

// Roles and names: a group named by its legend, one radio per choice, nothing chosen by default.
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: legend })).toBeVisible()
    await expect(canvas.getAllByRole('radio')).toHaveLength(3)
    await expect(canvas.getByRole('radio', { name: 'Email' })).not.toBeChecked()
  },
}

// The group is one tab stop. Arrow keys move and choose, as native radios do; a click chooses too.
export const Keyboard: Story = {
  tags: ['!dev', '!autodocs'],
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('radio', { name: 'Email' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(canvas.getByRole('radio', { name: 'Text message' })).toBeChecked()
    await expect(args.onChange).toHaveBeenLastCalledWith('sms')
    await userEvent.click(canvas.getByRole('radio', { name: 'No notifications' }))
    await expect(canvas.getByRole('radio', { name: 'No notifications' })).toBeChecked()
    await expect(args.onChange).toHaveBeenLastCalledWith('none')
  },
}

// With `value` the app owns the choice: a click asks through onChange, and the radio moves only when value changes.
export const Controlled: Story = {
  tags: ['!dev', '!autodocs'],
  args: { value: 'email', onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Text message' }))
    await expect(args.onChange).toHaveBeenLastCalledWith('sms')
    await expect(canvas.getByRole('radio', { name: 'Email' })).toBeChecked()
    await expect(canvas.getByRole('radio', { name: 'Text message' })).not.toBeChecked()
  },
}

// Same states in both themes, so the axe gate checks the group in light and dark.
export const SecondChecked: Story = { tags: ['!dev', '!autodocs'], args: { defaultValue: 'sms' } }

export const DefaultDark: Story = { tags: ['!dev', '!autodocs'], globals: { theme: 'dark' } }

export const SecondCheckedDark: Story = { args: { defaultValue: 'sms' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A form submits the group under `name`. Without it, each group gets a generated name, so two groups in one form clash.
export const NamedInForm: Story = {
  tags: ['!dev', '!autodocs'],
  args: { name: 'contact', defaultValue: 'sms' },
  render: (args) => (
    <form>
      <RadioGroup {...args} />
    </form>
  ),
  play: async ({ canvasElement }) => {
    const data = new FormData(canvasElement.querySelector('form') as HTMLFormElement)
    await expect(data.get('contact')).toBe('sms')
  },
}

// A disabled group is one unit: every radio is disabled, and Tab skips the whole group.
export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'sms' },
  play: async ({ canvas }) => {
    for (const radio of canvas.getAllByRole('radio')) await expect(radio).toBeDisabled()
    await userEvent.tab()
    for (const radio of canvas.getAllByRole('radio')) await expect(radio).not.toHaveFocus()
  },
}

export const DisabledDark: Story = { ...Disabled, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Horizontal: the choices sit on one row under the legend, and the arrow keys still move between them.
export const Horizontal: Story = {
  args: { orientation: 'horizontal', defaultValue: 'email', hint: 'You can change this later.' },
  play: async ({ canvas }) => {
    const radios = canvas.getAllByRole('radio')
    const tops = radios.map((radio) => Math.round(radio.getBoundingClientRect().top))
    await expect(new Set(tops).size).toBe(1)
    const legendBox = canvas.getByText(legend).getBoundingClientRect()
    await expect(radios[0].getBoundingClientRect().top).toBeGreaterThan(legendBox.bottom)
    const hintBox = canvas.getByText('You can change this later.').getBoundingClientRect()
    await expect(radios[0].getBoundingClientRect().top).toBeGreaterThan(hintBox.bottom)
    await userEvent.click(radios[0])
    await userEvent.keyboard('{ArrowRight}')
    await expect(radios[1]).toBeChecked()
    await expect(radios[1]).toHaveFocus()
  },
}

export const HorizontalDark: Story = { ...Horizontal, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// `required` marks each choice, so the browser asks for one before submit; the legend says so too.
export const Required: Story = {
  args: { required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: `${legend} (required)` })).toBeVisible()
    await expect(canvas.getByRole('radio', { name: 'Email' })).toBeRequired()
  },
}

export const RequiredDark: Story = { ...Required, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// requiredLabel replaces "(required)" in the legend, so the name read with the group says the translated word.
export const RequiredLabel: Story = {
  tags: ['!dev', '!autodocs'],
  args: { required: true, requiredLabel: '(mandatory)' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: `${legend} (mandatory)` })).toBeVisible()
    await expect(canvas.getByRole('radio', { name: 'Email' })).toBeRequired()
    await expect(canvas.queryByRole('group', { name: /\(required\)/ })).toBeNull()
  },
}

export const RequiredLabelDark: Story = { ...RequiredLabel, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The hint sits under the legend and is the description of the group.
export const WithHint: Story = {
  args: { hint: 'We only write when something changes.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: legend })).toHaveAccessibleDescription('We only write when something changes.')
  },
}

export const WithHintDark: Story = { ...WithHint, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The error follows the hint in the description. Each radio carries aria-invalid, so the state reaches the focused choice.
export const WithError: Story = {
  args: { hint: 'We only write when something changes.', error: 'Choose one way to hear from us.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: legend })).toHaveAccessibleDescription(
      'We only write when something changes. Choose one way to hear from us.',
    )
    await expect(canvas.getByRole('radio', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true')
    await expect(canvas.getByRole('alert')).toHaveTextContent('Choose one way to hear from us.')
  },
}

export const WithErrorDark: Story = { ...WithError, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// announceError={false} (a form with an error summary): still invalid and described, but not a second alert.
export const QuietError: Story = {
  tags: ['!dev', '!autodocs'],
  args: { hint: 'We only write when something changes.', error: 'Choose one way to hear from us.', announceError: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: legend })).toHaveAccessibleDescription(
      'We only write when something changes. Choose one way to hear from us.',
    )
    await expect(canvas.getByRole('radio', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true')
    await expect(canvas.queryByRole('alert')).toBeNull()
  },
}

// The error is set when focus leaves the group (not when it moves between choices) and cleared when it returns.
// Focus must stay on the choice when the error goes, not drop to <body>.
function GroupWithBlurError(args: RadioGroupProps) {
  const [error, setError] = useState<string>()
  return (
    <div
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setError('Choose one way to hear from us.')
      }}
      onFocus={() => setError(undefined)}
    >
      <RadioGroup {...args} error={error} />
    </div>
  )
}

export const ErrorClearsOnFocus: Story = {
  tags: ['!dev', '!autodocs'],
  args: { defaultValue: 'sms' },
  render: (args) => (
    <>
      <GroupWithBlurError {...args} />
      <button type="button">Next</button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('radio', { name: 'Text message' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('alert')).toHaveTextContent('Choose one way to hear from us.')
    await userEvent.tab({ shift: true })
    await expect(canvas.queryByRole('alert')).toBeNull()
    await expect(canvas.getByRole('radio', { name: 'Text message' })).toHaveFocus()
  },
}

// 60 letters with no space, in the legend and one choice, in a 240 px box: both must wrap instead of running past it.
const unbroken = 'Abcdefghij'.repeat(6)

export const LongText: Story = {
  tags: ['!dev', '!autodocs'],
  args: { label: unbroken, items: [{ value: 'long', label: unbroken }, ...items] },
  render: (args) => (
    <div data-testid="narrow" style={{ width: 240 }}>
      <RadioGroup {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: unbroken })).toBeVisible()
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
      <RadioGroup {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: legend })).toHaveAccessibleDescription(`${unbroken} ${unbroken}`)
    const box = canvas.getByTestId('narrow')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

export const LongHintAndErrorDark: Story = { ...LongHintAndError, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
