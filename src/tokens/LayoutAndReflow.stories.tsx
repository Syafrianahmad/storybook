import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useId, useRef, useState } from 'react'
import { expect, fireEvent, waitFor } from 'storybook/test'
import { TokenPage, TokenSection } from './TokenDocs'
import docsCss from './TokenDocs.css?raw'

// Every width, grid and query on this page is read from the CSS sources at build time, so the page cannot drift from
// them. The only numbers typed here are the reflow rule itself (320 px, 200%) and the default text size (16px).

const sources: Record<string, string> = {
  ...(import.meta.glob(['../components/*/*.css', '../templates/*/*.css'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>),
  '../tokens/TokenDocs.css': docsCss,
}
const fileName = (path: string) => path.split('/').pop() ?? path
// The component style sheets, by file name: their widths are guards, never a page's width.
const componentFiles = new Set(Object.keys(sources).filter((path) => path.includes('/components/')).map(fileName))

type Rule = { file: string; at: string[]; selector: string; body: string }

// A small CSS reader: comments out, then each `prelude { ... }` block, recursing into @media, @container and @supports.
// ponytail: enough for these files (no strings with braces in them); not a general CSS parser.
function readRules(file: string, text: string, at: string[] = []): Rule[] {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '')
  const rules: Rule[] = []
  let index = 0
  while (index < css.length) {
    const open = css.indexOf('{', index)
    if (open < 0) break
    let depth = 1
    let close = open + 1
    while (close < css.length && depth > 0) {
      if (css[close] === '{') depth++
      else if (css[close] === '}') depth--
      close++
    }
    const prelude = css.slice(index, open).trim()
    const body = css.slice(open + 1, close - 1)
    if (/^@(media|container|supports)\b/.test(prelude)) rules.push(...readRules(file, body, [...at, prelude]))
    else if (!prelude.startsWith('@')) rules.push({ file, at, selector: prelude.replace(/\s+/g, ' '), body })
    index = close
  }
  return rules
}

const allRules = Object.entries(sources).flatMap(([path, text]) => readRules(fileName(path), text))
const declared = (rule: Rule, property: string) => rule.body.match(new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;]+)`))?.[1].trim()

const maxWidthOf = (rule: Rule) => declared(rule, 'max-width') ?? declared(rule, 'max-inline-size')

// A page width: in a template's or the docs' style sheet (never a component's), on a root class (one class, no __
// part, outside any query), a fixed length (rem, em, ch or px, not a percentage), and centred (margin-inline: auto).
// Each part is read from the CSS, so a new template with its own width appears here without a list to update.
const LENGTH = /^\d+(\.\d+)?(rem|em|ch|px)$/
const pageWidths = allRules
  .filter((rule) => !componentFiles.has(rule.file) && /^\.[a-z]+$/.test(rule.selector) && rule.at.length === 0)
  .filter((rule) => declared(rule, 'margin-inline') === 'auto')
  .map((rule) => ({ rule, value: maxWidthOf(rule) }))
  .filter((entry): entry is { rule: Rule; value: string } => !!entry.value && LENGTH.test(entry.value))

// The components' guards: a 100% cap, so a component is never wider than the box it is put in. Not page widths.
const widthGuards = allRules.filter((rule) => componentFiles.has(rule.file) && maxWidthOf(rule) === '100%')
const LAYOUT_NAMES: Record<string, string> = { '.dash': 'Dashboard template', '.sf': 'Settings form template', '.tokdoc': 'Foundations pages' }
const toPx = (value: string) => (value.endsWith('rem') ? `${parseFloat(value) * 16}px at the default text size` : value)

// The grids the templates use, grouped by their column pattern.
const templateGrids = allRules
  .filter((rule) => /^(Dashboard|SettingsForm)\.css$/.test(rule.file))
  .map((rule) => ({ rule, columns: declared(rule, 'grid-template-columns') }))
  .filter((entry): entry is { rule: Rule; columns: string } => !!entry.columns)
const gridPatterns = [...new Set(templateGrids.map((grid) => grid.columns))].map((columns) => ({
  columns,
  uses: templateGrids.filter((grid) => grid.columns === columns),
}))
const describeGrid = (columns: string) =>
  columns === 'minmax(0, 1fr)'
    ? 'One column that may shrink below its content: the default, so nothing widens the page.'
    : /auto-fit|auto-fill/.test(columns)
      ? 'As many columns as fit, each at least the minimum or the whole width: cards wrap without a breakpoint.'
      : /^repeat\(\d+/.test(columns)
        ? 'A fixed number of equal columns (a chart, or the content area from the breakpoint on).'
        : 'A fixed side column and the rest, from the breakpoint on.'

// Breakpoints and container queries, without the preference queries (motion, forced colours), which are listed apart.
const PREFERENCE = /prefers-|forced-colors|hover:/
const layoutQueries = [
  ...new Map(
    allRules
      .filter((rule) => rule.at.some((at) => !PREFERENCE.test(at)))
      .map((rule) => {
        const at = rule.at.find((query) => !PREFERENCE.test(query))!
        return [`${rule.file} ${at}`, { file: rule.file, at, selectors: allRules.filter((other) => other.file === rule.file && other.at.includes(at)).map((other) => other.selector) }]
      }),
  ).values(),
]
const preferenceFiles = (pattern: RegExp) => [...new Set(allRules.filter((rule) => rule.at.some((at) => pattern.test(at))).map((rule) => rule.file))]
const containers = allRules
  .map((rule) => ({ rule, value: declared(rule, 'container') }))
  .filter((entry): entry is { rule: Rule; value: string } => !!entry.value)

// The Dashboard's metric cards: the auto-fit grid from Dashboard.css, in a box whose width a slider sets.
const autoFit = templateGrids.find((grid) => /auto-fit/.test(grid.columns))

function GridDemo() {
  const id = useId()
  const [percent, setPercent] = useState(100)
  const [measure, setMeasure] = useState({ width: 0, columns: 0 })
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = box.current
    if (!element) return
    const read = () => {
      const tracks = getComputedStyle(element).gridTemplateColumns.split(' ').filter(Boolean).length
      setMeasure({ width: Math.round(element.getBoundingClientRect().width), columns: tracks })
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  if (!autoFit) return null
  return (
    <div className="tokdoc__demo">
      <p>
        <code>{autoFit.rule.selector}</code> in {autoFit.rule.file}: <code>grid-template-columns: {autoFit.columns}</code>
      </p>
      <label htmlFor={id} className="tokdoc__slider">
        Width of the box: {percent}%
      </label>
      <input
        id={id}
        className="tokdoc__range"
        type="range"
        min={20}
        max={100}
        step={5}
        value={percent}
        onChange={(event) => setPercent(Number(event.target.value))}
      />
      <p role="status" className="tokdoc__measured">
        {measure.columns} {measure.columns === 1 ? 'column' : 'columns'} at {measure.width} px
      </p>
      <div ref={box} className="tokdoc__fit" style={{ gridTemplateColumns: autoFit.columns, inlineSize: `${percent}%` }}>
        {['Active projects', 'Open issues', 'Uptime', 'Deploys'].map((label) => (
          <div key={label} className="tokdoc__fit-cell">
            {label}
          </div>
        ))}
      </div>
    </div>
  )
}

// What this page measures now: the viewport, the root text size and any sideways scroll.
function LiveReflow() {
  const [now, setNow] = useState({ width: 0, font: 0, overflow: 0 })
  useEffect(() => {
    const read = () => {
      const root = document.documentElement
      setNow({ width: root.clientWidth, font: parseFloat(getComputedStyle(root).fontSize), overflow: root.scrollWidth - root.clientWidth })
    }
    read()
    window.addEventListener('resize', read)
    const observer = new ResizeObserver(read)
    observer.observe(document.body)
    return () => {
      window.removeEventListener('resize', read)
      observer.disconnect()
    }
  }, [])
  return (
    <p className="tokdoc__measured">
      This page now: {now.width} px wide, text at {now.font}px ({Math.round((now.font / 16) * 100)}%), {now.overflow > 0 ? `${now.overflow} px of sideways scroll` : 'no sideways scroll'}.
    </p>
  )
}

function LayoutDocs() {
  return (
    <TokenPage
      title="Layout & Reflow"
      intro="How wide pages get, the grids the templates use, the few breakpoints and container queries there are, and the 320 px rule. Every width and query here is read from the CSS sources."
    >
      <TokenSection title="Page widths">
        <p>A page centres in its maximum width; below it, the page is the screen's width and its columns shrink.</p>
        <ul className="tokdoc__grid">
          {pageWidths.map(({ rule, value }) => (
            <li key={`${rule.file}${rule.selector}`} className="tokdoc__card" data-page-width={value} data-selector={rule.selector} data-file={rule.file}>
              <p>{LAYOUT_NAMES[rule.selector] ?? rule.selector}</p>
              <p>
                <code>{rule.selector}</code> in {rule.file}
              </p>
              <p>
                <code>{value}</code>
              </p>
              <p className="tokdoc__use">{toPx(value)}</p>
            </li>
          ))}
        </ul>
        <p className="tokdoc__note">
          Components never grow past their container: {widthGuards.map((rule) => `${rule.selector} (${rule.file})`).join(', ')} cap
          their width at 100%, so they shrink with the box they are in rather than set a width of their own.
        </p>
      </TokenSection>
      <TokenSection title="Grids in the templates">
        <p>
          Columns are <code>minmax(0, 1fr)</code> or an auto-fit grid, so content can shrink and cards wrap on their own. A
          breakpoint is used only where a side column appears.
        </p>
        <ul className="tokdoc__grid">
          {gridPatterns.map(({ columns, uses }) => (
            <li key={columns} className="tokdoc__card">
              <p>
                <code>{columns}</code>
              </p>
              <p className="tokdoc__use">{describeGrid(columns)}</p>
              <p className="tokdoc__use">
                Used by {uses.length} {uses.length === 1 ? 'rule' : 'rules'}: {uses.map((use) => `${use.rule.selector}${use.rule.at.length ? ` (${use.rule.at.join(', ')})` : ''}`).join('; ')}
              </p>
            </li>
          ))}
        </ul>
        <GridDemo />
      </TokenSection>
      <TokenSection title="Breakpoints and container queries">
        <p>
          A container query follows the box a component sits in, so the same Table stacks in a narrow card on a wide screen.
          Queries in <code>em</code> follow the text size as well.
        </p>
        <ul className="tokdoc__grid">
          {layoutQueries.map((query) => (
            <li key={`${query.file}${query.at}`} className="tokdoc__card">
              <p>
                <code>{query.at}</code>
              </p>
              <p>{query.file}</p>
              <p className="tokdoc__use">Changes {query.selectors.join(', ')}</p>
            </li>
          ))}
        </ul>
        <p className="tokdoc__note">
          Containers: {containers.map(({ rule, value }) => `${value} on ${rule.selector} (${rule.file})`).join('; ')}. Tabs needs no
          query: it measures its tabs and wraps them when two cannot sit side by side.
        </p>
        <p className="tokdoc__note">
          Preference queries: reduced motion in {preferenceFiles(/prefers-reduced-motion/).length} files, forced colours in{' '}
          {preferenceFiles(/forced-colors/).length} files.
        </p>
      </TokenSection>
      <TokenSection title="320 px with 200% text">
        <p>
          Every page works on a screen 320 CSS px wide with text at 200% (WCAG 1.4.10 and 1.4.4): no sideways scroll for the
          page, no word split inside, nothing cut off. Only a wide table or code may scroll, inside its own box that a keyboard
          can reach.
        </p>
        <LiveReflow />
        <ol className="tokdoc__list">
          <li>In the browser's developer tools, turn on the device toolbar and set the width to 320.</li>
          <li>Set the text size to 200% (or the root font size to 32px), then reload.</li>
          <li>Scroll the whole page: nothing may move sideways, and every word stays whole.</li>
          <li>Press Tab through it: the focus ring is always on screen.</li>
          <li>
            <code>npm run check:browser</code> does this for every component, template and Foundations story at 640 px and
            320 px, and for the templates with 32px text.
          </li>
        </ol>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Layout & Reflow',
  component: LayoutDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof LayoutDocs>

export default meta
type Story = StoryObj<typeof meta>

// The values come from the sources: the page widths, the Dashboard's breakpoint and the Table's container query.
// Page widths are fixed lengths from template and docs style sheets only: a component's 100% guard (Alert, Badge,
// Table) once showed up there as a page width. The slider is a real range input: narrowing the box lowers the columns.
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const cards = [...canvasElement.querySelectorAll<HTMLElement>('[data-page-width]')]
    const componentSelectors = new Set(allRules.filter((rule) => componentFiles.has(rule.file)).map((rule) => rule.selector))
    await expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      await expect(card.dataset.pageWidth).toMatch(LENGTH)
      await expect(card.dataset.pageWidth).not.toMatch(/%/)
      await expect(componentFiles.has(card.dataset.file ?? '')).toBe(false)
      await expect(componentSelectors.has(card.dataset.selector ?? '')).toBe(false)
    }
    // The known pages are there; a new template may add one.
    await expect(cards.map((card) => card.dataset.selector)).toEqual(expect.arrayContaining(['.dash', '.sf', '.tokdoc']))
    await expect(canvas.getByText('Dashboard template')).toBeVisible()
    await expect(canvas.getByText('Settings form template')).toBeVisible()
    await expect(canvas.getByText(/^Components never grow past their container/)).toHaveTextContent('.alert (Alert.css)')
    await expect(canvas.getAllByText('@media (width >= 64rem)').length).toBeGreaterThan(0)
    await expect(canvas.getByText('@container cl-table (width < 24em)')).toBeVisible()
    const slider = canvas.getByRole('slider', { name: /Width of the box/ })
    const status = canvasElement.querySelector('.tokdoc__measured[role="status"]') as HTMLElement
    const columns = () => parseInt(status.textContent ?? '0')
    await waitFor(() => expect(columns()).toBeGreaterThan(1))
    const wide = columns()
    // user-event cannot press keys on a range input; check:browser presses real ones.
    fireEvent.change(slider, { target: { value: '20' } })
    await waitFor(() => expect(columns()).toBeLessThan(wide))
    await expect(slider).toHaveValue('20')
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' } }
