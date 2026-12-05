import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { Button } from './Button'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  args: { children: 'Save changes', onClick: fn() },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

// Keyboard contract: reachable with Tab, activated by both Enter and Space.
const keyboardContract: Story['play'] = async ({ args, canvas }) => {
  await userEvent.tab()
  await expect(canvas.getByRole('button', { name: 'Save changes' })).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await userEvent.keyboard(' ')
  await expect(args.onClick).toHaveBeenCalledTimes(2)
}

export const Primary: Story = {}

export const Secondary: Story = { args: { variant: 'secondary' }, play: keyboardContract }

export const Danger: Story = { args: { variant: 'danger' }, play: keyboardContract }

export const Large: Story = { args: { size: 'lg' }, play: keyboardContract }

export const Keyboard: Story = { play: keyboardContract, tags: ['!dev', '!autodocs'] }

// A disabled button is skipped by Tab and never fires.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Save changes' })).not.toHaveFocus()
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// Loading keeps focus on the button (a keyboard user does not lose their place) but ignores activation.
export const Loading: Story = {
  args: { loading: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole('button', { name: 'Save changes' })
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
  tags: ['!dev', '!autodocs'],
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
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }))
    await expect(submitted).not.toHaveBeenCalled()
  },
}

// React 19 passes `ref` as a normal prop, so Button must hand it on to the native element.
let focusTarget: HTMLButtonElement | null = null
export const ForwardsRef: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <Button {...args} ref={(element) => { focusTarget = element }} />,
  play: async ({ canvas }) => {
    await expect(focusTarget).toBe(canvas.getByRole('button', { name: 'Save changes' }))
  },
}

// A label with no spaces must wrap, not overflow the page. The column is 320 px, or the screen if narrower.
export const LongLabel: Story = {
  tags: ['!dev', '!autodocs'],
  args: { children: 'A'.repeat(60) },
  render: (args) => (
    <div style={{ width: 'min(320px, 100%)' }}>
      <Button {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button').getBoundingClientRect().width).toBeLessThanOrEqual(320)
  },
}

// Same stories in the dark theme, so the axe gate checks contrast in both.
export const PrimaryDark: Story = { tags: ['!dev', '!autodocs'], globals: { theme: 'dark' } }

export const SecondaryDark: Story = { args: { variant: 'secondary' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const DangerDark: Story = { args: { variant: 'danger' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const LargeDark: Story = { args: { size: 'lg' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const DisabledDark: Story = { args: { disabled: true }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const LoadingDark: Story = { args: { loading: true }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const LongLabelDark: Story = { ...LongLabel, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
