import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { Table } from '../components/Table/Table'
import dashboardCss from '../templates/Dashboard/Dashboard.css?raw'
import { SIMULATIONS, filterValues, simulate } from './colourVision'
import { contrastRatio } from './contrast'
import { declared, readRules } from './cssRules'
import { pairs } from './pairs'
import { DARK, LIGHT, parseBlock } from './parse'
import { PALETTE_TOKENS, PALETTES, type PaletteName, shownRatio } from './palettes'
import { DoDont, TokenPage, TokenSection, TokenTools } from './TokenDocs'
import tokensCss from './tokens.css?raw'

// The chart colours: what each series is for, their contrast in every palette and mode (from pairs.ts), and how they
// look to people with colour vision deficiencies (SVG filters, the same matrices the test checks).
const CHART_TOKENS = PALETTE_TOKENS.filter((token) => token.startsWith('cl-color-chart-'))
const CHART_PAIRS = pairs.filter(([fg]) => fg.startsWith('color-chart-'))

type Theme = 'light' | 'dark'
const light = parseBlock(tokensCss, LIGHT)
const dark = { ...light, ...parseBlock(tokensCss, DARK) }
const valuesOf = (name: PaletteName, theme: Theme): Record<string, string> =>
  name === 'default' ? (theme === 'dark' ? dark : light) : { ...(theme === 'dark' ? dark : light), ...PALETTES[name][theme] }
const SETS = (Object.keys(PALETTES) as PaletteName[]).flatMap((name) => (['light', 'dark'] as Theme[]).map((theme) => ({ name, theme, values: valuesOf(name, theme) })))

// The Dashboard's series, read from its CSS: which rules use each chart colour, and the legend shape of each series.
const dashboardRules = readRules('Dashboard.css', dashboardCss)
const usesOf = (token: string) => dashboardRules.filter((rule) => rule.body.includes(`var(--${token})`)).map((rule) => rule.selector)
const shapeOf = (n: number) => {
  const swatch = dashboardRules.find((rule) => rule.selector === `.dash__swatch--${n}`)
  if (!swatch) return 'none'
  if (declared(swatch, 'clip-path')?.startsWith('polygon')) return 'diamond'
  if (declared(swatch, 'border-radius') === '50%') return 'filled circle'
  if (declared(swatch, 'border')) return 'hollow square'
  return 'filled square'
}

const ROLES = [
  'The main series: the measure the chart is about (issues opened, active projects). The colour furthest from the card in lightness, in both themes (darker in light, lighter in dark).',
  'The series compared with the first (issues resolved). Drawn hollow in bars, so it differs from series 1 by shape as well.',
  'A third series or the rest of a whole (paused projects). A diamond in legends and a thinner band in the donut.',
]

// Ratios a person with each colour vision sees, for the touching pairs, in one palette and mode.
const simulatedRatios = (values: Record<string, string>) =>
  SIMULATIONS.map((simulation) => {
    const seen = (token: string) => simulate(values[`cl-${token}`], simulation.matrix)
    return {
      simulation,
      ratios: CHART_PAIRS.map(([fg, bg]) => ({ fg, bg, ratio: contrastRatio(seen(fg), seen(bg)) })),
      twoThree: contrastRatio(seen('color-chart-2'), seen('color-chart-3')),
    }
  })

const label = (token: string) => token.replace('color-', '')

function Marker({ n }: { n: number }) {
  return <span className={`tokdoc__marker tokdoc__marker--${n}`} aria-hidden="true" />
}

