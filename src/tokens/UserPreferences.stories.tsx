import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { expect, within } from 'storybook/test'
import { Badge } from '../components/Badge/Badge'
import { Button } from '../components/Button/Button'
import { Select } from '../components/Select/Select'
import { Switch } from '../components/Switch/Switch'
import { declarations, rulesOf } from './cssRules'
import { componentAndTemplateCss } from './cssSources'
import { LIGHT, parseBlock } from './parse'
import { TokenPage, TokenSection } from './TokenDocs'
import tokensCss from './tokens.css?raw'

// What each user preference changes, read from the component and template CSS at build time, with a live example that
// reacts to the preference in this browser. check:browser turns each preference on (emulateMedia) and measures the change.
const rules = rulesOf(componentAndTemplateCss)

// The files with rules inside a query that matches `pattern`, and how many rules each has there.
const filesUnder = (pattern: RegExp) => {
  const counts = new Map<string, number>()
  for (const rule of rules) if (rule.at.some((at) => pattern.test(at))) counts.set(rule.file, (counts.get(rule.file) ?? 0) + 1)
  return [...counts].map(([file, count]) => ({ file, count })).sort((a, b) => a.file.localeCompare(b.file))
}

// 200% text: the text sizes are rem tokens, and no component or template sets a font size in px.
const textTokens = Object.entries(parseBlock(tokensCss, LIGHT)).filter(([name]) => name.startsWith('cl-text-'))
const pxFontSizes = rules.flatMap((rule) =>
  declarations(rule)
    .filter(([property, value]) => (property === 'font-size' || property === 'font') && /\d(\.\d+)?px\b/.test(value))
    .map(([property, value]) => `${rule.selector} (${rule.file}): ${property}: ${value}`),
)
const emQueries = [...new Set(rules.flatMap((rule) => rule.at).filter((at) => /\d(\.\d+)?(em|rem)\b/.test(at)))]
const pxQueries = [...new Set(rules.flatMap((rule) => rule.at).filter((at) => /\d(\.\d+)?px\b/.test(at)))]
const colourSchemes = [...tokensCss.matchAll(/color-scheme:\s*(\w+)/g)].map((match) => match[1])

type Preference = {
  id: string
  name: string
  media: string
  pattern: RegExp
  supported: boolean
  changes: ReactNode
  example: ReactNode
}

// The live state of a media query in this browser, kept up to date.
function useMedia(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const list = matchMedia(query)
    const update = () => setMatches(list.matches)
    update()
    list.addEventListener('change', update)
    return () => list.removeEventListener('change', update)
  }, [query])
  return matches
}

function Live({ media }: { media: string }) {
  const on = useMedia(media)
  return (
    <p className="tokdoc__measured" data-live={media} data-on={on}>
      In this browser now: <code>{media}</code> is {on ? 'on' : 'off'}.
    </p>
  )
}

const PREFERENCES: Preference[] = [
  {
    id: 'reduced-motion',
    name: 'Reduced motion',
    media: '(prefers-reduced-motion: reduce)',
    pattern: /prefers-reduced-motion/,
    supported: true,
    changes:
      'Transitions and animations stop: a Tab underline, a Switch knob, a Dialog and an Alert change in place, and the busy Button shows a still ring instead of a spinning one. Nothing that carries meaning is lost.',
    example: (
      <Button loading className="tokdoc__pref-spinner">
        Saving
      </Button>
    ),
  },
  {
    id: 'forced-colors',
    name: 'Forced colours (Windows High Contrast)',
    media: '(forced-colors: active)',
    pattern: /forced-colors/,
    supported: true,
    changes:
      'The browser replaces every colour with the system ones. The components keep what colour alone would lose: borders and outlines instead of fills and shadows, a ring for focus, system colours (CanvasText, Highlight, GrayText) for the Select arrow, the Switch knob, the Tabs underline and disabled controls.',
    example: (
      <Select label="Language" defaultValue="en">
        <option value="en">English</option>
        <option value="nl">Nederlands</option>
      </Select>
    ),
  },
  {
    id: 'contrast',
    name: 'More contrast',
    media: '(prefers-contrast: more)',
    pattern: /prefers-contrast/,
    supported: false,
    changes:
      'Not supported: no rule reads it, so nothing changes. The palette already meets WCAG AA everywhere (4.5:1 for text, 3:1 for borders and the focus ring); a higher-contrast variant is an open question in the PRD.',
    example: <Switch label="Product updates" defaultChecked />,
  },
  {
    id: 'color-scheme',
    name: 'Colour scheme (light or dark)',
    media: '(prefers-color-scheme: dark)',
    pattern: /prefers-color-scheme/,
    supported: false,
    changes: (
      <>
        Not followed by itself: no rule reads <code>prefers-color-scheme</code>. The theme is the app&apos;s choice,{' '}
        <code>data-theme=&quot;dark&quot;</code> on any box, and tokens.css sets <code>color-scheme</code> to match (
        {colourSchemes.join(' and ')}), so native scroll bars and form parts follow the theme. An app that wants the system
        setting reads the query and sets <code>data-theme</code> itself.
      </>
    ),
    example: <ThemeNow />,
  },
  {
    id: 'transparency',
    name: 'Reduced transparency',
    media: '(prefers-reduced-transparency: reduce)',
    pattern: /prefers-reduced-transparency/,
    supported: false,
    changes:
      'Not supported: no rule reads it, so nothing changes. Only one surface is see-through: the Dialog backdrop, a scrim at 60% over the page. Surfaces, menus and cards are opaque.',
    example: (
      <Badge variant="info" variantLabel="">
        Opaque surfaces
      </Badge>
    ),
  },
]

