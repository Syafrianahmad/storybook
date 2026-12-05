import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Introduction } from './Introduction'
import shots from './dashboard-shots.json'
import verifyCounts from './verify-counts.json'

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
    await expect(canvas.getByRole('link', { name: 'View components' })).toHaveAttribute('href', './?path=/docs/components-button--docs')
    // The strip holds real components, in the tab order right after the two calls to action.
    const strip = within(canvas.getByRole('region', { name: 'Live components: press Tab to try them' }))
    await userEvent.tab()
    await expect(canvas.getByRole('link', { name: 'View components' })).toHaveFocus()
    await userEvent.tab()
    await userEvent.tab()
    await expect(strip.getByRole('button', { name: 'Save changes' })).toHaveFocus()
    await expect(strip.getByRole('switch', { name: 'Email me a weekly summary' })).toBeInTheDocument()
    // The numbers are the last verify run's.
    await expect(canvas.getByText('Tests').nextElementSibling).toHaveTextContent(String(verifyCounts.tests))
    await expect(canvas.getByText('Browser checks').nextElementSibling).toHaveTextContent(String(verifyCounts.browserChecks))
    // The install section says plainly that the package is not on npm.
    await expect(canvas.getByText('Not published.')).toBeVisible()
    // The pictures' alt text says what they show, from the numbers check:intro compares with the built Dashboard.
    await expect(canvas.getAllByRole('img')[0]).toHaveAccessibleName(expect.stringContaining(shots.shown.light.activeProjects))
  },
}

export const PageDark: Story = { ...Page, globals: { theme: 'dark' } }
