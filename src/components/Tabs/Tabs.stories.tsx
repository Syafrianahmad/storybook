import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { Tabs } from './Tabs'

const items = [
  { id: 'overview', label: 'Overview', content: 'Tabs split one page into views that share a purpose.' },
  { id: 'keyboard', label: 'Keyboard', content: 'Arrow keys move between tabs.' },
  { id: 'screen-reader', label: 'Screen reader', content: 'Each tab announces its position.' },
]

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
  },
}

// One tab stop: Tab enters on the selected tab, the next Tab goes to the panel, Shift+Tab comes back.
export const OneTabStop: Story = {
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

// Selection follows focus. Arrow keys wrap at both ends, Home and End jump to the ends, a click selects.
export const Navigation: Story = {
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

// Same states in both themes, so the axe gate checks contrast in light and dark.
export const SecondSelected: Story = { args: { defaultValue: 'keyboard' } }

export const DefaultDark: Story = { globals: { theme: 'dark' } }

export const SecondSelectedDark: Story = { args: { defaultValue: 'keyboard' }, globals: { theme: 'dark' } }
