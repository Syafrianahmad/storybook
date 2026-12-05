import { useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor } from 'storybook/test'
import { Dialog } from '../Dialog/Dialog'
import { MenuButton } from './MenuButton'
import type { MenuButtonProps } from './MenuButton'

const items = [
  { id: 'duplicate', label: 'Duplicate' },
  { id: 'rename', label: 'Rename' },
  { id: 'archive', label: 'Archive' },
]

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/MenuButton',
  component: MenuButton,
  tags: ['autodocs'],
  args: { children: 'Actions', items, onSelect: fn() },
} satisfies Meta<typeof MenuButton>

export default meta
type Story = StoryObj<typeof meta>

// A button after the menu, so Tab and a click outside have somewhere to go. Only the stories that need it show it,
// so the examples start on "Actions".
const withNext: Story['render'] = (args) => (
  <>
    <MenuButton {...args} />
    <button type="button">Next</button>
  </>
)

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
  tags: ['!dev', '!autodocs'],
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
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas }) => {
    await userEvent.tab()
    await userEvent.keyboard('{ArrowUp}')
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Archive' })).toHaveFocus())
    await expect(canvas.getByRole('button', { name: 'Actions' })).toHaveAttribute('aria-expanded', 'true')
  },
}

// Choosing an item reports its id, closes the menu and gives focus back to the trigger.
export const Choose: Story = {
  tags: ['!dev', '!autodocs'],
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
  tags: ['!dev', '!autodocs'],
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
  tags: ['!dev', '!autodocs'],
  render: withNext,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await canvas.findByRole('menu')
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
    await expect(canvas.getByRole('button', { name: 'Next' })).toHaveFocus()
  },
}

// Open in both themes, so the axe gate checks the menu itself in light and dark.
export const OpenLight: Story = {
  tags: ['!dev', '!autodocs'],
  render: withNext,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await canvas.findByRole('menu')
  },
}

export const OpenDark: Story = {
  tags: ['!dev', '!autodocs'],
  render: withNext,
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await canvas.findByRole('menu')
  },
}

// Escape in a menu inside a dialog closes the menu and leaves the dialog open.
function MenuInDialogDemo(args: MenuButtonProps) {
  const [open, setOpen] = useState(true)
  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Document">
      <MenuButton {...args} />
    </Dialog>
  )
}

// Opens a modal on render, which would cover the whole Docs page: a test only, out of the sidebar and Docs.
export const MenuInDialog: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <MenuInDialogDemo {...args} />,
  play: async ({ canvas, canvasElement }) => {
    const dialog = canvasElement.querySelector('dialog')
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await canvas.findByRole('menu')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
    await expect(dialog?.open).toBe(true)
  },
}

// Items that arrive while the menu is open must not move focus. The window event stands in for a data update.
function GrowingMenu(args: MenuButtonProps) {
  const [items, setItems] = useState(args.items)
  useEffect(() => {
    const grow = () => setItems((current) => [...current, { id: 'share', label: 'Share' }])
    window.addEventListener('grow-items', grow)
    return () => window.removeEventListener('grow-items', grow)
  }, [])
  return <MenuButton {...args} items={items} />
}

export const ItemsGrowKeepsFocus: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <GrowingMenu {...args} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await userEvent.keyboard('{ArrowDown}')
    await expect(canvas.getByRole('menuitem', { name: 'Rename' })).toHaveFocus()
    window.dispatchEvent(new Event('grow-items'))
    await waitFor(() => expect(canvas.getAllByRole('menuitem')).toHaveLength(4))
    // The focus effect runs after React commits the new items; let it settle before checking focus.
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(canvas.getByRole('menuitem', { name: 'Rename' })).toHaveFocus()
  },
}

// Items arrive and leave through a window event, so a play function can change them while the menu is on screen.
function ChangingItems(args: MenuButtonProps) {
  const [items, setItems] = useState(args.items)
  useEffect(() => {
    const change = (event: Event) => setItems((event as CustomEvent<MenuButtonProps['items']>).detail)
    window.addEventListener('set-items', change)
    return () => window.removeEventListener('set-items', change)
  }, [])
  return <MenuButton {...args} items={items} />
}

