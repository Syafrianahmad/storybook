import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { LIGHT, parseBlock } from './parse'
import { DoDont, TokenPage, TokenSection, TokenTools } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const tokens = parseBlock(tokensCss, LIGHT)
const spaces = Object.entries(tokens).filter(([name]) => name.startsWith('cl-space-'))

// The value at the default 16px root size, shown beside each bar: 0.25rem reads as 4px.
const toPx = (value: string) => (value.endsWith('rem') ? `${parseFloat(value) * 16}px` : value)

// Two fields drawn with the gaps given: between a label and its box, and between the fields.
function MockForm({ labelGap, fieldGap }: { labelGap: string; fieldGap: string }) {
  return (
    <div style={{ display: 'grid', gap: `var(--${fieldGap})` }}>
      {['Name', 'Email'].map((label) => (
        <div key={label} className="tokdoc__mock-field" style={{ gap: `var(--${labelGap})` }}>
          <span>{label}</span>
          <span className="tokdoc__mock-input" />
        </div>
      ))}
    </div>
  )
}

function SpacingDocs() {
  return (
    <TokenPage
      title="Spacing"
      intro="A 4px base in rem. Each bar is as wide as its token, with its size in px at the default 16px text size. Use the tokens for gaps and padding instead of literal lengths."
    >
      <TokenSection title="When to use which">
        <DoDont
          rule={
            <>
              Small steps (<code>space-1</code> to <code>space-3</code>) inside a control and between a label and its field.{' '}
              <code>space-4</code> to <code>space-6</code> between fields and inside cards. <code>space-8</code> and up between
              sections. Things that belong together sit closer than things that do not.
            </>
          }
          good={{
            title: 'A label close to its field, fields further apart',
            example: <MockForm labelGap="cl-space-2" fieldGap="cl-space-6" />,
            why: (
              <>
                <code>space-2</code> between the label and its box, <code>space-6</code> between the fields: each label clearly
                belongs to the box under it.
              </>
            ),
          }}
          bad={{
            title: 'A larger gap inside the field than between fields',
            example: <MockForm labelGap="cl-space-6" fieldGap="cl-space-2" />,
            why: (
              <>
                <code>space-6</code> under the label and <code>space-2</code> between the fields: "Email" reads as part of the
                Name box above it.
              </>
            ),
          }}
        />
      </TokenSection>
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
              <TokenTools name={name} />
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

// Each bar is at least 8px tall, so the 4px and 8px steps read as bars, and each shows its px value. Every step has a
// copy button named after what it copies, and a "Used by" line.
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const bars = [...canvasElement.querySelectorAll<HTMLElement>('.tokdoc__bar')]
    await expect(bars).toHaveLength(spaces.length)
    for (const bar of bars) await expect(bar.getBoundingClientRect().height).toBeGreaterThanOrEqual(8)
    await expect(bars[0].getBoundingClientRect().width).toBeCloseTo(4)
    await expect(canvasElement.querySelector('.tokdoc__px')).toHaveTextContent('4px')
    await expect(canvas.getAllByRole('button', { name: /^Copy var\(--cl-space-/ })).toHaveLength(spaces.length)
    await expect(canvasElement.querySelectorAll('.tokdoc__used')).toHaveLength(spaces.length)
    await expect(canvas.getByText("Don't:")).toBeVisible()
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The copy button: a click copies var(--cl-space-4), the button says Copied, and the polite status (in the page from
// the start) reads it. Without the Clipboard API the older copy command takes over; without both, the text is selected.
export const CopiesToken: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas, canvasElement }) => {
    const status = within(canvasElement).getByRole('status')
    await expect(status).toBeEmptyDOMElement()
    const written: string[] = []
    const real = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void written.push(text) } })
    const command = document.execCommand
    try {
      const button = canvas.getByRole('button', { name: 'Copy var(--cl-space-4)' })
      await userEvent.click(button)
      await expect(written).toEqual(['var(--cl-space-4)'])
      await waitFor(() => expect(button).toHaveTextContent(/^Copied/))
      await expect(status).toHaveTextContent('Copied var(--cl-space-4)')
      await expect(button).toHaveFocus()

      // No Clipboard API: the copy command on a hidden text box, and focus comes back to the button.
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
      let used = ''
      document.execCommand = (name: string) => {
        used = `${name}:${(document.activeElement as HTMLTextAreaElement | null)?.value}`
        return true
      }
      const other = canvas.getByRole('button', { name: 'Copy var(--cl-space-8)' })
      await userEvent.click(other)
      await waitFor(() => expect(status).toHaveTextContent('Copied var(--cl-space-8)'))
      await expect(used).toBe('copy:var(--cl-space-8)')
      await expect(other).toHaveFocus()

      // Neither works: the text is selected and the status says how to copy it.
      document.execCommand = () => false
      await userEvent.click(other)
      await waitFor(() => expect(other).toHaveTextContent(/^Not copied/))
      await expect(status).toHaveTextContent('Could not copy. var(--cl-space-8) is selected')
      await expect(String(window.getSelection())).toBe('var(--cl-space-8)')
    } finally {
      document.execCommand = command
      if (real) Object.defineProperty(navigator, 'clipboard', real)
      else Reflect.deleteProperty(navigator, 'clipboard')
    }
  },
}
