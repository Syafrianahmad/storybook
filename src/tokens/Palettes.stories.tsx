import type { Meta, StoryObj } from '@storybook/react-vite'
import { useId } from 'react'
import { expect } from 'storybook/test'
import { Button } from '../components/Button/Button'
import { TextField } from '../components/TextField/TextField'
import { DARK, LIGHT, parseBlock } from './parse'
import { cssVars, PALETTE_TOKENS, PALETTES, type PaletteName, shownRatio, summarisePairs } from './palettes'
import { TokenPage } from './TokenDocs'
import tokensCss from './tokens.css?raw'

// The chart series, read from the palette tokens, so a series added or removed there is drawn here too.
const CHART_TOKENS = PALETTE_TOKENS.filter((token) => token.startsWith('cl-color-chart-'))

type Theme = 'light' | 'dark'

const names = Object.keys(PALETTES) as PaletteName[]

// `default` is whatever tokens.css says for the theme; the other palettes come from PALETTES.
// Each card sets all of these inline, so `default` does not inherit a palette chosen in the toolbar.
const valuesOf = (name: PaletteName, theme: Theme): Record<string, string> =>
  name === 'default' ? parseBlock(tokensCss, theme === 'dark' ? DARK : LIGHT) : PALETTES[name][theme]

function PaletteCard({ name, theme }: { name: PaletteName; theme: Theme }) {
  const id = useId()
  const values = valuesOf(name, theme)
  const { passed, total, thinnest } = summarisePairs(values)
  return (
    <li className="palette-card" style={cssVars(values)}>
      <section className="palette-card__body" aria-labelledby={id}>
        <h2 id={id}>{PALETTES[name].label}</h2>
        <p className="palette-card__muted">Muted text for notes and hints.</p>
        <h3>Sample</h3>
        <div className="palette-card__row">
          <Button>Save</Button>
          <Button variant="secondary">Cancel</Button>
        </div>
        <TextField label="Project name" defaultValue="Atlas" />
        <div className="palette-card__row">
          <span className="palette-card__pill palette-card__pill--active">Active</span>
          <span className="palette-card__pill palette-card__pill--paused">Paused</span>
        </div>
        <p className="palette-card__danger">Error: name is required.</p>
        <div className="palette-card__chart" aria-hidden="true">
          {CHART_TOKENS.map((token) => (
            <span key={token} style={{ background: `var(--${token})` }} />
          ))}
        </div>
        <p className="palette-card__summary">
          {passed} of {total} pairs pass (the pairs listed in pairs.ts, not every colour combination in the UI). Thinnest (closest to its floor): <code>--cl-{thinnest.fg}</code> on <code>--cl-{thinnest.bg}</code>, {shownRatio(thinnest.ratio)}:1.
        </p>
      </section>
    </li>
  )
}

function PalettesDocs({ theme = 'light' }: { theme?: Theme }) {
  return (
    <TokenPage title="Palettes" intro="Three palettes with the same tokens. A palette changes colours only. The toolbar palette applies to the whole page; each card shows its own palette. Contrast counts cover only the pairs in pairs.ts, not every colour combination in the UI.">
      <ul className="palette-grid">
        {names.map((name) => (
          <PaletteCard key={name} name={name} theme={theme} />
        ))}
      </ul>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Palettes',
  component: PalettesDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PalettesDocs>

export default meta
type Story = StoryObj<typeof meta>

// The theme comes from the toolbar unless a story locks it, so the cards show the palettes for that theme.
const render: NonNullable<Story['render']> = (_args, { globals }) => <PalettesDocs theme={globals.theme === 'dark' ? 'dark' : 'light'} />

// Each card must show its own palette, whatever the toolbar says: the accent it computes is that palette's accent.
const cardsShowTheirPalette = (theme: Theme): NonNullable<Story['play']> => async ({ canvasElement }) => {
  const cards = [...canvasElement.querySelectorAll<HTMLElement>('.palette-card')]
  await expect(cards).toHaveLength(names.length)
  for (const [index, name] of names.entries()) {
    const accent = getComputedStyle(cards[index]).getPropertyValue('--cl-color-accent').trim().toUpperCase()
    await expect(accent).toBe(valuesOf(name, theme)['cl-color-accent'])
  }
}

export const Default: Story = { render, globals: { theme: 'light' }, play: cardsShowTheirPalette('light'), tags: ['!dev', '!autodocs'] } // test only: hidden from the sidebar

export const DefaultDark: Story = { render, globals: { theme: 'dark' }, play: cardsShowTheirPalette('dark') }

// The toolbar palette is Brick. The default card must still show tokens.css, not the Brick on <html>.
export const UnderBrick: Story = { render, globals: { palette: 'brick', theme: 'light' }, play: cardsShowTheirPalette('light'), tags: ['!dev', '!autodocs'] } // test only: hidden from the sidebar
