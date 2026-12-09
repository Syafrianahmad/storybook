import { useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor } from 'storybook/test'
import { Tabs } from './Tabs'
import type { TabItem, TabsProps } from './Tabs'

const items = [
  { id: 'overview', label: 'Overview', content: 'Tabs split one page into views that share a purpose.' },
  { id: 'keyboard', label: 'Keyboard', content: 'Arrow keys move between tabs.' },
  { id: 'screen-reader', label: 'Screen reader', content: 'Each tab announces its position.' },
]

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/Tabs',
  component: Tabs,
  tags: ['autodocs'],
  args: { label: 'About Tabs', items },
} satisfies Meta<typeof Tabs>

export default meta
type Story = StoryObj<typeof meta>

// Roles and names: a named tab list, tabs that control panels, and a panel named by its tab.
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tablist', { name: 'About Tabs' })).toBeVisible()
    const tabs = canvas.getAllByRole('tab')
    await expect(tabs).toHaveLength(3)
    await expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    await expect(tabs[1]).toHaveAttribute('aria-selected', 'false')
    const panel = canvas.getByRole('tabpanel')
    await expect(panel).toHaveAccessibleName('Overview')
    await expect(panel).toHaveTextContent('Tabs split one page into views')
    await expect(tabs[0]).toHaveAttribute('aria-controls', panel.id)
    // The list scrolls sideways only: a tab 1px taller than the list once gave it a vertical scrollbar.
    const list = canvas.getByRole('tablist')
    await expect(list.scrollHeight).toBeLessThanOrEqual(list.clientHeight)
  },
}

// One tab stop: Tab enters on the selected tab, the next Tab goes to the panel, Shift+Tab comes back.
export const OneTabStop: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas }) => {
    const tabs = canvas.getAllByRole('tab')
    await userEvent.tab()
    await expect(tabs[0]).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('tabpanel')).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(tabs[0]).toHaveFocus()
  },
}

