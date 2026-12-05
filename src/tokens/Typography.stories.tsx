import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { LIGHT, parseBlock } from './parse'
import { DoDont, TokenPage, TokenSection, TokenTools } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const tokens = parseBlock(tokensCss, LIGHT)
const scale = Object.entries(tokens).filter(([name]) => name.startsWith('cl-text-'))
const families: [name: string, sample: string][] = [
  ['cl-font-sans', 'Instrument Sans: The quick brown fox jumps over the lazy dog.'],
  ['cl-font-mono', 'DM Mono: const total = items.length * 2'],
]
const fontCount = Object.keys(tokens).filter((name) => name.startsWith('cl-font-')).length

// A card heading and its text, in the sizes given.
function MockCard({ heading, body }: { heading: { size: string; family?: string }; body: string }) {
  return (
    <div>
      <p style={{ fontFamily: `var(--${heading.family ?? 'cl-font-sans'})`, fontSize: `var(--${heading.size})`, fontWeight: 600, lineHeight: 1.25 }}>
        Billing
      </p>
      <p style={{ marginBlockStart: 'var(--cl-space-2)', fontSize: `var(--${body})`, lineHeight: 1.5 }}>
        Your plan renews on 1 March. We email the receipt to the address on your account.
      </p>
    </div>
  )
}

function TypographyDocs() {
  return (
    <TokenPage
      title="Typography"
      intro="Two families in use, a display serif that is kept but no longer used, and a seven-step scale. Sizes are in rem, so they follow the browser's base font size."
      toc={['When to use which', 'Families', 'Scale']}
    >
      <TokenSection title="When to use which">
        <DoDont
          rule={
            <>
              Body text is <code>text-md</code> (1rem) at line height 1.5. <code>text-sm</code> is for hints and captions,{' '}
              <code>text-xs</code> only for a few words such as a badge. A heading is at least one step above its text (
              <code>text-lg</code> or <code>text-xl</code> for a card). Use the tokens, never px, so text grows with the
              browser's text size.
            </>
          }
          good={{
            title: 'A text-xl heading over text-md body text',
            example: <MockCard heading={{ size: 'cl-text-xl' }} body="cl-text-md" />,
            why: 'The heading stands out by size as well as weight, and the sentence is easy to read.',
          }}
          bad={{
            title: 'A heading the size of its text, body text in text-xs',
            example: <MockCard heading={{ size: 'cl-text-md' }} body="cl-text-xs" />,
            why: 'Weight alone barely marks the heading, and 12px body text is hard to read for many people.',
          }}
        />
      </TokenSection>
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
              <TokenTools name={name} />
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
            <TokenTools name="cl-font-display" />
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
              <TokenTools name={name} />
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

// Every font and size token has its copy button and its "Used by" line.
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: /^Copy var\(--cl-(text|font)-/ })).toHaveLength(scale.length + fontCount)
    await expect(canvas.getByText("Don't:")).toBeVisible()
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
