import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { Checkbox } from './Checkbox'

const label = 'Send me release notes'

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

// Same states in both themes, so the axe gate checks the box and label in light and dark.
export const Checked: Story = { args: { defaultChecked: true } }

export const DefaultDark: Story = { globals: { theme: 'dark' } }

export const CheckedDark: Story = { args: { defaultChecked: true }, globals: { theme: 'dark' } }
