import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import { expect, within } from 'storybook/test'
import { contrastRatio, normalizeHex } from './contrast'
import { DARK, LIGHT, parseBlock } from './parse'
import { pairs, TEXT } from './pairs'
import { PALETTES, type PaletteName, shownRatio } from './palettes'
import { VisuallyHidden } from '../components/VisuallyHidden/VisuallyHidden'
import { DoDont, TokenPage, TokenSection, TokenTools } from './TokenDocs'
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
      ['color-highlight', 'Highlight band, positive delta, Active status'],
      ['color-on-highlight', 'Text on highlight'],
      ['color-sun', 'Paused status, avatar'],
      ['color-on-sun', 'Text on sun'],
      ['color-chart-1', 'Chart series 1, Active donut'],
      ['color-chart-2', 'Chart series 2, uptime line'],
      ['color-chart-3', 'Chart series 3, Paused donut, issues line'],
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

// A sample of words in fg on bg, with its ratio in this theme. The words come from ::before (TokenDocs.css), so a sample
// that fails on purpose does not fail the page's axe check.
function PairSample({ fg, bg, values }: { fg: string; bg: string; values: Record<string, string> }) {
  const ratio = contrastRatio(values[`cl-${fg}`], values[`cl-${bg}`])
  return (
    <>
      <span
        className="tokdoc__pair-sample"
        aria-hidden="true"
        data-sample="Save changes"
        style={{ color: `var(--cl-${fg})`, background: `var(--cl-${bg})` }}
      />
      <p>
        <code>--cl-{fg}</code> on <code>--cl-{bg}</code>: {shownRatio(ratio)}:1 in this theme
      </p>
    </>
  )
}

// Every pair of pairs.ts in one table: the colours that sit on top down the side, the backgrounds across, and in each
// cell of a checked pair a sample, its ratio in this theme and a tick (Pass) or a cross (Fail). A cell with no pair says "Not checked": that pairing
// may fall short. Text pairs need 4.5:1; non-text pairs (borders, the focus ring, chart series) need 3:1.
const shortName = (token: string) => token.replace(/^color-/, '')
// A name that may break after its hyphens ("accent-" over "hover"), so the column is as narrow as its cells. <wbr> adds
// no text: a screen reader still reads the whole name.
const breakable = (token: string) =>
  shortName(token)
    .split('-')
    .flatMap((part, index) => (index === 0 ? [part] : [<wbr key={index} />, `-${part}`]))

