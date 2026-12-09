import { useState } from 'react'
import type { ReactElement } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Button } from '../Button/Button'
import { Alert } from './Alert'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them.
const meta = {
  title: 'Components/Alert',
  component: Alert,
  tags: ['autodocs'],
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

const VARIANT_META = {
  info: { fg: '--cl-color-accent', bg: '--cl-color-accent-soft', label: 'Info' },
  success: { fg: '--cl-color-success', bg: '--cl-color-surface', label: 'Success' },
  warning: { fg: '--cl-color-on-sun', bg: '--cl-color-sun', label: 'Warning' },
  error: { fg: '--cl-color-danger', bg: '--cl-color-danger-soft', label: 'Error' },
} as const
type Variant = keyof typeof VARIANT_META

const tokenColour = (scope: Element, token: string) => {
  const probe = document.createElement('span')
  probe.style.color = `var(${token})`
  scope.append(probe)
  const value = getComputedStyle(probe).color
  probe.remove()
  return value
}

const boxOf = (element: HTMLElement) => {
  const box = element.closest('.alert')
  if (!(box instanceof HTMLElement)) throw new Error('Expected an element inside .alert')
  return box
}

// The icon is aria-hidden, the variant word is read first, and the colours are the variant's checked pair.
const expectVariant = async (box: HTMLElement, variant: Variant) => {
  const expected = VARIANT_META[variant]
  await expect(box).toHaveClass('alert', `alert--${variant}`)
  await expect(box.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  await expect(box.querySelector('.visually-hidden')).toHaveTextContent(`${expected.label}:`)
  await expect(getComputedStyle(box).color).toBe(tokenColour(box, expected.fg))
  await expect(getComputedStyle(box).backgroundColor).toBe(tokenColour(box, expected.bg))
  await expect(getComputedStyle(box).borderTopStyle).toBe('solid')
}

// The four variants, each with a title. Each differs by its icon and its read-out word as well as by colour.
export const Variants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
      <Alert variant="info" title="Maintenance on Sunday">The dashboard is read-only from 02:00 to 03:00.</Alert>
      <Alert variant="success" title="Project saved">Atlas is up to date.</Alert>
      <Alert variant="warning" title="Storage almost full">You have used 92% of your storage.</Alert>
      <Alert variant="error" title="Payment failed">Check the card number and try again.</Alert>
    </div>
  ),
  play: async ({ canvas }) => {
    await expectVariant(boxOf(canvas.getByText('Maintenance on Sunday')), 'info')
    await expectVariant(boxOf(canvas.getByText('Project saved')), 'success')
    await expectVariant(boxOf(canvas.getByText('Storage almost full')), 'warning')
    await expectVariant(boxOf(canvas.getByText('Payment failed')), 'error')
    // Four different icon shapes.
    const shapes = new Set([...canvas.getAllByRole('status')].map((region) => region.querySelector('svg')?.innerHTML))
    await expect(shapes.size).toBe(4)
    // Each status reads the variant word, the title and the message, in that order.
    await expect(canvas.getAllByRole('status')[3]).toHaveTextContent('Error: Payment failedCheck the card number and try again.')
  },
}

export const VariantsDark: Story = { ...Variants, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A polite status, empty until Save. The region is in the page before the message, so a screen reader announces it.
function SaveDemo() {
  const [saves, setSaves] = useState(0)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start', maxWidth: 520 }}>
      <Button onClick={() => setSaves((count) => count + 1)}>Save draft</Button>
      {/* A new key per save mounts a new node, so a second "Draft saved." is a change a screen reader reads again. */}
      <Alert variant="success">{saves > 0 && <span key={saves}>Draft saved.</span>}</Alert>
    </div>
  )
}

export const Status: Story = {
  render: () => <SaveDemo />,
  play: async ({ canvas }) => {
    // Before Save: the live region exists, is empty and draws no box.
    const region = canvas.getByRole('status')
    await expect(region).toHaveAttribute('aria-atomic', 'true')
    await expect(region).toBeEmptyDOMElement()
    await expect(region.getBoundingClientRect().height).toBe(0)
    await userEvent.click(canvas.getByRole('button', { name: 'Save draft' }))
    // The same node now holds the message: it was filled, not added.
    await expect(canvas.getByRole('status')).toBe(region)
    await expect(region).toHaveTextContent('Success: Draft saved.')
    await expectVariant(boxOf(within(region).getByText('Draft saved.')), 'success')
    const first = within(region).getByText('Draft saved.')
    await userEvent.click(canvas.getByRole('button', { name: 'Save draft' }))
    await expect(within(region).getByText('Draft saved.')).not.toBe(first)
  },
}

