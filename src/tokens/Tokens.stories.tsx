import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { contrastRatio } from './contrast'
import { DARK, LIGHT, parseBlock } from './parse'
import { pairs, TEXT } from './pairs'
import { TokenPage, TokenSection } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const light = parseBlock(tokensCss, LIGHT)
const dark = parseBlock(tokensCss, DARK)
const colorNames = Object.keys(light).filter((name) => name.startsWith('cl-color-'))

// Groups and usage come from docs/DESIGN-SYSTEM.md. Every value shown is read from tokens.css.
const colorGroups: [title: string, tokens: [name: string, use: string][]][] = [
  [
    'Surface & text',
    [
      ['color-bg', 'Page background'],
      ['color-surface', 'Cards, inputs, dialogs'],
      ['color-text', 'Body text'],
      ['color-text-muted', 'Hints, secondary text'],
    ],
  ],
  [
    'Accent',
    [
      ['color-accent', 'Primary action, focus ring, links'],
      ['color-accent-hover', 'Hover on accent'],
      ['color-accent-soft', 'Hover background for secondary controls and tabs'],
      ['color-on-accent', 'Text on accent'],
    ],
  ],
  [
    'Danger',
    [
      ['color-danger', 'Destructive action, error text'],
      ['color-danger-hover', 'Hover on danger'],
      ['color-danger-soft', 'Error background'],
      ['color-on-danger', 'Text on danger'],
    ],
  ],
  ['Success', [['color-success', 'Success text']]],
  [
    'Data and highlight',
    [
      ['color-highlight', 'Mint band, positive delta, Active status'],
      ['color-on-highlight', 'Text on highlight'],
      ['color-sun', 'Paused status, avatar'],
      ['color-on-sun', 'Text on sun'],
      ['color-chart-1', 'Chart series 1, Active donut'],
      ['color-chart-2', 'Chart series 2, uptime line'],
      ['color-chart-3', 'Chart series 3, Paused donut, issues line'],
      ['color-chart-4', 'Chart series 4, spare'],
    ],
  ],
  [
    'Border & divider',
    [
      ['color-border-control', 'Borders of inputs and controls'],
      ['color-divider', 'Decorative lines only, exempt from contrast'],
    ],
  ],
]

function ContrastSection({ values }: { values: Record<string, string> }) {
  return (
    <TokenSection title="Contrast">
      <p>Text needs 4.5:1, non-text (borders, focus ring) 3:1. These are the pairs tokens.test.ts checks, in this theme.</p>
      <ul className="tokdoc__grid">
        {pairs.map(([fg, bg, min]) => {
          const raw = contrastRatio(values[`cl-${fg}`], values[`cl-${bg}`])
          const pass = raw >= min
          // Shown rounded down, so 4.499 never reads as 4.50.
          const shown = (Math.floor(raw * 100) / 100).toFixed(2)
          return (
            <li key={`${fg} ${bg}`} className="tokdoc__card">
              {/* Text pairs show a word; non-text pairs (3:1) show a box, since axe would test the word at 4.5:1. */}
              {min === TEXT ? (
                <span
                  className="tokdoc__sample"
                  aria-hidden="true"
                  style={{ color: `var(--cl-${fg})`, background: `var(--cl-${bg})` }}
                >
                  Aa
                </span>
              ) : (
                <span
                  className="tokdoc__sample tokdoc__sample--box"
                  aria-hidden="true"
                  style={{ borderColor: `var(--cl-${fg})`, background: `var(--cl-${bg})` }}
                />
              )}
              <p>
                <code>--cl-{fg}</code> on <code>--cl-{bg}</code>
              </p>
              <p className="tokdoc__use">
                {shown}:1, needs {min}:1
              </p>
              <p className={pass ? 'tokdoc__badge tokdoc__badge--pass' : 'tokdoc__badge tokdoc__badge--fail'}>
                {pass ? 'Lulus' : 'Gagal'}
              </p>
            </li>
          )
        })}
      </ul>
    </TokenSection>
  )
}

function ColorDocs({ theme = 'light' }: { theme?: 'light' | 'dark' }) {
  const values = theme === 'dark' ? dark : light
  return (
    <TokenPage title="Colors" intro={`Values are the ${theme} theme. Switch the theme in the toolbar to see the other.`}>
      {colorGroups.map(([title, tokens]) => (
        <TokenSection key={title} title={title}>
          <ul className="tokdoc__grid">
            {tokens.map(([name, use]) => (
              <li key={name} className="tokdoc__card">
                <span className="tokdoc__swatch" aria-hidden="true" style={{ background: `var(--cl-${name})` }} />
                <p>
                  <code>--cl-{name}</code>
                </p>
                <p>
                  <code>{values[`cl-${name}`]}</code>
                </p>
                <p className="tokdoc__use">{use}</p>
              </li>
            ))}
          </ul>
        </TokenSection>
      ))}
      <ContrastSection values={values} />
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Tokens',
  component: ColorDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ColorDocs>

export default meta
type Story = StoryObj<typeof meta>

// The toolbar theme decides the values shown, so the page always matches the theme it is in.
// The play function fails when any pair in pairs.ts is below its floor, so the badges cannot lie.
export const Colors: Story = {
  render: (_args, { globals }) => <ColorDocs theme={globals.theme === 'dark' ? 'dark' : 'light'} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByText('Lulus')).toHaveLength(pairs.length)
    await expect(canvas.queryAllByText('Gagal')).toHaveLength(0)
    // The groups above are typed by hand: a colour token missing from them has no swatch, so the count catches it.
    await expect(canvasElement.querySelectorAll('.tokdoc__swatch').length).toBe(colorNames.length)
  },
}

export const ColorsDark: Story = { ...Colors, globals: { theme: 'dark' } }

// The theme seam: data-theme on an ancestor decides every colour a component sees.
export const ThemeSwitch: Story = {
  play: async () => {
    const root = document.documentElement
    const before = root.dataset.theme
    const computed = (name: string) => getComputedStyle(root).getPropertyValue(`--${name}`).trim().toLowerCase()
    try {
      for (const [theme, expected] of [['light', light], ['dark', dark]] as const) {
        root.dataset.theme = theme
        for (const name of colorNames) await expect(computed(name)).toBe(expected[name].toLowerCase())
      }
      root.dataset.theme = 'light'
      const lightAccent = computed('cl-color-accent')
      root.dataset.theme = 'dark'
      await expect(computed('cl-color-accent')).not.toBe(lightAccent)
    } finally {
      if (before === undefined) delete root.dataset.theme
      else root.dataset.theme = before
    }
  },
}
