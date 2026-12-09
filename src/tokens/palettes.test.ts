import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from './contrast'
import { DARK, LIGHT, parseBlock } from './parse'
import { pairs } from './pairs'
import { PALETTES, PALETTE_TOKENS, summarisePairs, type PaletteName } from './palettes'

// Read as text: Vitest blanks CSS imports, even with ?raw.
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')

// The default palette is tokens.css itself, so tokens.test.ts checks it; only the Storybook palettes are checked here.
const custom = (Object.keys(PALETTES) as PaletteName[]).filter((name): name is Exclude<PaletteName, 'default'> => name !== 'default')
const HEX6 = /^#[0-9A-Fa-f]{6}$/

const colourTokens = (selector: string) =>
  Object.keys(parseBlock(css, selector)).filter((key) => key.startsWith('cl-color-')).sort()

describe('palette token list', () => {
  it('PALETTE_TOKENS is the cl-color-* tokens of tokens.css, in both themes', () => {
    expect([...PALETTE_TOKENS].sort()).toEqual(colourTokens(LIGHT))
    expect([...PALETTE_TOKENS].sort()).toEqual(colourTokens(DARK))
  })

  it('the default palette stores no values, so tokens.css is the only source', () => {
    expect(PALETTES.default.light).toEqual({})
    expect(PALETTES.default.dark).toEqual({})
  })
})

describe('thinnest pair', () => {
  it('brick light: accent on accent-soft (4.68 against 4.5), not the lowest raw ratio, chart-1 beside chart-2 at 3.12 against 3', () => {
    expect(summarisePairs(PALETTES.brick.light).thinnest).toMatchObject({ fg: 'color-accent', bg: 'color-accent-soft' })
  })
})

describe.each(custom)('%s palette', (name) => {
  it.each(['light', 'dark'] as const)('has exactly the colour tokens in %s, no more, no less', (theme) => {
    expect(Object.keys(PALETTES[name][theme]).sort()).toEqual([...PALETTE_TOKENS].sort())
  })
})

describe.each(custom)('%s palette values', (name) => {
  it.each(['light', 'dark'] as const)('every colour is a 6-digit hex in %s', (theme) => {
    const bad = PALETTE_TOKENS.filter((token) => !HEX6.test(PALETTES[name][theme][token] ?? ''))
    expect(bad).toEqual([])
  })

  describe.each(['light', 'dark'] as const)('%s theme contrast', (theme) => {
    it.each(pairs)('%s on %s is at least %d:1', (fg, bg, min) => {
      const v: Record<string, string> = PALETTES[name][theme]
      expect(contrastRatio(v[`cl-${fg}`], v[`cl-${bg}`])).toBeGreaterThanOrEqual(min)
    })
  })
})
