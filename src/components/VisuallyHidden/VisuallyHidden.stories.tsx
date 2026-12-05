import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent } from 'storybook/test'
import { Button } from '../Button/Button'
import { VisuallyHidden } from './VisuallyHidden'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them.
const meta = {
  title: 'Components/VisuallyHidden',
  component: VisuallyHidden,
  tags: ['autodocs'],
  args: { children: 'Delete row' },
} satisfies Meta<typeof VisuallyHidden>

export default meta
type Story = StoryObj<typeof meta>

// The box is 1px, clipped to nothing, still in the accessibility tree (not display: none, not visibility: hidden).
const expectHidden = async (element: Element) => {
  const style = getComputedStyle(element)
  const box = element.getBoundingClientRect()
  await expect(box.width).toBeLessThanOrEqual(1)
  await expect(box.height).toBeLessThanOrEqual(1)
  await expect(style.clipPath).toBe('inset(50%)')
  await expect(style.overflow).toBe('hidden')
  await expect(style.display).not.toBe('none')
  await expect(style.visibility).toBe('visible')
}

const TrashIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
)

// An icon-only button: the icon is aria-hidden, and the hidden text is the button's name.
export const Default: Story = {
  render: (args) => (
    <Button variant="secondary">
      <TrashIcon />
      <VisuallyHidden {...args} />
    </Button>
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Delete row' })
    await expect(button).toBeVisible()
    await expectHidden(canvas.getByText('Delete row'))
    // The hidden text is not a tab stop of its own: Tab goes to the button.
    await userEvent.tab()
    await expect(button).toHaveFocus()
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The class does the same for an element that is not a span: here a heading that names a region nobody needs to see named.
export const AsClass: Story = {
  render: () => (
    <section aria-labelledby="vh-heading">
      <h2 id="vh-heading" className="visually-hidden">
        Release notes
      </h2>
      <p>Version 2.0 adds three components.</p>
    </section>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Release notes' })).toBeInTheDocument()
    await expect(canvas.getByRole('region', { name: 'Release notes' })).toBeInTheDocument()
    await expectHidden(canvas.getByRole('heading', { level: 2 }))
  },
}

export const AsClassDark: Story = { ...AsClass, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A long hidden text stays one 1px box: it never widens the page (the reflow check measures this story at 320 px).
export const LongText: Story = {
  tags: ['!dev', '!autodocs'],
  args: { children: 'A very long description that nobody sees and every screen reader reads, word by word, from start to end' },
  play: async ({ canvasElement, args }) => {
    const element = canvasElement.querySelector('.visually-hidden')!
    await expectHidden(element)
    await expect(element).toHaveTextContent(String(args.children))
    await expect(canvasElement.ownerDocument.documentElement.scrollWidth).toBeLessThanOrEqual(canvasElement.ownerDocument.documentElement.clientWidth)
  },
}

// ref, className and native attributes reach the span.
let spanRef: HTMLSpanElement | null = null
export const ForwardsRefAndAttributes: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <VisuallyHidden {...args} id="hidden-name" lang="en" className="extra" ref={(element) => { spanRef = element }} />
  ),
  play: async ({ canvas }) => {
    const span = canvas.getByText('Delete row')
    await expect(spanRef).toBe(span)
    await expect(span.tagName).toBe('SPAN')
    await expect(span).toHaveClass('visually-hidden', 'extra')
    await expect(span).toHaveAttribute('id', 'hidden-name')
    await expect(span).toHaveAttribute('lang', 'en')
  },
}