function ThemeNow() {
  const [theme, setTheme] = useState('')
  useEffect(() => {
    const read = () => setTheme(document.querySelector('[data-theme]')?.getAttribute('data-theme') ?? 'light (no data-theme)')
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  return (
    <p className="tokdoc__measured" data-theme-now={theme}>
      The theme of this page now: {theme}.
    </p>
  )
}

function TextSizeNow() {
  const [size, setSize] = useState({ root: 0, button: 0 })
  useEffect(() => {
    const read = () => {
      const button = document.querySelector('.tokdoc__pref-text button')
      setSize({ root: parseFloat(getComputedStyle(document.documentElement).fontSize), button: button ? parseFloat(getComputedStyle(button).fontSize) : 0 })
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(document.body)
    return () => observer.disconnect()
  }, [])
  return (
    <p className="tokdoc__measured" data-text-now={size.root}>
      Text in this page now: root {size.root}px ({Math.round((size.root / 16) * 100)}%), the Button below {size.button}px.
    </p>
  )
}

function Files({ pattern }: { pattern: RegExp }) {
  const files = filesUnder(pattern)
  if (files.length === 0) return <p className="tokdoc__use">No rule in any component or template.</p>
  const total = files.reduce((sum, file) => sum + file.count, 0)
  return (
    <>
      <p className="tokdoc__use">
        {total} {total === 1 ? 'rule' : 'rules'} in {files.length} {files.length === 1 ? 'file' : 'files'}:
      </p>
      <ul className="tokdoc__counts">
        {files.map(({ file, count }) => (
          <li key={file}>
            {file}: {count}
          </li>
        ))}
      </ul>
    </>
  )
}

function PreferenceDocs() {
  return (
    <TokenPage
      title="User preferences"
      intro="Settings people choose in their system or browser, and what the components do with each. The rule counts are read from the component and template CSS; each example below reacts to the setting in this browser."
    >
      <TokenSection title="At a glance">
        <ul className="tokdoc__counts">
          {PREFERENCES.map((preference) => (
            <li key={preference.id} data-preference-status={preference.id}>
              {preference.name}:{' '}
              <Badge variant={preference.supported ? 'success' : 'info'} variantLabel="">
                {preference.supported ? 'Supported' : 'Not supported'}
              </Badge>
            </li>
          ))}
          <li data-preference-status="text">
            200% text and zoom:{' '}
            <Badge variant="success" variantLabel="">
              Supported
            </Badge>
          </li>
        </ul>
      </TokenSection>
      {PREFERENCES.map((preference) => (
        <TokenSection key={preference.id} title={preference.name}>
          <div className="tokdoc__pref" data-preference={preference.id}>
            <p>
              <code>@media {preference.media}</code>
            </p>
            <p>{preference.changes}</p>
            <Files pattern={preference.pattern} />
            <Live media={preference.media} />
            <div className="tokdoc__pref-example">{preference.example}</div>
          </div>
        </TokenSection>
      ))}
      <TokenSection title="200% text and zoom">
        <div className="tokdoc__pref" data-preference="text">
          <p>
            Text sizes are rem tokens, so they follow the browser&apos;s text size; breakpoints and container queries are in em,
            so a layout changes with the text as well as the width. Zoom scales everything, which the 320 px rule covers (see
            Layout &amp; Reflow).
          </p>
          <ul className="tokdoc__counts">
            {textTokens.map(([name, value]) => (
              <li key={name}>
                <code>--{name}</code>: {value}
              </li>
            ))}
          </ul>
          <p className="tokdoc__use" data-px-fonts={pxFontSizes.length}>
            Font sizes in px in the components and templates: {pxFontSizes.length}
            {pxFontSizes.length > 0 && ` (${pxFontSizes.join('; ')})`}. Queries in em or rem: {emQueries.length}; in px: {pxQueries.length}
            {pxQueries.length > 0 && ` (${pxQueries.join('; ')})`}.
          </p>
          <TextSizeNow />
          <div className="tokdoc__pref-example tokdoc__pref-text">
            <Button>Save settings</Button>
          </div>
        </div>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/User preferences',
  component: PreferenceDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PreferenceDocs>

export default meta
type Story = StoryObj<typeof meta>

// The counts come from the CSS: reduced motion and forced colours have rules, the three others none, and no font size
// is in px. The live lines read matchMedia; check:browser turns each preference on and proves what changes.
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    for (const preference of PREFERENCES) {
      const section = within(canvasElement.querySelector(`[data-preference="${preference.id}"]`) as HTMLElement)
      const files = filesUnder(preference.pattern)
      await expect(files.length > 0).toBe(preference.supported)
      if (!preference.supported) await expect(section.getByText(/^Not (supported|followed by itself)/)).toBeVisible()
      await expect(section.getByText(/^In this browser now:/)).toHaveTextContent(matchMedia(preference.media).matches ? 'is on.' : 'is off.')
    }
    await expect(filesUnder(/prefers-reduced-motion/).length).toBeGreaterThan(5)
    await expect(filesUnder(/forced-colors/).length).toBeGreaterThan(5)
    await expect(pxFontSizes).toEqual([])
    await expect(pxQueries).toEqual([])
    await expect(textTokens.every(([, value]) => value.endsWith('rem'))).toBe(true)
    await expect(canvas.getAllByText('Not supported')).toHaveLength(PREFERENCES.filter((preference) => !preference.supported).length)
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
