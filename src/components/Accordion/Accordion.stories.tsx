import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent } from 'storybook/test'
import { Accordion } from './Accordion'

const items = [
  { id: 'what', title: 'What is it?', content: 'A component library, tested for keyboard use and ARIA.' },
  { id: 'keyboard', title: 'How do I use it from the keyboard?', content: 'Tab to a heading, then press Enter or Space.' },
  { id: 'theme', title: 'Does it support dark mode?', content: 'Yes. Set data-theme="dark" on any ancestor.' },
]

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/Accordion',
  component: Accordion,
  tags: ['autodocs'],
  args: { items },
} satisfies Meta<typeof Accordion>

export default meta
type Story = StoryObj<typeof meta>

// Every section starts closed: its heading is the control, and its panel is hidden until it opens.
export const Default: Story = {
  play: async ({ canvasElement, canvas }) => {
    await expect(canvas.getByText('What is it?')).toBeVisible()
    await expect(canvasElement.querySelectorAll('details[open]')).toHaveLength(0)
  },
}

// Each heading takes a Tab stop in order. A click opens one section and leaves the others closed.
export const Opening: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByText('What is it?')).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByText('How do I use it from the keyboard?')).toHaveFocus()

    await userEvent.click(canvas.getByText('What is it?'))
    await expect(canvas.getByText('What is it?').closest('details')).toHaveAttribute('open')
    await expect(canvas.getByText('Does it support dark mode?').closest('details')).not.toHaveAttribute('open')
  },
}

// Open in both themes, so the axe gate checks headings and panels in light and dark.
export const OneOpen: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText('What is it?'))
    await expect(canvas.getByText('What is it?').closest('details')).toHaveAttribute('open')
  },
}

export const DefaultDark: Story = { tags: ['!dev', '!autodocs'], globals: { theme: 'dark' } }

export const OneOpenDark: Story = {
  tags: ['!dev', '!autodocs'],
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText('What is it?'))
    await expect(canvas.getByText('What is it?').closest('details')).toHaveAttribute('open')
  },
}

// 60 letters with no space, in the heading and the panel, in a 240 px box. Opened, so the panel is measured too.
const unbroken = 'Abcdefghij'.repeat(6)

export const LongText: Story = {
  args: { items: [{ id: 'long', title: unbroken, content: unbroken }] },
  render: (args) => (
    <div data-testid="narrow" style={{ width: 240 }}>
      <Accordion {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText(unbroken, { selector: 'summary' }))
    await expect(canvas.getByText(unbroken, { selector: 'summary' }).closest('details')).toHaveAttribute('open')
    const box = canvas.getByTestId('narrow')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

export const LongTextDark: Story = { ...LongText, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