// A panel that holds a control is not a tab stop itself: Tab from the tab goes straight to the control, as the
// WAI-ARIA tabs pattern asks. A panel of text keeps tabindex 0 (OneTabStop), so it can still be reached and scrolled.
export const PanelWithControl: Story = {
  tags: ['!dev', '!autodocs'],
  args: {
    items: [
      { id: 'invite', label: 'Invite', content: <button type="button">Send invite</button> },
      { id: 'about', label: 'About', content: 'Invites expire after 7 days.' },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tabpanel')).not.toHaveAttribute('tabindex')
    await userEvent.tab()
    await expect(canvas.getByRole('tab', { name: 'Invite' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Send invite' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('tabpanel')).toHaveAttribute('tabindex', '0')
  },
}

// Selection follows focus. Arrow keys wrap at both ends, Home and End jump to the ends, a click selects.
export const Navigation: Story = {
  tags: ['!dev', '!autodocs'],
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    const selectedName = () => canvas.getByRole('tabpanel')
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('tab', { name: 'Keyboard' })).toHaveFocus()
    await expect(canvas.getByRole('tab', { name: 'Keyboard' })).toHaveAttribute('aria-selected', 'true')
    await expect(selectedName()).toHaveAccessibleName('Keyboard')

    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await expect(canvas.getByRole('tab', { name: 'Overview' })).toHaveFocus() // wrapped past the last tab

    await userEvent.keyboard('{ArrowLeft}')
    await expect(canvas.getByRole('tab', { name: 'Screen reader' })).toHaveFocus() // wrapped before the first

    await userEvent.keyboard('{Home}')
    await expect(canvas.getByRole('tab', { name: 'Overview' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(canvas.getByRole('tab', { name: 'Screen reader' })).toHaveFocus()
    await expect(selectedName()).toHaveAccessibleName('Screen reader')

    await userEvent.click(canvas.getByRole('tab', { name: 'Keyboard' }))
    await expect(selectedName()).toHaveAccessibleName('Keyboard')
    await expect(args.onChange).toHaveBeenLastCalledWith('keyboard')
  },
}

// A list wider than its box scrolls, fades the edge where more tabs wait and puts a chevron there. 340px holds two tabs but not all three;
// a box that cannot hold two side by side wraps them instead (WrapsWhenTwoDoNotFit).
export const OverflowHint: Story = {
  render: (args) => (
    <div style={{ width: 340, maxWidth: '100%' }}>
      <Tabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('tablist')
    const mask = () => getComputedStyle(list).maskImage
    // A chevron on the edge with more tabs (::after at the end, ::before at the start); 'none' where there are none.
    const chevron = (side: '::before' | '::after') => getComputedStyle(list.parentElement!, side).content
    const right = /to right|90deg/ // Chromium may serialise "to right" as 90deg
    const left = /to left|270deg/
    await waitFor(() => expect(mask()).toMatch(right)) // more tabs to the right
    await expect(mask()).not.toMatch(left)
    await expect(chevron('::after')).not.toBe('none')
    await expect(chevron('::before')).toBe('none')
    await userEvent.tab()
    await userEvent.keyboard('{End}')
    await waitFor(() => expect(mask()).toMatch(left)) // scrolled to the end: more tabs to the left
    await expect(mask()).not.toMatch(right)
    await expect(chevron('::before')).not.toBe('none')
    await expect(chevron('::after')).toBe('none')
  },
}

// A box too narrow for two tabs side by side (a phone with large text) wraps the tabs onto more rows: nothing scrolls,
// every tab stays on screen, the arrow keys still move in DOM order, and the underline follows the selected tab.
export const WrapsWhenTwoDoNotFit: Story = {
  render: (args) => (
    <div style={{ width: 200 }}>
      <Tabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('tablist')
    await waitFor(() => expect(list).toHaveAttribute('data-wrap'))
    await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth)
    await expect(getComputedStyle(list).maskImage).toBe('none')
    const box = list.getBoundingClientRect()
    for (const tab of canvas.getAllByRole('tab')) {
      const { left, right } = tab.getBoundingClientRect()
      await expect(left >= box.left - 1 && right <= box.right + 1).toBe(true)
    }
    await userEvent.tab()
    await userEvent.keyboard('{End}')
    const last = canvas.getByRole('tab', { name: 'Screen reader' })
    await expect(last).toHaveFocus()
    await expect(last).toHaveAttribute('aria-selected', 'true')
    // The bar's place is set from the selected tab: its left edge, and the top of its bottom border.
    await waitFor(() => expect(list.style.getPropertyValue('--tabs-x')).toBe(`${last.offsetLeft}px`))
    await expect(list.style.getPropertyValue('--tabs-y')).toBe(`${last.offsetTop + last.clientTop + last.clientHeight}px`)
    await userEvent.keyboard('{Home}')
    await expect(canvas.getByRole('tab', { name: 'Overview' })).toHaveFocus()
  },
}

export const WrapsWhenTwoDoNotFitDark: Story = { ...WrapsWhenTwoDoNotFit, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// When every tab fits there is nothing to hint at.
export const NoHintWhenTabsFit: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <div style={{ maxWidth: 800 }}>
      <Tabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('tablist')
    await expect(getComputedStyle(list).maskImage).toBe('none')
    await expect(getComputedStyle(list.parentElement!, '::after').content).toBe('none')
  },
}

// With `value` the app owns the selection: a click asks through onChange, and the tab moves only when value changes.
export const Controlled: Story = {
  tags: ['!dev', '!autodocs'],
  args: { value: 'overview', onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Keyboard' }))
    await expect(args.onChange).toHaveBeenLastCalledWith('keyboard')
    await expect(canvas.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
    await expect(canvas.getByRole('tabpanel')).toHaveAccessibleName('Overview')
  },
}

// The app answers onChange by setting value, so the selection follows it.
function AppControlledTabs(args: TabsProps) {
  const [value, setValue] = useState('overview')
  return (
    <Tabs
      {...args}
      value={value}
      onChange={(id) => {
        setValue(id)
        args.onChange?.(id)
      }}
    />
  )
}

export const ControlledByApp: Story = {
  tags: ['!dev', '!autodocs'],
  args: { onChange: fn() },
  render: (args) => <AppControlledTabs {...args} />,
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Keyboard' }))
    await expect(canvas.getByRole('tabpanel')).toHaveAccessibleName('Keyboard')
    await expect(args.onChange).toHaveBeenLastCalledWith('keyboard')
  },
}

// Items that arrive after the first render (fetched data) must still give the list one tab stop.
function LateItemsTabs(args: TabsProps) {
  const [items, setItems] = useState<TabItem[]>([])
  useEffect(() => {
    const timer = setTimeout(() => setItems(args.items), 50)
    return () => clearTimeout(timer)
  }, [args.items])
  return <Tabs {...args} items={items} />
}

export const ItemsArriveLater: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <LateItemsTabs {...args} />,
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getAllByRole('tab')).toHaveLength(3))
    await userEvent.tab()
    await expect(canvas.getByRole('tab', { name: 'Overview' })).toHaveFocus()
  },
}

