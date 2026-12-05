import type { ReactElement } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent } from 'storybook/test'
import { Badge } from './Badge'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/Badge',
  component: Badge,
  tags: ['autodocs'],
  args: { children: 'Beta' },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

const VARIANT_META = {
  info: { fg: '--cl-color-accent', bg: '--cl-color-accent-soft', label: 'Info', path: 'M12 16v-4M12 8h.01' },
  success: { fg: '--cl-color-success', bg: '--cl-color-surface', label: 'Success', path: 'm9 12 2 2 4-4' },
  danger: { fg: '--cl-color-danger', bg: '--cl-color-danger-soft', label: 'Danger', path: 'M12 8v5M12 16.5v.01' },
} as const

type Variant = keyof typeof VARIANT_META

const getBadge = (element: HTMLElement) => {
  const badge = element.closest('.badge')
  if (!(badge instanceof HTMLElement)) throw new Error('Expected element inside .badge')
  return badge
}

const tokenValue = (scope: HTMLElement, property: 'color', token: string) => {
  const probe = document.createElement('span')
  probe.style[property] = `var(${token})`
  scope.append(probe)
  const value = getComputedStyle(probe)[property]
  probe.remove()
  return value
}

const svgPathD = (badge: HTMLElement) => badge.querySelector('svg path')?.getAttribute('d') ?? ''

const expectBadgeContract = async (badge: HTMLElement, variant: Variant) => {
  const expected = VARIANT_META[variant]
  const scope = badge.parentElement ?? document.body
  await expect(badge.tagName).toBe('SPAN')
  await expect(badge).not.toHaveAttribute('tabindex')
  await expect(badge).toHaveClass('badge', `badge--${variant}`)
  await expect(badge.querySelector('.badge__label')).toBeInstanceOf(HTMLSpanElement)
  await expect(badge.querySelector('.badge__vh')).toHaveTextContent(expected.label)
  await expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  await expect(svgPathD(badge)).toBe(expected.path)
  await expect(getComputedStyle(badge).borderTopStyle).toBe('solid')
  await expect(getComputedStyle(badge).borderTopWidth).toBe('1px')
  await expect(getComputedStyle(badge).color).toBe(tokenValue(scope, 'color', expected.fg))
  await expect(getComputedStyle(badge).backgroundColor).toBe(tokenValue(scope, 'color', expected.bg))
}

export const Default: Story = {
  play: async ({ canvas }) => {
    const badge = getBadge(canvas.getByText('Beta'))
    await expectBadgeContract(badge, 'info')
    // One line is a pill: the corner radius is half the height (rounding allowed).
    const radius = parseFloat(getComputedStyle(badge).borderTopLeftRadius)
    await expect(Math.abs(radius - badge.getBoundingClientRect().height / 2)).toBeLessThan(1)
  },
}

export const Info: Story = {
  tags: ['!dev', '!autodocs'],
  args: { variant: 'info', children: 'In review' },
  play: async ({ canvas }) => {
    await expectBadgeContract(getBadge(canvas.getByText('In review')), 'info')
  },
}

export const Success: Story = {
  tags: ['!dev', '!autodocs'],
  args: { variant: 'success', children: 'Published' },
  play: async ({ canvas }) => {
    await expectBadgeContract(getBadge(canvas.getByText('Published')), 'success')
  },
}

export const Danger: Story = {
  tags: ['!dev', '!autodocs'],
  args: { variant: 'danger', children: 'Failed' },
  play: async ({ canvas }) => {
    await expectBadgeContract(getBadge(canvas.getByText('Failed')), 'danger')
  },
}

// Default matches info, and all three variants differ in colour and icon path.
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge>Beta</Badge>
      <Badge variant="info">In review</Badge>
      <Badge variant="success">Published</Badge>
      <Badge variant="danger">Failed</Badge>
    </div>
  ),
  play: async ({ canvas }) => {
    const def = getBadge(canvas.getByText('Beta'))
    const info = getBadge(canvas.getByText('In review'))
    const success = getBadge(canvas.getByText('Published'))
    const danger = getBadge(canvas.getByText('Failed'))

    await expect(def.className).toBe(info.className)
    await expect(getComputedStyle(def).color).toBe(getComputedStyle(info).color)
    await expect(getComputedStyle(def).backgroundColor).toBe(getComputedStyle(info).backgroundColor)
    await expect(svgPathD(def)).toBe(svgPathD(info))

    const variants = [info, success, danger]
    await expect(new Set(variants.map((el) => getComputedStyle(el).color)).size).toBe(3)
    await expect(new Set(variants.map((el) => getComputedStyle(el).backgroundColor)).size).toBe(3)
    await expect(new Set(variants.map(svgPathD)).size).toBe(3)
  },
}

// React 19 passes `ref` as a plain prop, so Badge must hand it on to the native <span>.
let badgeRef: HTMLSpanElement | null = null
export const ForwardsRef: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <Badge {...args} ref={(element) => { badgeRef = element }} />,
  play: async ({ canvas }) => {
    await expect(badgeRef).toBeInstanceOf(HTMLSpanElement)
    await expect(badgeRef).toBe(getBadge(canvas.getByText('Beta')))
  },
}

