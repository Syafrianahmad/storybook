import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor } from 'storybook/test'
import { MenuButton } from './MenuButton'

const items = [
  { id: 'duplicate', label: 'Duplicate' },
  { id: 'rename', label: 'Rename' },
  { id: 'archive', label: 'Archive' },
]

// A button after the menu, so Tab and a click outside have somewhere to go.
const meta = {
  title: 'Components/MenuButton',
  component: MenuButton,
  tags: ['autodocs'],
  args: { children: 'Actions', items, onSelect: fn() },
  render: (args) => (
    <>
      <MenuButton {...args} />
      <button type="button">Next</button>
    </>
  ),
} satisfies Meta<typeof MenuButton>

export default meta
type Story = StoryObj<typeof meta>

// Roles and names: a button that says it opens a menu, and a menu named by that button.
export const Default: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(canvas.queryByRole('menu')).toBeNull()

    await userEvent.click(trigger)
    await canvas.findByRole('menu', { name: 'Actions' })
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(canvas.getAllByRole('menuitem')).toHaveLength(3)
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus())
  },
}

// Keyboard: ArrowDown on the trigger opens the menu on its first item. Arrows, Home and End move between items
// and wrap at the ends. Escape closes it and gives focus back to the trigger.
export const Keyboard: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}')
    await expect(canvas.getByRole('menuitem', { name: 'Rename' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(canvas.getByRole('menuitem', { name: 'Archive' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus() // wrapped forward
    await userEvent.keyboard('{ArrowUp}')
    await expect(canvas.getByRole('menuitem', { name: 'Archive' })).toHaveFocus() // wrapped backward
    await userEvent.keyboard('{Home}')
    await expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
    await expect(trigger).toHaveFocus()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  },
}

// ArrowUp on the trigger opens the menu on its last item, as the menu button pattern asks.
export const ArrowUpOpens: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab()
    await userEvent.keyboard('{ArrowUp}')
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Archive' })).toHaveFocus())
    await expect(canvas.getByRole('button', { name: 'Actions' })).toHaveAttribute('aria-expanded', 'true')
  },
}

// Choosing an item reports its id, closes the menu and gives focus back to the trigger.
export const Choose: Story = {
  play: async ({ args, canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Rename' }))
    await expect(args.onSelect).toHaveBeenCalledWith('rename')
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}

// Tab leaves the menu and closes it without choosing anything. Where focus lands after Tab is checked by
// check:browser: user-event moves focus from the removed item, so it cannot show that step.
export const TabCloses: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await canvas.findByRole('menu')
    await userEvent.tab()
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
    await expect(canvas.getByRole('button', { name: 'Actions' })).toHaveAttribute('aria-expanded', 'false')
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// A press outside the menu closes it.
export const ClickOutsideCloses: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await canvas.findByRole('menu')
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
  },
}

// Open in both themes, so the axe gate checks the menu itself in light and dark.
export const OpenLight: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await canvas.findByRole('menu')
  },
}

export const OpenDark: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await canvas.findByRole('menu')
  },
}