// A tick for Pass and a cross for Fail: two shapes, not only two colours. The word is there for screen readers.
const ResultIcon = ({ pass }: { pass: boolean }) => (
  <svg className="tokdoc__matrix-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d={pass ? 'M3 8.5 6.5 12 13 4.5' : 'M4 4l8 8M12 4l-8 8'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const textRows = [...new Set(pairs.filter(([, , min]) => min === TEXT).map(([fg]) => fg))]
const nonTextRows = [...new Set(pairs.filter(([, , min]) => min !== TEXT).map(([fg]) => fg))]
const matrixColumns = [...new Set(pairs.map(([, bg]) => bg))]
const MATRIX_TITLE = 'Contrast of every checked pair'

function MatrixGroup({ label, rows, min, values }: { label: string; rows: string[]; min: number; values: Record<string, string> }) {
  return (
    <tbody>
      <tr className="tokdoc__matrix-group">
        <th scope="rowgroup" colSpan={matrixColumns.length + 1}>
          {label}
        </th>
      </tr>
      {rows.map((fg) => (
        <tr key={fg}>
          <th scope="row">
            <code>{breakable(fg)}</code>
          </th>
          {matrixColumns.map((bg) => {
            const pair = pairs.find(([pairFg, pairBg, pairMin]) => pairFg === fg && pairBg === bg && pairMin === min)
            if (!pair) {
              return (
                <td key={bg} className="tokdoc__matrix-none">
                  <span aria-hidden="true">–</span>
                  <VisuallyHidden>Not checked</VisuallyHidden>
                </td>
              )
            }
            const raw = contrastRatio(values[`cl-${fg}`], values[`cl-${bg}`])
            const pass = raw >= min
            return (
              <td key={bg} data-pair={`${fg} ${bg}`}>
                <span className="tokdoc__matrix-cell">
                  {min === TEXT ? (
                    <span className="tokdoc__matrix-sample" aria-hidden="true" data-sample="Aa" style={{ color: `var(--cl-${fg})`, background: `var(--cl-${bg})` }} />
                  ) : (
                    <span className="tokdoc__matrix-sample" aria-hidden="true" style={{ borderColor: `var(--cl-${fg})`, background: `var(--cl-${bg})` }} />
                  )}
                  {/* Rounded down, so 4.499 never reads as 4.50. */}
                  <span className={pass ? 'tokdoc__matrix-result' : 'tokdoc__matrix-result tokdoc__matrix-result--fail'}>
                    {shownRatio(raw)}:1
                    <ResultIcon pass={pass} />
                    <VisuallyHidden>{pass ? 'Pass' : 'Fail'}</VisuallyHidden>
                  </span>
                </span>
              </td>
            )
          })}
        </tr>
      ))}
    </tbody>
  )
}

function ContrastMatrix({ values }: { values: Record<string, string> }) {
  return (
    <TokenSection title={MATRIX_TITLE}>
      <p>
        Text goes only on a background it is checked against here, at 4.5:1 or more; borders, the focus ring and chart
        series at 3:1. tokens.test.ts checks every pair in light and dark and in every palette. Any other pairing is not
        checked and may fall short. The ratios are this theme&apos;s.
      </p>
      <div className="tokdoc__matrix-scroll" role="region" aria-labelledby="tok-matrix-caption" tabIndex={0}>
        <table className="tokdoc__matrix">
          <caption id="tok-matrix-caption">
            Colour on top (rows) against background (columns), token names without <code>--cl-color-</code>
          </caption>
          <thead>
            <tr>
              <td />
              {matrixColumns.map((bg) => (
                <th key={bg} scope="col">
                  <code>{breakable(bg)}</code>
                </th>
              ))}
            </tr>
          </thead>
          <MatrixGroup label="Text, needs 4.5:1" rows={textRows} min={TEXT} values={values} />
          <MatrixGroup label="Borders, focus ring and chart series, need 3:1" rows={nonTextRows} min={3} values={values} />
        </table>
      </div>
    </TokenSection>
  )
}

// Chrome returns the CSS text as written: lower case, and in the built Storybook minified (#FFFFFF becomes #fff). Inline palette
// values keep their case. normalizeHex shows #RRGGBB in upper case, as the sources write it.
const readComputed = (names: readonly string[]): Record<string, string> => {
  const style = getComputedStyle(document.documentElement)
  return Object.fromEntries(names.map((name) => [name, normalizeHex(style.getPropertyValue(`--${name}`))]))
}

// Computed values of the named custom properties on <html>. The storybook decorator changes the theme and palette
// there (attribute or inline style), so a MutationObserver on <html> reads them again. The names must be a constant.
function useComputedTokens(names: readonly string[]): Record<string, string> {
  const [values, setValues] = useState(() => readComputed(names))
  useEffect(() => {
    const observer = new MutationObserver(() => setValues(readComputed(names)))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme'] })
    return () => observer.disconnect()
  }, [names])
  return values
}

function ColorDocs({ theme = 'light' }: { theme?: 'light' | 'dark' }) {
  // The values the page shows are the ones the browser computes now, so they follow the palette and theme in the toolbar.
  const values = useComputedTokens(colorNames)
  return (
    <TokenPage
      title="Colors"
      intro={`Values are the ${theme} theme of the palette chosen in the toolbar. Switch the theme in the toolbar to see the other.`}
      toc={['When to use which', ...colorGroups.map(([title]) => title), MATRIX_TITLE]}
    >
      <TokenSection title="When to use which">
        <DoDont
          rule={
            <>
              Each text colour has its backgrounds (the contrast table at the end of the page). <code>on-accent</code> goes on{' '}
              <code>accent</code>, <code>on-danger</code> on <code>danger</code>; <code>accent-soft</code> and{' '}
              <code>danger-soft</code> carry <code>text</code>, <code>accent</code> or <code>danger</code>. Colour never
              carries meaning alone: pair it with a word, an icon or a shape.
            </>
          }
          good={{
            title: 'on-accent text on accent',
            example: <PairSample fg="color-on-accent" bg="color-accent" values={values} />,
            why: 'A checked pair: the label of a primary button.',
          }}
          bad={{
            title: 'on-accent text on accent-soft',
            example: <PairSample fg="color-on-accent" bg="color-accent-soft" values={values} />,
            why: 'Not a pair: the soft fill is meant for dark text, and light text on it is far below 4.5:1.',
          }}
        />
      </TokenSection>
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
                <TokenTools name={`cl-${name}`} />
              </li>
            ))}
          </ul>
        </TokenSection>
      ))}
      <ContrastMatrix values={values} />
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
const colorsPlay: NonNullable<Story['play']> = async ({ canvas, canvasElement }) => {
  await expect(canvas.getAllByText('Pass')).toHaveLength(pairs.length)
  await expect(canvas.queryAllByText('Fail')).toHaveLength(0)
  // The groups above are typed by hand: a colour token missing from them has no swatch, so the count catches it.
  await expect(canvasElement.querySelectorAll('.tokdoc__swatch').length).toBe(colorNames.length)
  // Every colour has a copy button named after what it copies, and every pair has its one cell in the matrix.
  await expect(canvas.getAllByRole('button', { name: /^Copy var\(--cl-color-/ })).toHaveLength(colorNames.length)
  await expect(canvasElement.querySelectorAll('.tokdoc__matrix [data-pair]')).toHaveLength(pairs.length)
  const matrix = canvas.getByRole('table', { name: /^Colour on top/ })
  await expect(matrix.querySelectorAll('th[scope="row"]')).toHaveLength(textRows.length + nonTextRows.length)
  await expect(matrix.querySelectorAll('th[scope="col"]')).toHaveLength(matrixColumns.length)
  // The cell of text on surface reads its ratio and its result, in that order.
  await expect(matrix.querySelector('[data-pair="color-text color-surface"]')?.textContent).toMatch(/^\d+\.\d\d:1Pass$/)
  // The list of links at the top goes to every section, and each link has a target.
  const links = within(canvas.getByRole('navigation', { name: 'On this page' })).getAllByRole('link')
  await expect(links).toHaveLength(colorGroups.length + 2)
  for (const link of links) await expect(canvasElement.querySelector(link.getAttribute('href') ?? '#none')).not.toBeNull()
  // "Used by" is folded: a closed <details> under each used token, its summary a count.
  await expect(canvasElement.querySelector('details.tokdoc__used:not([open]) summary')?.textContent).toMatch(/^Used by \d+ component/)
  // The Don't sample really is below 4.5:1 in this theme, and the Do sample above it.
  const shown = [...canvasElement.querySelectorAll('.tokdoc__example p:not(.tokdoc__why)')].map((p) => parseFloat(p.textContent?.split(': ')[1] ?? ''))
  await expect(shown[0]).toBeGreaterThanOrEqual(TEXT)
  await expect(shown[1]).toBeLessThan(TEXT)
}

export const Colors: Story = {
  render: (_args, { globals }) => <ColorDocs theme={globals.theme === 'dark' ? 'dark' : 'light'} />,
  play: colorsPlay,
}

export const ColorsDark: Story = { ...Colors, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The value printed under --cl-color-accent in the rendered card, and the value the browser computes on <html>.
const shownAccent = (canvasElement: HTMLElement) => {
  const card = [...canvasElement.querySelectorAll('li')].find((li) => li.querySelector('.tokdoc__swatch') && li.querySelector('code')?.textContent === '--cl-color-accent')
  return card?.querySelectorAll('code')[1]?.textContent ?? ''
}
const computedAccent = () => getComputedStyle(document.documentElement).getPropertyValue('--cl-color-accent').trim()

// A palette changes the values the page shows: the swatch, the computed accent and the badges all follow the palette.
const paletteColorsPlay = (palette: Exclude<PaletteName, 'default'>, theme: 'light' | 'dark'): NonNullable<Story['play']> => async (context) => {
  await colorsPlay(context)
  const expected = PALETTES[palette][theme]['cl-color-accent']
  await expect(shownAccent(context.canvasElement)).toBe(expected)
  await expect(computedAccent()).toBe(expected)
}

export const ColorsBrick: Story = { ...Colors, globals: { palette: 'brick', theme: 'light' }, play: paletteColorsPlay('brick', 'light'), tags: ['!dev', '!autodocs'] }

export const ColorsInkDark: Story = { ...Colors, globals: { palette: 'ink', theme: 'dark' }, play: paletteColorsPlay('ink', 'dark'), tags: ['!dev', '!autodocs'] }

// The theme seam: data-theme on an ancestor decides every colour a component sees.
// Palette is locked to default: a palette on <html> is inline and beats the data-theme block.
// Test-only stories (tags: ['!dev', '!autodocs']): hidden from the sidebar, still run by npm test and listed in index.json.
export const ThemeSwitch: Story = {
  tags: ['!dev', '!autodocs'],
  globals: { palette: 'default' },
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
