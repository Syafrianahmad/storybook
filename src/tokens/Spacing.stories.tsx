import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { LIGHT, parseBlock } from './parse'
import { TokenPage, TokenSection } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const tokens = parseBlock(tokensCss, LIGHT)
const spaces = Object.entries(tokens).filter(([name]) => name.startsWith('cl-space-'))

// The value at the default 16px root size, shown beside each bar: 0.25rem reads as 4px.
const toPx = (value: string) => (value.endsWith('rem') ? `${parseFloat(value) * 16}px` : value)

function SpacingDocs() {
  return (
    <TokenPage
      title="Spacing"
      intro="A 4px base in rem. Each bar is as wide as its token, with its size in px at the default 16px text size. Use the tokens for gaps and padding instead of literal lengths."
    >
      <TokenSection title="Scale">
        <ul className="tokdoc__rows">
          {spaces.map(([name, value]) => (
            <li key={name} className="tokdoc__row">
              <p>
                <code>--{name}</code> <code>{value}</code>
              </p>
              <span className="tokdoc__measure">
                <span className="tokdoc__bar" aria-hidden="true" style={{ inlineSize: `var(--${name})` }} />
                <span className="tokdoc__px">{toPx(value)}</span>
              </span>
            </li>
          ))}
        </ul>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Spacing',
  component: SpacingDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SpacingDocs>

export default meta
type Story = StoryObj<typeof meta>

// Each bar is at least 8px tall, so the 4px and 8px steps read as bars, and each shows its px value.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const bars = [...canvasElement.querySelectorAll<HTMLElement>('.tokdoc__bar')]
    await expect(bars).toHaveLength(spaces.length)
    for (const bar of bars) await expect(bar.getBoundingClientRect().height).toBeGreaterThanOrEqual(8)
    await expect(bars[0].getBoundingClientRect().width).toBeCloseTo(4)
    await expect(canvasElement.querySelector('.tokdoc__px')).toHaveTextContent('4px')
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' } }