// A small bar chart with a legend in data order and direct labels, the way the Dashboard draws its series.
function SampleChart() {
  const series = [
    { n: 1, name: 'Opened', value: 18 },
    { n: 2, name: 'Resolved', value: 14 },
    { n: 3, name: 'Waiting', value: 6 },
  ]
  return (
    <div className="tokdoc__chart">
      <div className="tokdoc__chart-bars" aria-hidden="true">
        {series.map(({ n, value, name }) => (
          <span key={n} className="tokdoc__chart-col">
            <span className="tokdoc__chart-value">{value}</span>
            <span className={`tokdoc__chart-bar tokdoc__chart-bar--${n}`} style={{ blockSize: `${value / 3}rem` }} />
            <span className="tokdoc__chart-name">{name}</span>
          </span>
        ))}
      </div>
      <ul className="tokdoc__legend" aria-label="Legend">
        {series.map(({ n, name, value }) => (
          <li key={n}>
            <Marker n={n} />
            {name} {value}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SimulationFilters() {
  return (
    <svg className="visually-hidden" aria-hidden="true" focusable="false">
      {SIMULATIONS.map(({ id, matrix }) => (
        <filter key={id} id={`tokdoc-${id}`} colorInterpolationFilters="linearRGB">
          <feColorMatrix type="matrix" values={filterValues(matrix)} />
        </filter>
      ))}
    </svg>
  )
}

function DataVizDocs({ theme = 'light' }: { theme?: Theme }) {
  const current = theme === 'dark' ? dark : light
  return (
    <TokenPage
      title="Data visualization"
      intro={`How to use the ${CHART_TOKENS.length} chart colours: which series gets which, the contrast each has in every palette and mode, and why a chart never rests on colour alone. Shown in the ${theme} theme.`}
    >
      <SimulationFilters />
      <TokenSection title="Series and their order">
        <p>
          Use the colours in order: one series gets chart-1, two get chart-1 and chart-2, three get all three. Keep the same
          series on the same colour across charts, and the legend in the order of the data.
        </p>
        <ol className="tokdoc__grid">
          {CHART_TOKENS.map((token, index) => (
            <li key={token} className="tokdoc__card" data-series={index + 1}>
              <span className="tokdoc__series">
                <span className="tokdoc__series-swatch" style={{ background: `var(--${token})` }} aria-hidden="true" />
                <Marker n={index + 1} />
              </span>
              <p>
                <code>--{token}</code> <code>{current[token]}</code>
              </p>
              <p className="tokdoc__use">{ROLES[index]}</p>
              <p className="tokdoc__use" data-shape={shapeOf(index + 1)}>
                Legend shape in the Dashboard: {shapeOf(index + 1)}. Used there by {usesOf(token).join(', ')}.
              </p>
              <TokenTools name={token} />
            </li>
          ))}
        </ol>
      </TokenSection>

      <TokenSection title="Contrast in every palette and mode">
        <p>
          Each series is at least 3:1 against the card it sits on (WCAG 1.4.11), and series 1 is at least 3:1 from the series
          it touches (bars put 1 beside 2, the donut 1 beside 3). Series 2 and 3 never touch; they differ by hue and shape. The
          pairs come from <code>pairs.ts</code>, which <code>tokens.test.ts</code> and <code>palettes.test.ts</code> check.
        </p>
        <Table
          caption="Chart contrast, per palette and mode"
          columns={[
            { id: 'set', header: 'Palette, mode', rowHeader: true, cell: (row) => `${PALETTES[row.name].label}, ${row.theme}` },
            ...CHART_PAIRS.map(([fg, bg, min]) => ({
              id: `${fg}-${bg}`,
              header: `${label(fg)} on ${label(bg)}`,
              cell: (row: (typeof SETS)[number]) => {
                const ratio = contrastRatio(row.values[`cl-${fg}`], row.values[`cl-${bg}`])
                return (
                  <span data-ratio={ratio >= min ? 'pass' : 'fail'}>
                    {shownRatio(ratio)}:1 {ratio >= min ? '✓' : `✗ below ${min}:1`}
                  </span>
                )
              },
            })),
          ]}
          rows={SETS}
          rowKey={(row) => `${row.name}-${row.theme}`}
          narrow="scroll"
        />
      </TokenSection>

      <TokenSection title="Never colour alone">
        <DoDont
          rule="Every series has a shape and a name of its own, next to the data: a filled circle, a hollow square, a diamond, and a direct label or a legend."
          good={{ title: 'Shapes, direct labels and a legend in data order', example: <SampleChart />, why: 'Readable in grey, in print and with any colour vision: the shape and the name say which bar is which.' }}
          bad={{
            title: 'Three dots that differ only in colour',
            example: (
              <ul className="tokdoc__legend" aria-label="Legend">
                {CHART_TOKENS.map((token) => (
                  <li key={token}>
                    <span className="tokdoc__marker tokdoc__marker--plain" style={{ background: `var(--${token})` }} aria-hidden="true" />
                    {token === 'cl-color-chart-1' ? 'Opened' : token === 'cl-color-chart-2' ? 'Resolved' : 'Waiting'}
                  </li>
                ))}
              </ul>
            ),
            why: 'Series 2 and 3 have the same lightness (about 1:1). In grey, or with red-green colour blindness, these two dots look alike.',
          }}
        />
        <DoDont
          rule="The legend lists the series in the order the chart draws them: left to right, or clockwise from the top."
          good={{
            title: 'Legend: Opened, Resolved, Waiting',
            example: (
              <ul className="tokdoc__legend" aria-label="Legend">
                {[1, 2, 3].map((n) => (
                  <li key={n}>
                    <Marker n={n} />
                    {['Opened', 'Resolved', 'Waiting'][n - 1]}
                  </li>
                ))}
              </ul>
            ),
            why: 'Read in one pass: the first name is the first bar.',
          }}
          bad={{
            title: 'Legend: Waiting, Opened, Resolved',
            example: (
              <ul className="tokdoc__legend" aria-label="Legend">
                {[3, 1, 2].map((n) => (
                  <li key={n}>
                    <Marker n={n} />
                    {['Opened', 'Resolved', 'Waiting'][n - 1]}
                  </li>
                ))}
              </ul>
            ),
            why: 'The eye has to jump back and forth between the legend and the bars to match them.',
          }}
        />
      </TokenSection>

      <TokenSection title="Colour vision">
        <p>
          The sample chart through an SVG filter for each kind of colour blindness. The numbers are the same matrices applied
          to the {theme} colours: series 1 keeps a clear lightness step from 2 and 3 in each one, while 2 and 3 have about the
          same lightness everywhere, so their shapes and names tell them apart.
        </p>
        <ul className="tokdoc__grid tokdoc__sims">
          {simulatedRatios(current).map(({ simulation, ratios, twoThree }) => (
            <li key={simulation.id} className="tokdoc__card" data-simulation={simulation.id}>
              <p>
                <strong>{simulation.name}</strong> ({simulation.who})
              </p>
              <div style={{ filter: `url(#tokdoc-${simulation.id})` }} className="tokdoc__sim-stage">
                <span className="tokdoc__sim-swatches" aria-hidden="true">
                  {CHART_TOKENS.map((token) => (
                    <span key={token} className="tokdoc__sim-swatch" data-token={token} data-expected={simulate(current[token], simulation.matrix)} style={{ background: `var(--${token})` }} />
                  ))}
                </span>
                <SampleChart />
              </div>
              <ul className="tokdoc__counts">
                {ratios
                  .filter(({ bg }) => bg.startsWith('color-chart'))
                  .map(({ fg, bg, ratio }) => (
                    <li key={`${fg}${bg}`} data-pair={`${label(fg)}/${label(bg)}`} data-sim-ratio={ratio.toFixed(2)}>
                      {label(fg)} / {label(bg)}: {shownRatio(ratio)}:1
                    </li>
                  ))}
                <li data-pair="chart-2/chart-3">chart-2 / chart-3: {shownRatio(twoThree)}:1 (shape tells them apart)</li>
              </ul>
            </li>
          ))}
        </ul>
        <p className="tokdoc__note">
          Matrices: Machado, Oliveira and Fernandes (2009) at full severity, in linear RGB; achromatopsia uses the WCAG luminance
          weights. A simulation is a guide, not a person: check a new chart with people who have these kinds of colour vision.
        </p>
      </TokenSection>

      <TokenSection title="The Dashboard charts">
        <ul className="tokdoc__list">
          <li>Bars: Opened (chart-1, filled) and Resolved (chart-2, hollow), legend in the same order, each total in the legend.</li>
          <li>Donut: Active (chart-1, wide band) then Paused (chart-3, thin band), clockwise from the top, legend in that order.</li>
          <li>Line: one series in chart-3, named in the card title; the axis note says it starts at 200 ms.</li>
          <li>Trend lines: chart-2 and chart-3, each ending in its series shape; the card text carries the number.</li>
          <li>Every chart has a text alternative that states the finding, and a “Show data as a table” disclosure.</li>
        </ul>
        <p className="tokdoc__note">
          <code>check:browser</code> checks this in the rendered template: the legend order against the drawing order, a
          different legend shape for each series, and a name and a data table for every chart.
        </p>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Data visualization',
  component: DataVizDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof DataVizDocs>

export default meta
type Story = StoryObj<typeof meta>

// The page's claims, from the same numbers it shows: every chart pair passes in every palette and mode, every series has
// its own legend shape in the Dashboard CSS, and in every simulation series 1 keeps at least 2:1 from 2 and 3.
export const Default: Story = {
  render: (_args, { globals }) => <DataVizDocs theme={globals.theme === 'dark' ? 'dark' : 'light'} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelectorAll('[data-series]')).toHaveLength(CHART_TOKENS.length)
    await expect(canvasElement.querySelectorAll('[data-ratio="pass"]')).toHaveLength(SETS.length * CHART_PAIRS.length)
    await expect(canvasElement.querySelectorAll('[data-ratio="fail"]')).toHaveLength(0)
    const shapes = [...canvasElement.querySelectorAll<HTMLElement>('[data-shape]')].map((element) => element.dataset.shape)
    await expect(new Set(shapes).size).toBe(CHART_TOKENS.length)
    await expect(shapes).not.toContain('none')
    for (const set of SETS) {
      for (const { ratios } of simulatedRatios(set.values)) {
        for (const { bg, ratio } of ratios) if (bg.startsWith('color-chart')) await expect(ratio).toBeGreaterThanOrEqual(2)
      }
    }
    await expect(canvasElement.querySelectorAll('[data-simulation]')).toHaveLength(SIMULATIONS.length)
    await expect(within(canvasElement.querySelector('[data-simulation="achromatopsia"]') as HTMLElement).getByText(/chart-2 \/ chart-3/)).toBeVisible()
    await expect(canvas.getAllByText("Don't:")).toHaveLength(2)
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