// The same demo with no play, so check:browser meets it untouched and presses the button with a real key.
export const StatusLive: Story = { tags: ['!dev', '!autodocs'], render: () => <SaveDemo /> }

export const StatusDark: Story = { ...Status, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// An assertive alert, for an error that stops the person. Also in the page, empty, before the error.
function SubmitDemo() {
  const [failed, setFailed] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start', maxWidth: 520 }}>
      <Button onClick={() => setFailed(true)}>Pay now</Button>
      <Alert role="alert" variant="error" title={failed ? 'Payment failed' : undefined}>
        {failed && 'Your card was declined. Use another card or contact your bank.'}
      </Alert>
    </div>
  )
}

export const Urgent: Story = {
  render: () => <SubmitDemo />,
  play: async ({ canvas }) => {
    const region = canvas.getByRole('alert')
    await expect(region).toBeEmptyDOMElement()
    await userEvent.click(canvas.getByRole('button', { name: 'Pay now' }))
    await expect(canvas.getByRole('alert')).toBe(region)
    await expect(region).toHaveTextContent('Error: Payment failedYour card was declined.')
    await expectVariant(boxOf(within(region).getByText('Payment failed')), 'error')
    // An alert does not take focus: the person stays where they were.
    await expect(canvas.getByRole('button', { name: 'Pay now' })).toHaveFocus()
  },
}

export const UrgentLive: Story = { tags: ['!dev', '!autodocs'], render: () => <SubmitDemo /> }

export const UrgentDark: Story = { ...Urgent, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// variantLabel translates the read-out word, or drops it when the text already says it.
export const VariantLabel: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <div style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
      <Alert variant="warning" variantLabel="Peringatan">Kuota hampir habis.</Alert>
      <Alert variant="error" variantLabel="">Error: the file is too large.</Alert>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('status')[0]).toHaveTextContent('Peringatan: Kuota hampir habis.')
    await expect(boxOf(canvas.getByText('Error: the file is too large.')).querySelector('.visually-hidden')).toBeNull()
  },
}

// A long unbroken word wraps inside the box at 320 px instead of widening the page.
const unbroken = 'Abcdefghij'.repeat(8)
export const LongText: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <div data-testid="narrow" style={{ maxWidth: 240 }}>
      <Alert variant="info" title={unbroken}>{unbroken}</Alert>
    </div>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByTestId('narrow')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

export const LongTextDark: Story = { ...LongText, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// ref, id and className reach the live region (the element that has the role), so aria-describedby can point at it.
let regionRef: HTMLDivElement | null = null
export const ForwardsRefAndAttributes: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Alert id="form-status" className="extra" data-test="yes" ref={(element) => { regionRef = element }}>
      Saved.
    </Alert>
  ),
  play: async ({ canvas }) => {
    const region = canvas.getByRole('status')
    await expect(regionRef).toBe(region)
    await expect(region).toHaveAttribute('id', 'form-status')
    await expect(region).toHaveClass('alert-region', 'extra')
    await expect(region).toHaveAttribute('data-test', 'yes')
  },
}

// Runtime callers without TypeScript: an unknown variant falls back to info, an unknown role to status, and 0 is a message.
const UnsafeAlert = Alert as unknown as (props: Record<string, unknown>) => ReactElement
export const RuntimeFallbacks: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <div style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
      <UnsafeAlert variant="toString" role="banner">Fallback</UnsafeAlert>
      <Alert>{0}</Alert>
    </div>
  ),
  play: async ({ canvas }) => {
    await expectVariant(boxOf(canvas.getByText('Fallback')), 'info')
    await expect(canvas.queryByRole('banner')).toBeNull()
    await expect(canvas.getAllByRole('status')[1]).toHaveTextContent('Info: 0')
  },
}

// In a box sized to its content (a grid cell with justify-items: start, as in a form), a short message stays beside its
// icon on one line. A wrapping flex row once measured only its widest item and put the text under the icon.
export const FitsBesideIcon: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <div style={{ display: 'grid', justifyItems: 'start', maxWidth: 520 }}>
      <Alert variant="success">Settings saved.</Alert>
    </div>
  ),
  play: async ({ canvas }) => {
    const message = canvas.getByText('Settings saved.')
    const icon = boxOf(message).querySelector('svg')!.getBoundingClientRect()
    // The text's own line boxes (the block around it also spans the floated icon): one line, beside the icon.
    const text = [...message.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!
    const range = document.createRange()
    range.selectNodeContents(text)
    const lines = [...range.getClientRects()].filter((box) => box.width > 0)
    await expect(new Set(lines.map((box) => Math.round(box.top))).size).toBe(1)
    await expect(lines[0].left).toBeGreaterThan(icon.right)
    await expect(Math.abs(lines[0].top - icon.top)).toBeLessThan(8)
  },
}
