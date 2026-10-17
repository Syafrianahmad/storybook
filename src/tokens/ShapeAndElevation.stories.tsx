import type { Meta, StoryObj } from '@storybook/react-vite'
import { DARK, LIGHT, parseBlock } from './parse'
import { TokenPage, TokenSection } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const light = parseBlock(tokensCss, LIGHT)
const dark = parseBlock(tokensCss, DARK)

// Shadows differ by theme. Focus width and offset are set once, in :root.
const radii = ['cl-radius-control', 'cl-radius-panel', 'cl-radius-card', 'cl-radius-pill']
const shadows: [name: string, use: string][] = [
  ['cl-shadow-panel', 'Three layers in light (contact, spread, ambient). An inner highlight and a drop in dark. Cards and panels.'],
  ['cl-shadow-overlay', 'Dialogs. Three layers in light, deeper than panel.'],
]

function ShapeDocs({ theme = 'light' }: { theme?: 'light' | 'dark' }) {
  const values = theme === 'dark' ? dark : light
  return (
    <TokenPage
      title="Shape and elevation"
      intro={`Corner radius, shadows and the focus ring. Shadows are the ${theme} theme.`}
    >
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
            </li>
          ))}
        </ul>
      </TokenSection>
      <TokenSection title="Focus ring">
        <ul className="tokdoc__grid">
          <li className="tokdoc__card">
            <span className="tokdoc__ring" aria-hidden="true" />
            <p>
              <code>--cl-focus-width</code> <code>{light['cl-focus-width']}</code>
            </p>
            <p>
              <code>--cl-focus-offset</code> <code>{light['cl-focus-offset']}</code>
            </p>
            <p className="tokdoc__use">An outline, not a shadow, so forced-colours mode keeps it.</p>
          </li>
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

export const Default: Story = {
  render: (_args, { globals }) => <ShapeDocs theme={globals.theme === 'dark' ? 'dark' : 'light'} />,
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' } }
