import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from './contrast'
import { DARK, LIGHT, parseBlock } from './parse'
import { pairs } from './pairs'

// Read as text: Vitest blanks CSS imports, even with ?raw.
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')

// Calibration: expected ratios come from published WCAG worked examples, not from our formula.
describe('contrastRatio', () => {
  it.each([
    ['#000000', '#FFFFFF', 21],
    ['#777777', '#FFFFFF', 4.48],
    ['#FFFFFF', '#666666', 5.74],
  ])('%s on %s is %d:1', (fg, bg, expected) => {
    expect(contrastRatio(fg, bg)).toBeCloseTo(expected, 2)
  })

  // A minifier shortens #FFFFFF to #fff, and getComputedStyle returns the minified text: the built Colors page read
  // #fff and showed "NaN:1" and a fail badge. Three-digit hex, any case and surrounding spaces must give the same ratio.
  it.each([
    ['#fff', '#000', 21],
    ['#777', '#FFFFFF', 4.48],
    [' #FfF ', '#666666', 5.74],
    ['#ffffff', ' #666 ', 5.74],
  ])('%s on %s is %d:1', (fg, bg, expected) => {
    expect(contrastRatio(fg, bg)).toBeCloseTo(expected, 2)
  })

  it.each(['', '#ff', '#ggg', 'rgb(0, 0, 0)', '#ffffffff'])('rejects %j instead of returning NaN', (value) => {
    expect(() => contrastRatio(value, '#FFFFFF')).toThrow()
  })
})

const themes = { light: LIGHT, dark: DARK }

describe.each(Object.entries(themes))('%s theme', (_name, selector) => {
  const tokens = parseBlock(css, selector)
  const color = (name: string) => {
    const value = tokens[`cl-${name}`]
    if (!value) throw new Error(`--cl-${name} is missing`)
    return value
  }

  it.each(pairs)('%s on %s is at least %d:1', (fg, bg, min) => {
    expect(contrastRatio(color(fg), color(bg))).toBeGreaterThanOrEqual(min)
  })
})

// Shape and type tokens are not colours, so they are declared once in :root; the dark block inherits them.
describe.each(['cl-radius-control', 'cl-radius-panel', 'cl-radius-card', 'cl-radius-pill', 'cl-font-display'])('--%s', (name) => {
  it('is declared in :root', () => {
    expect(parseBlock(css, LIGHT)[name]).toBeTruthy()
  })
})

// color-scheme is not a --cl-* token, so parseBlock does not return it; read the block here.
const colorScheme = (selector: string) => {
  const start = css.indexOf(`${selector} {`)
  const body = css.slice(start, css.indexOf('}', start))
  return body.match(/color-scheme:\s*(\w+);/)?.[1]
}

// Without it the browser draws unchecked checkboxes, radios and scrollbars light on a dark page.
describe('color-scheme', () => {
  it.each([['light', LIGHT], ['dark', DARK]])('the %s block declares its color-scheme', (scheme, selector) => {
    expect(colorScheme(selector)).toBe(scheme)
  })
})

// "Used by" on the Foundations pages comes from src/tokens/token-usage.json, which scripts/token-usage.mjs writes from
// the components' and templates' CSS and TSX. Stale data, or a token nobody uses, fails here: report it, do not delete it.
describe('token usage', () => {
  const report = JSON.parse(execFileSync('node', ['scripts/token-usage.mjs', '--report'], { encoding: 'utf8' })) as {
    stale: boolean
    unused: string[]
    keptButUsed: string[]
  }
  it('token-usage.json matches the sources (npm run tokens:usage writes it)', () => {
    expect(report.stale).toBe(false)
  })
  it('every token is used by a component or template, or kept on purpose with a reason in KEPT_UNUSED', () => {
    expect(report.unused).toEqual([])
  })
  it('no token listed as kept unused is used by now', () => {
    expect(report.keptButUsed).toEqual([])
  })
})
