import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { RadioGroup } from './RadioGroup'

const items = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'Text message' },
  { value: 'none', label: 'No notifications' },
]

const meta = {
  title: 'Components/RadioGroup',
  component: RadioGroup,
  tags: ['autodocs'],
  args: { label: 'How should we contact you?', items },
} satisfies Meta<typeof RadioGroup>

export default meta
type Story = StoryObj<typeof meta>

// Roles and names: a group named by its legend, one radio per choice, nothing chosen by default.
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'How should we contact you?' })).toBeVisible()
    await expect(canvas.getAllByRole('radio')).toHaveLength(3)
    await expect(canvas.getByRole('radio', { name: 'Email' })).not.toBeChecked()
  },
}

// The group is one tab stop. Arrow keys move and choose, as native radios do; a click chooses too.
export const Keyboard: Story = {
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
  args: { value: 'email', onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Text message' }))
    await expect(args.onChange).toHaveBeenLastCalledWith('sms')
    await expect(canvas.getByRole('radio', { name: 'Email' })).toBeChecked()
    await expect(canvas.getByRole('radio', { name: 'Text message' })).not.toBeChecked()
  },
}

// Same states in both themes, so the axe gate checks the group in light and dark.
export const SecondChecked: Story = { args: { defaultValue: 'sms' } }

export const DefaultDark: Story = { globals: { theme: 'dark' } }

export const SecondCheckedDark: Story = { args: { defaultValue: 'sms' }, globals: { theme: 'dark' } }
