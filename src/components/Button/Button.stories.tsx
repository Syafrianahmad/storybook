import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { Button } from './Button'

const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  args: { children: 'Simpan', onClick: fn() },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

// Keyboard contract: reachable with Tab, activated by both Enter and Space.
const keyboardContract: Story['play'] = async ({ args, canvas }) => {
  await userEvent.tab()
  await expect(canvas.getByRole('button', { name: 'Simpan' })).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await userEvent.keyboard(' ')
  await expect(args.onClick).toHaveBeenCalledTimes(2)
}

export const Primary: Story = {}

export const Secondary: Story = { args: { variant: 'secondary' }, play: keyboardContract }

export const Danger: Story = { args: { variant: 'danger' }, play: keyboardContract }

export const Large: Story = { args: { size: 'lg' }, play: keyboardContract }

export const Keyboard: Story = { play: keyboardContract }

// A disabled button is skipped by Tab and never fires.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Simpan' })).not.toHaveFocus()
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// Loading keeps focus on the button (a keyboard user does not lose their place) but ignores activation.
export const Loading: Story = {
  args: { loading: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole('button', { name: 'Simpan' })
    await expect(button).toHaveAttribute('aria-busy', 'true')
    await userEvent.tab()
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await userEvent.click(button)
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// A loading submit button must not submit its form.
export const LoadingInForm: Story = {
  args: { loading: true, type: 'submit' },
  render: (args) => (
    <form>
      <Button {...args} />
    </form>
  ),
  play: async ({ canvas, canvasElement }) => {
    const submitted = fn()
    canvasElement.querySelector('form')?.addEventListener('submit', (event) => {
      event.preventDefault()
      submitted()
    })
    await userEvent.click(canvas.getByRole('button', { name: 'Simpan' }))
    await expect(submitted).not.toHaveBeenCalled()
  },
}

// Same stories in the dark theme, so the axe gate checks contrast in both.
export const PrimaryDark: Story = { globals: { theme: 'dark' } }

export const SecondaryDark: Story = { args: { variant: 'secondary' }, globals: { theme: 'dark' } }

export const DangerDark: Story = { args: { variant: 'danger' }, globals: { theme: 'dark' } }