// Valid native span attributes and className merge without altering the badge contract.
export const ForwardsAttributes: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <Badge {...args} id="release-badge" lang="en" data-status="beta" className="custom-badge" />
  ),
  play: async ({ canvas }) => {
    const badge = getBadge(canvas.getByText('Beta'))
    await expectBadgeContract(badge, 'info')
    await expect(badge).toHaveAttribute('id', 'release-badge')
    await expect(badge).toHaveAttribute('lang', 'en')
    await expect(badge).toHaveAttribute('data-status', 'beta')
    await expect(badge).toHaveClass('badge', 'badge--info', 'custom-badge')
    await expect(badge).not.toHaveAttribute('aria-label')
  },
}

// Bypass TS prop guards to verify runtime handling of non-TS / dynamic callers.
const UnsafeBadge = Badge as unknown as (props: Record<string, unknown>) => ReactElement

// aria-label / aria-labelledby require a role that allows naming (prohibited on generic <span>).
export const NamingRequiresRole: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge role="status" aria-label="Beta status">Beta</Badge>
      <UnsafeBadge aria-label="Ignored without role" aria-labelledby="missing-id">No role</UnsafeBadge>
      <UnsafeBadge role="presentation" aria-label="Ignored on presentation">Presentation role</UnsafeBadge>
    </div>
  ),
  play: async ({ canvas }) => {
    const statusBadge = getBadge(canvas.getByText('Beta'))
    await expect(statusBadge).toHaveAttribute('role', 'status')
    await expect(statusBadge).toHaveAttribute('aria-label', 'Beta status')

    const noRoleBadge = getBadge(canvas.getByText('No role'))
    await expect(noRoleBadge).not.toHaveAttribute('aria-label')
    await expect(noRoleBadge).not.toHaveAttribute('aria-labelledby')

    const presentationBadge = getBadge(canvas.getByText('Presentation role'))
    await expect(presentationBadge).not.toHaveAttribute('aria-label')
  },
}

// variantLabel translates the visually hidden status prefix or hides it when the text already says it.
export const VariantLabel: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge variant="danger" variantLabel="Bahaya">3</Badge>
      <Badge variant="danger" variantLabel="">Danger: build failed</Badge>
    </div>
  ),
  play: async ({ canvas }) => {
    const translated = getBadge(canvas.getByText('3'))
    await expect(translated.querySelector('.badge__vh')).toHaveTextContent('Bahaya')
    await expect(translated).toHaveTextContent('Bahaya 3')

    const suppressed = getBadge(canvas.getByText('Danger: build failed'))
    await expect(suppressed.querySelector('.badge__vh')).toBeNull()
  },
}

// Mixed children stay inside one .badge__label wrapper so flex gap only separates the icon from the label.
export const MixedChildren: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Badge>
      Release <strong>2.0</strong>
    </Badge>
  ),
  play: async ({ canvas }) => {
    const strong = canvas.getByText('2.0')
    const label = strong.closest('.badge__label')
    const badge = getBadge(strong)
    await expect(label).toBeInstanceOf(HTMLSpanElement)
    await expect(strong.parentElement).toBe(label)
    await expect(badge.querySelectorAll(':scope > *')).toHaveLength(3)
  },
}

// Unknown or prototype-named runtime variants fall back to info instead of dropping styles or SVG paths.
export const InvalidVariantFallback: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <UnsafeBadge variant="unknown">Unknown</UnsafeBadge>
      <UnsafeBadge variant="toString">Proto</UnsafeBadge>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const text of ['Unknown', 'Proto']) {
      await expectBadgeContract(getBadge(canvas.getByText(text)), 'info')
    }
  },
}

// Badge is non-interactive, so Tab skips straight past it to the next control.
export const NotInTabOrder: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <>
      <button type="button">Before</button>
      <Badge {...args} />
      <button type="button">After</button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
  },
}

// 60 letters with no space in a max-240 px box: the badge must wrap without clipping at the rounded corners.
const unbroken = 'Abcdefghij'.repeat(6)

export const LongText: Story = {
  args: { children: unbroken },
  render: (args) => (
    <div data-testid="narrow" style={{ maxWidth: 240 }}>
      <Badge {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const badge = getBadge(canvas.getByText(unbroken))
    await expect(badge).toBeVisible()
    const box = canvas.getByTestId('narrow')
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
    await expect(badge.scrollWidth).toBeLessThanOrEqual(badge.clientWidth)
    // Wrapped onto several lines, the corners stay those of a one-line pill (half a line, the padding and the border),
    // clearly less than half the height, so the badge is not a stadium that cuts into the text.
    const style = getComputedStyle(badge)
    const radius = parseFloat(style.borderTopLeftRadius)
    const oneLineHalf = parseFloat(style.lineHeight) / 2 + parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth)
    await expect(Math.abs(radius - oneLineHalf)).toBeLessThan(1)
    await expect(radius).toBeLessThan(badge.getBoundingClientRect().height / 2 - 4)
  },
}

// Dark theme twins so the axe gate checks contrast in both themes.
export const DefaultDark: Story = { tags: ['!dev', '!autodocs'], globals: { theme: 'dark' } }

export const InfoDark: Story = { args: { variant: 'info', children: 'In review' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const SuccessDark: Story = { args: { variant: 'success', children: 'Published' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const DangerDark: Story = { args: { variant: 'danger', children: 'Failed' }, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const VariantLabelDark: Story = { ...VariantLabel, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const LongTextDark: Story = { ...LongText, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
