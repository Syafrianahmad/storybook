import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { contrastRatio } from '../../tokens/contrast'
import { TextField } from './TextField'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/TextField',
  component: TextField,
  tags: ['autodocs'],
  args: { label: 'Email', hint: 'We send the receipt here.' },
} satisfies Meta<typeof TextField>

export default meta
type Story = StoryObj<typeof meta>

// Computed colours are rgb(), the contrast helper takes #RRGGBB.
const toHex = (rgb: string) => '#' + (rgb.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')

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

// announceError={false}, for a form whose error summary is read out on submit: the error still marks the input invalid
// and describes it, but it is not a second alert.
export const QuietError: Story = {
  tags: ['!dev', '!autodocs'],
  args: { error: 'Enter an email like name@domain.com', defaultValue: 'mira@', announceError: false },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Email' })
    await expect(input).toBeInvalid()
    await expect(input).toHaveAccessibleDescription('We send the receipt here. Enter an email like name@domain.com')
    await expect(canvas.queryByRole('alert')).toBeNull()
  },
}

// A consumer's aria-describedby is added to the hint and error ids, not swapped for them.
export const DescribedByMerged: Story = {
  tags: ['!dev', '!autodocs'],
  args: { error: 'Enter an email like name@domain.com', defaultValue: 'mira@' },
  render: (args) => (
    <>
      <TextField {...args} label="Email" aria-describedby="extra" />
      <p id="extra">Sent to your work account.</p>
    </>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Email' })
    await expect(input).toBeInvalid()
    await expect(input).toHaveAccessibleDescription('We send the receipt here. Enter an email like name@domain.com Sent to your work account.')
  },
}

// An aria-invalid from the consumer cannot undo the error: with an error the input is always invalid.
export const AriaInvalidWins: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <>
      <TextField label="Forced" error="Enter an email like name@domain.com" aria-invalid="false" />
      <TextField label="Plain" aria-invalid="true" />
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Forced' })).toBeInvalid()
    await expect(canvas.getByRole('textbox', { name: 'Plain' })).toHaveAttribute('aria-invalid', 'true')
  },
}

// A ref reaches the input itself, not the wrapper: consumers can focus or measure the field.
const refSeen = fn()
export const RefReachesInput: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => <TextField label="Email" ref={refSeen} />,
  play: async () => {
    await expect(refSeen).toHaveBeenCalledWith(expect.any(HTMLInputElement))
  },
}

// Showing an error moves nothing: the field is as tall with an error as without.
export const ErrorKeepsLayout: Story = {
  tags: ['!dev', '!autodocs'],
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

// A long word with no spaces wraps inside a narrow field instead of widening the page.
const LONG = 'Abcdefghij'.repeat(6)
export const LongText: Story = {
  args: { label: LONG, hint: LONG, error: LONG, defaultValue: 'mira@' },
  render: (args) => (
    <div data-testid="narrow" style={{ width: 240 }}>
      <TextField {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByTestId('narrow')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

// Reachable with Tab, typing works, and onChange hears every key.
export const Typing: Story = {
  tags: ['!dev', '!autodocs'],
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

// requiredLabel replaces "(required)" in the accessible name, for another language or wording.
export const RequiredLabel: Story = {
  tags: ['!dev', '!autodocs'],
  args: { required: true, requiredLabel: '(mandatory)' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Email (mandatory)' })).toBeRequired()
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

// Placeholder text must reach 4.5:1 on the field, and opacity must stay 1 so nothing dims it.
export const Placeholder: Story = {
  tags: ['!dev', '!autodocs'],
  args: { placeholder: 'name@domain.com' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Email' })
    const placeholder = getComputedStyle(input, '::placeholder')
    await expect(placeholder.opacity).toBe('1')
    await expect(contrastRatio(toHex(placeholder.color), toHex(getComputedStyle(input).backgroundColor))).toBeGreaterThanOrEqual(4.5)
  },
}

// The same states in the dark theme, so the axe gate checks contrast in both.
export const Filled: Story = { args: { defaultValue: 'mira@example.com' } }

export const DefaultDark: Story = { tags: ['!dev', '!autodocs'], globals: { theme: 'dark' } }

export const FilledDark: Story = { args: { defaultValue: 'mira@example.com' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const WithErrorDark: Story = {
  tags: ['!dev', '!autodocs'],
  args: { error: 'Enter an email like name@domain.com', defaultValue: 'mira@' },
  globals: { theme: 'dark' },
}

export const DescribedByMergedDark: Story = { ...DescribedByMerged, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const LongTextDark: Story = { ...LongText, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const RequiredLabelDark: Story = { ...RequiredLabel, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const PlaceholderDark: Story = { ...Placeholder, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const DisabledDark: Story = { args: { disabled: true }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