// Items that empty and then fill again must not bring the menu back by themselves, and must not take focus.
export const EmptyThenRefillStaysClosed: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <ChangingItems {...args} />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    await canvas.findByRole('menuitem', { name: 'Duplicate' })
    window.dispatchEvent(new CustomEvent('set-items', { detail: [] }))
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
    window.dispatchEvent(new CustomEvent('set-items', { detail: items }))
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(canvas.queryByRole('menu')).toBeNull()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  },
}

// Items that empty while the trigger has focus leave focus on the trigger, not on the page.
export const EmptiedKeepsFocus: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <ChangingItems {...args} />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    window.dispatchEvent(new CustomEvent('set-items', { detail: [] }))
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(trigger).toHaveFocus()
    await expect(trigger).toHaveAttribute('aria-disabled', 'true')
  },
}

// Items that empty while an item has focus close the menu, and focus goes back to the trigger, not the page.
export const EmptiedWhileOpenReturnsFocus: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <ChangingItems {...args} />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus())
    window.dispatchEvent(new CustomEvent('set-items', { detail: [] }))
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(trigger).toHaveFocus()
  },
}

// Items that shrink while the last item has focus move focus to the new last item, still inside the menu:
// arrows keep working, and Escape returns focus to the trigger.
export const ItemsShrinkKeepsFocusInMenu: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <ChangingItems {...args} />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    await userEvent.keyboard('{End}')
    await expect(canvas.getByRole('menuitem', { name: 'Archive' })).toHaveFocus()
    window.dispatchEvent(new CustomEvent('set-items', { detail: items.slice(0, 2) }))
    await waitFor(() => expect(canvas.getAllByRole('menuitem')).toHaveLength(2))
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(canvas.getByRole('menuitem', { name: 'Rename' })).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}

// With no items the trigger ignores ArrowUp and ArrowDown. ArrowUp must not leave a "last item" flag behind:
// a later click opens on the first item.
export const EmptyIgnoresOpenKeys: Story = {
  tags: ['!dev', '!autodocs'],
  args: { items: [] },
  render: (args) => <ChangingItems {...args} />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}{ArrowUp}') // ArrowUp last: it is the key that would leave the flag set
    await expect(canvas.queryByRole('menu')).toBeNull()
    window.dispatchEvent(new CustomEvent('set-items', { detail: items }))
    await waitFor(() => expect(trigger).not.toHaveAttribute('aria-disabled'))
    await userEvent.click(trigger)
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus())
  },
}

// Without items there is nothing to open: no empty menu, and the trigger does not claim to be expanded.
export const NoItems: Story = {
  render: withNext,
  args: { items: [] },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(canvas.queryByRole('menu')).toBeNull()
  },
}

export const NoItemsDark: Story = { ...NoItems, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Long labels must wrap, not push the menu off a 320 px screen. Width at 320 px is checked by check:browser (reflow), not here.
export const LongLabels: Story = {
  args: { children: 'A'.repeat(60), items: [{ id: 'long', label: 'B'.repeat(60) }] },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'A'.repeat(60) }))
    await canvas.findByRole('menuitem', { name: 'B'.repeat(60) })
  },
}

export const LongLabelsDark: Story = { ...LongLabels, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A trigger at the right edge of the page: the menu lines up with the trigger's end instead, so it stays on screen.
// check:browser opens it at 320 px with normal and 200% text.
export const AtRightEdge: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <MenuButton {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    const box = (await canvas.findByRole('menu')).getBoundingClientRect()
    await expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth)
    await expect(box.left).toBeGreaterThanOrEqual(0)
  },
}

// The menu box, padding and border included, never wider than the screen less the 2rem gutter in its max-width.
// A label longer than any screen makes the cap apply at every viewport width the test browser has.
export const WidthCapsAtScreen: Story = {
  tags: ['!dev', '!autodocs'],
  args: { children: 'A'.repeat(60), items: [{ id: 'long', label: 'B'.repeat(300) }] },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'A'.repeat(60) }))
    const menu = await canvas.findByRole('menu')
    await expect(menu.getBoundingClientRect().width).toBeLessThanOrEqual(window.innerWidth - 32)
  },
}
