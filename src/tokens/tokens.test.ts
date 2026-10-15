import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from './contrast'
import { DARK, LIGHT, parseBlock } from './parse'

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
})

const TEXT = 4.5 // WCAG 1.4.3
const NON_TEXT = 3 // WCAG 1.4.11: control borders, focus ring

// [foreground, background, minimum ratio]. The policy; it does not depend on the colour values.
const pairs: [string, string, number][] = [
  ['color-text', 'color-bg', TEXT],
  ['color-text', 'color-surface', TEXT],
  ['color-text-muted', 'color-bg', TEXT],
  ['color-text-muted', 'color-surface', TEXT],
  ['color-text', 'color-accent-soft', TEXT], // hover background of secondary buttons and tabs
  ['color-accent', 'color-bg', TEXT], // links and the focus ring sit on the page
  ['color-accent', 'color-surface', TEXT],
  ['color-accent', 'color-accent-soft', TEXT],
  ['color-on-accent', 'color-accent', TEXT],
  ['color-on-accent', 'color-accent-hover', TEXT],
  ['color-on-danger', 'color-danger', TEXT],
  ['color-on-danger', 'color-danger-hover', TEXT],
  ['color-danger', 'color-surface', TEXT],
  ['color-danger', 'color-bg', TEXT], // error text (.tf__error) sits on the page, outside a card
  ['color-danger', 'color-danger-soft', TEXT],
  ['color-success', 'color-surface', TEXT],
  ['color-border-control', 'color-surface', NON_TEXT],
  ['color-border-control', 'color-bg', NON_TEXT],
]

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
