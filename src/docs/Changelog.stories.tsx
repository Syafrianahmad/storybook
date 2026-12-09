import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { Changelog } from './Changelog'

// The content of the Changelog docs page (Changelog.mdx embeds this story). A story, so the Theme and Palette toolbars
// apply and npm test runs axe on it. Hidden from the sidebar: the MDX page is the entry people open.
const meta = {
  title: 'Internal/Changelog',
  component: Changelog,
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Changelog>

export default meta
type Story = StoryObj<typeof meta>

export const Page: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Changelog' })).toBeVisible()
    const list = within(canvas.getByRole('list'))
    const items = list.getAllByRole('listitem')
    await expect(items.length).toBeGreaterThan(0)
    // Breaking changes come first: no Breaking badge sits after a Feature or a Fix.
    const kinds = items.map((item) => within(item).getByText(/^(Breaking|Feature|Fix)$/).textContent)
    await expect(kinds).toEqual([...kinds].sort((a, b) => ['Breaking', 'Feature', 'Fix'].indexOf(a!) - ['Breaking', 'Feature', 'Fix'].indexOf(b!)))
    // Each entry names the changeset file it came from.
    await expect(items.every((item) => /\.md$/.test(within(item).getByText(/\.md$/).textContent ?? ''))).toBe(true)
  },
}

export const PageDark: Story = { ...Page, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
