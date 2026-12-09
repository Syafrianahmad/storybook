import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { DARK, LIGHT, parseBlock } from './parse'
import { DoDont, TokenPage, TokenSection, TokenTools } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const light = parseBlock(tokensCss, LIGHT)
const dark = parseBlock(tokensCss, DARK)

// Shadows differ by theme. Focus width and offset are set once, in :root.
const radii = ['cl-radius-control', 'cl-radius-panel', 'cl-radius-card', 'cl-radius-pill']
const shadows: [name: string, use: string][] = [
  ['cl-shadow-panel', 'Three layers in light (contact, spread, ambient). An inner highlight and a drop in dark. Cards and panels.'],
  ['cl-shadow-overlay', 'Dialogs. Three layers in light, deeper than panel.'],
]
const focusTokens = ['cl-focus-width', 'cl-focus-offset']

// A card holding a button, with the radii and the shadow given.
function MockCard({ outer, inner, shadow }: { outer: string; inner: string; shadow?: string }) {
  return (
    <div className="tokdoc__mock-card" style={{ borderRadius: `var(--${outer})`, boxShadow: shadow ? `var(--${shadow})` : undefined }}>
      <span>Weekly report</span>
      <span className="tokdoc__mock-button" style={{ borderRadius: `var(--${inner})` }}>
        Open
      </span>
    </div>
  )
}

function ShapeDocs({ theme = 'light' }: { theme?: 'light' | 'dark' }) {
  const values = theme === 'dark' ? dark : light
  return (
    <TokenPage title="Shape and elevation" intro={`Corner radius, shadows and the focus ring. Shadows are the ${theme} theme.`}>
      <TokenSection title="When to use which">
        <DoDont
          rule={
            <>
              <code>radius-control</code> for buttons, fields and tabs; <code>radius-panel</code> for menus and accordion items;{' '}
              <code>radius-card</code> for cards and dialogs; <code>radius-pill</code> only for status pills. A box is never
              rounder than the box that holds it.
            </>
          }
          good={{
            title: 'A radius-card card holding a radius-control button',
            example: <MockCard outer="cl-radius-card" inner="cl-radius-control" shadow="cl-shadow-panel" />,
            why: 'The corners step down from the outside in, so the button sits in the card.',
          }}
          bad={{
            title: 'A radius-control card holding a radius-pill button',
            example: <MockCard outer="cl-radius-control" inner="cl-radius-pill" shadow="cl-shadow-panel" />,
            why: 'The button is rounder than its card and reads as a status pill, not as something to press.',
          }}
        />
        <DoDont
          rule={
            <>
              <code>shadow-panel</code> for a card that sits on the page; <code>shadow-overlay</code> only for what floats above
              the page and must be closed (Dialog, the MenuButton menu). Forced colours drop every shadow, so a card also
              keeps a border.
            </>
          }
          good={{
            title: 'A card on the page with shadow-panel',
            example: <MockCard outer="cl-radius-card" inner="cl-radius-control" shadow="cl-shadow-panel" />,
            why: 'A soft lift: the card is part of the page.',
          }}
          bad={{
            title: 'A card on the page with shadow-overlay',
            example: <MockCard outer="cl-radius-card" inner="cl-radius-control" shadow="cl-shadow-overlay" />,
            why: 'The deep shadow says the card floats above the page, so people look for a way to close it.',
          }}
        />
      </TokenSection>
      <TokenSection title="Radius">
        <ul className="tokdoc__grid">
          {radii.map((name) => (
            <li key={name} className="tokdoc__card">
              <span className="tokdoc__radius" aria-hidden="true" style={{ borderRadius: `var(--${name})` }} />
              <p>
                <code>--{name}</code>
              </p>
              <p>
                <code>{light[name]}</code>
              </p>
              <TokenTools name={name} />
            </li>
          ))}
        </ul>
      </TokenSection>
      <TokenSection title="Shadow">
        <ul className="tokdoc__grid">
          {shadows.map(([name, use]) => (
            <li key={name} className="tokdoc__card">
              <div className="tokdoc__stage" aria-hidden="true">
                <span className="tokdoc__elevated" style={{ boxShadow: `var(--${name})` }} />
              </div>
              <p>
                <code>--{name}</code>
              </p>
              <p>
                <code>{values[name]}</code>
              </p>
              <p className="tokdoc__use">{use}</p>
              <TokenTools name={name} />
            </li>
          ))}
        </ul>
      </TokenSection>
      <TokenSection title="Focus ring">
        <ul className="tokdoc__grid">
          <li className="tokdoc__card">
            <span className="tokdoc__ring" aria-hidden="true" />
            <p className="tokdoc__use">An outline, not a shadow, so forced-colours mode keeps it. Every state of every component is on Focus & States.</p>
          </li>
          {focusTokens.map((name) => (
            <li key={name} className="tokdoc__card">
              <p>
                <code>--{name}</code> <code>{light[name]}</code>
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
  title: 'Foundations/Shape and elevation',
  component: ShapeDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ShapeDocs>

export default meta
type Story = StoryObj<typeof meta>

// Every radius, shadow and focus token has its copy button and its "Used by" line; both rules have a Do and a Don't.
export const Default: Story = {
  render: (_args, { globals }) => <ShapeDocs theme={globals.theme === 'dark' ? 'dark' : 'light'} />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: /^Copy var\(--cl-(radius|shadow|focus)-/ })).toHaveLength(
      radii.length + shadows.length + focusTokens.length,
    )
    await expect(canvas.getAllByText("Don't:")).toHaveLength(2)
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