// A value that matches no item must not leave the list without a tab stop: the first tab takes over.
export const UnknownValue: Story = {
  tags: ['!dev', '!autodocs'],
  args: { value: 'missing' },
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('tab', { name: 'Overview' })).toHaveFocus()
  },
}

const manyItems: TabItem[] = Array.from({ length: 10 }, (_, i) => ({ id: `tab-${i + 1}`, label: `Tab ${i + 1}`, content: `Panel ${i + 1}` }))

// Tabs that arrive one at a time overflow the box; the fade must follow them, not stay as it was at mount.
function GrowingTabs(args: TabsProps) {
  const [count, setCount] = useState(1)
  useEffect(() => {
    if (count >= manyItems.length) return
    const timer = setTimeout(() => setCount((current) => current + 1), 30)
    return () => clearTimeout(timer)
  }, [count])
  return <Tabs {...args} items={manyItems.slice(0, count)} />
}

export const FadeWhenItemsGrow: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <div style={{ width: 220 }}>
      <GrowingTabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getAllByRole('tab')).toHaveLength(manyItems.length))
    await waitFor(() => expect(getComputedStyle(canvas.getByRole('tablist')).maskImage).toMatch(/to right|90deg/))
  },
}

export const FadeWhenItemsGrowDark: Story = { ...FadeWhenItemsGrow, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The selected tab starts off screen: the list scrolls to it, and the page does not move.
export const SelectedOffScreen: Story = {
  tags: ['!dev', '!autodocs'],
  args: { items: manyItems, defaultValue: 'tab-10' },
  render: (args) => (
    <div>
      <div style={{ height: 3000 }} />
      <div style={{ width: 220 }}>
        <Tabs {...args} />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    await waitFor(() => {
      const box = canvas.getByRole('tablist').getBoundingClientRect()
      const rect = canvas.getByRole('tab', { name: 'Tab 10' }).getBoundingClientRect()
      expect(rect.left >= box.left && rect.right <= box.right).toBe(true)
    })
    await expect(window.scrollY).toBe(0)
  },
}

export const SelectedOffScreenDark: Story = { ...SelectedOffScreen, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A panel word wider than the panel wraps inside it, so the panel and the page do not widen.
export const LongPanel: Story = {
  tags: ['!dev', '!autodocs'],
  args: { items: [{ id: 'long', label: 'Panjang', content: 'Analytics'.repeat(7) }] },
  render: (args) => (
    <div style={{ width: 220 }}>
      <Tabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const panel = canvas.getByRole('tabpanel')
    await expect(panel.scrollWidth <= panel.clientWidth).toBe(true)
  },
}

// The same long word in a Tabs panel that sits in a flex row beside a sidebar, with no min-width on Tabs. The Tabs must
// shrink to the row, or the page grows wider than the screen. Also checked by the reflow check at 320 px.
export const LongPanelInFlexRow: Story = {
  tags: ['!dev', '!autodocs'],
  args: { items: [{ id: 'long', label: 'Panjang', content: 'Analytics'.repeat(7) }] },
  render: (args) => (
    <div style={{ width: 300, display: 'flex' }}>
      <div style={{ width: 80 }}>Menu</div>
      <Tabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const row = canvas.getByText('Menu').parentElement!
    const panel = canvas.getByRole('tabpanel')
    await expect(panel.getBoundingClientRect().right <= row.getBoundingClientRect().right).toBe(true)
  },
}

// Same states in both themes, so the axe gate checks contrast in light and dark.
export const SecondSelected: Story = { tags: ['!dev', '!autodocs'], args: { defaultValue: 'keyboard' } }

export const DefaultDark: Story = { tags: ['!dev', '!autodocs'], globals: { theme: 'dark' } }

export const SecondSelectedDark: Story = { args: { defaultValue: 'keyboard' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Right-to-left text (dir="rtl" on an ancestor). Where the sliding underline is drawn on screen: the list's left edge,
// plus the bar's resolved left (the old inset-inline-start put it at the right edge here), plus its translateX, minus
// the scroll (scrollLeft is negative in right-to-left text when scrolled). Its width is the scaleX of a 1px bar.
const barBox = (list: HTMLElement) => {
  const bar = getComputedStyle(list, '::after')
  const matrix = new DOMMatrixReadOnly(bar.transform)
  const left = list.getBoundingClientRect().left + list.clientLeft + parseFloat(bar.left) + matrix.m41 - list.scrollLeft
  return { left, right: left + matrix.a }
}
const underTab = async (list: HTMLElement, tab: HTMLElement) => {
  // The bar slides over motion-enter, so wait for it to arrive.
  await waitFor(() => {
    const bar = barBox(list)
    const box = tab.getBoundingClientRect()
    expect(Math.abs(bar.left - box.left)).toBeLessThan(1.5)
    expect(Math.abs(bar.right - box.right)).toBeLessThan(1.5)
  })
}

// The tabs run from the right, the underline sits under the selected tab, and the arrows follow the screen: ArrowLeft
// goes to the next tab (on the left), ArrowRight to the previous one. Home and End keep their meaning.
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl">
      <Tabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('tablist')
    const [overview, keyboard, reader] = canvas.getAllByRole('tab')
    await expect(overview.getBoundingClientRect().left).toBeGreaterThan(keyboard.getBoundingClientRect().left)
    await underTab(list, overview)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(keyboard).toHaveFocus()
    await expect(keyboard).toHaveAttribute('aria-selected', 'true')
    await underTab(list, keyboard)
    await userEvent.keyboard('{ArrowRight}')
    await expect(overview).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(reader).toHaveFocus() // wrapped past the first
    await underTab(list, reader)
    await userEvent.keyboard('{Home}')
    await expect(overview).toHaveFocus()
  },
}

export const RightToLeftDark: Story = { ...RightToLeft, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Scrolling in right-to-left text: the end is the left edge, so the fade starts there and moves to the right edge once
// the list is scrolled to its end. The underline scrolls with its tab.
export const RightToLeftScrolling: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <div dir="rtl" style={{ width: 340, maxWidth: '100%' }}>
      <Tabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('tablist')
    const mask = () => getComputedStyle(list).maskImage
    const right = /to right|90deg/
    const left = /to left|270deg/
    await waitFor(() => expect(list).toHaveAttribute('data-more-end'))
    await expect(list).not.toHaveAttribute('data-more-start')
    await expect(mask()).toMatch(left) // more tabs to the left
    await userEvent.tab()
    await userEvent.keyboard('{End}')
    const last = canvas.getByRole('tab', { name: 'Screen reader' })
    await waitFor(() => expect(list).toHaveAttribute('data-more-start'))
    await expect(list).not.toHaveAttribute('data-more-end')
    await expect(mask()).toMatch(right) // scrolled to the end: more tabs to the right
    await expect(last.getBoundingClientRect().left).toBeGreaterThanOrEqual(list.getBoundingClientRect().left - 1)
    await underTab(list, last)
  },
}

// Wrapped in right-to-left text: rows fill from the right, and the underline still sits under the selected tab.
export const RightToLeftWrapped: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <div dir="rtl" style={{ width: 200 }}>
      <Tabs {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('tablist')
    await waitFor(() => expect(list).toHaveAttribute('data-wrap'))
    await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth)
    await userEvent.tab()
    await userEvent.keyboard('{End}')
    const last = canvas.getByRole('tab', { name: 'Screen reader' })
    await underTab(list, last)
    await userEvent.keyboard('{ArrowLeft}')
    await expect(canvas.getByRole('tab', { name: 'Overview' })).toHaveFocus() // wrapped past the last
    await underTab(list, canvas.getByRole('tab', { name: 'Overview' }))
  },
}

export const RightToLeftWrappedDark: Story = { ...RightToLeftWrapped, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
