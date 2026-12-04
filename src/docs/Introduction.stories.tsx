import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Introduction } from './Introduction'

// The content of the Introduction docs page (Introduction.mdx embeds this story). A story, so the Theme and Palette
// toolbars apply and npm test runs axe on it. Hidden from the sidebar: the MDX page is the entry people open.
const meta = {
  title: 'Internal/Introduction',
  component: Introduction,
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Introduction>

export default meta
type Story = StoryObj<typeof meta>

export const Page: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'StorybookUI' })).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', 'https://github.com/Syafrianahmad/storybook')
  },
}

export const PageDark: Story = { ...Page, globals: { theme: 'dark' } }
