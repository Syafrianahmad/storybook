import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { TextField } from './TextField'

const meta = {
  title: 'Components/TextField',
  component: TextField,
  tags: ['autodocs'],
  args: { label: 'Email', hint: 'We send the receipt here.' },
} satisfies Meta<typeof TextField>

export default meta
type Story = StoryObj<typeof meta>

// The label names the input and the hint describes it; with no error nothing is announced as invalid.
export const Default: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Email' })
    await expect(input).toHaveAccessibleDescription('We send the receipt here.')
    await expect(input).not.toHaveAttribute('aria-invalid')
    await expect(canvas.queryByRole('alert')).toBeNull()
  },
}

// An error marks the input invalid, joins its description and is announced as an alert.
export const WithError: Story = {
  args: { error: 'Enter an email like name@domain.com', defaultValue: 'mira@' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Email' })
    await expect(input).toBeInvalid()
    await expect(input).toHaveAccessibleDescription('We send the receipt here. Enter an email like name@domain.com')
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter an email like name@domain.com')
  },
}

// Showing an error moves nothing: the field is as tall with an error as without.
export const ErrorKeepsLayout: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
      <div data-testid="plain">
        <TextField {...args} label="Email" />
      </div>
      <div data-testid="errored">
        <TextField {...args} label="Backup email" error="Enter an email like name@domain.com" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('errored').offsetHeight).toBe(canvas.getByTestId('plain').offsetHeight)
  },
}

// Reachable with Tab, typing works, and onChange hears every key.
export const Typing: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.tab()
    const input = canvas.getByRole('textbox', { name: 'Email' })
    await expect(input).toHaveFocus()
    await userEvent.keyboard('mira')
    await expect(input).toHaveValue('mira')
    await expect(args.onChange).toHaveBeenCalledTimes(4)
  },
}

// "(required)" is said in words, not only with an asterisk, and the input is natively required.
export const Required: Story = {
  args: { required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Email (required)' })).toBeRequired()
  },
}

// A disabled field is skipped by Tab.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('textbox', { name: 'Email' })).not.toHaveFocus()
  },
}

// The same states in the dark theme, so the axe gate checks contrast in both.
export const Filled: Story = { args: { defaultValue: 'mira@example.com' } }

export const DefaultDark: Story = { globals: { theme: 'dark' } }

export const FilledDark: Story = { args: { defaultValue: 'mira@example.com' }, globals: { theme: 'dark' } }

export const WithErrorDark: Story = {
  args: { error: 'Enter an email like name@domain.com', defaultValue: 'mira@' },
  globals: { theme: 'dark' },
}

export const DisabledDark: Story = { args: { disabled: true }, globals: { theme: 'dark' } }
