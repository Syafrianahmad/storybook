import type { Meta, StoryObj } from '@storybook/react-vite'
import { LIGHT, parseBlock } from './parse'
import { TokenPage, TokenSection } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const tokens = parseBlock(tokensCss, LIGHT)
const scale = Object.entries(tokens).filter(([name]) => name.startsWith('cl-text-'))
const families: [name: string, sample: string][] = [
  ['cl-font-sans', 'Instrument Sans: The quick brown fox jumps over the lazy dog.'],
  ['cl-font-mono', 'DM Mono: const total = items.length * 2'],
]

function TypographyDocs() {
  return (
    <TokenPage
      title="Typography"
      intro="Two families, a display face for headings, and a seven-step scale. Sizes are in rem, so they follow the browser's base font size."
    >
      <TokenSection title="Families">
        <ul className="tokdoc__grid">
          {families.map(([name, sample]) => (
            <li key={name} className="tokdoc__card">
              <p>
                <code>--{name}</code>
              </p>
              <p className="tokdoc__sample-text" style={{ fontFamily: `var(--${name})`, fontSize: 'var(--cl-text-lg)' }}>
                {sample}
              </p>
              <p>
                <code>{tokens[name]}</code>
              </p>
            </li>
          ))}
          <li className="tokdoc__card">
            <p>
              <code>--cl-font-display</code>
            </p>
            <p
              className="tokdoc__sample-text"
              style={{
                fontFamily: 'var(--cl-font-display)',
                fontSize: 'clamp(2rem, 8vw, var(--cl-text-2xl))',
                fontWeight: 700,
                letterSpacing: '-0.01em',
              }}
            >
              Dashboard
            </p>
            <p>
              <code>{tokens['cl-font-display']}</code>
            </p>
          </li>
        </ul>
      </TokenSection>
      <TokenSection title="Scale">
        <ul className="tokdoc__rows">
          {scale.map(([name, value]) => (
            <li key={name} className="tokdoc__row">
              <p>
                <code>--{name}</code> <code>{value}</code>
              </p>
              <p className="tokdoc__sample-text" style={{ fontSize: `var(--${name})` }}>
                The quick brown fox
              </p>
            </li>
          ))}
        </ul>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Typography',
  component: TypographyDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof TypographyDocs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const DefaultDark: Story = { globals: { theme: 'dark' } }
