import type { Meta, StoryObj } from '@storybook/react-vite'
import { LIGHT, parseBlock } from './parse'
import { TokenPage, TokenSection } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const tokens = parseBlock(tokensCss, LIGHT)
const spaces = Object.entries(tokens).filter(([name]) => name.startsWith('cl-space-'))

function SpacingDocs() {
  return (
    <TokenPage
      title="Spacing"
      intro="A 4px base in rem. Each bar is as wide as its token. Use the tokens for gaps and padding instead of literal lengths."
    >
      <TokenSection title="Scale">
        <ul className="tokdoc__rows">
          {spaces.map(([name, value]) => (
            <li key={name} className="tokdoc__row">
              <p>
                <code>--{name}</code> <code>{value}</code>
              </p>
              <span className="tokdoc__bar" aria-hidden="true" style={{ inlineSize: `var(--${name})` }} />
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

export const Default: Story = {}

export const DefaultDark: Story = { globals: { theme: 'dark' } }
