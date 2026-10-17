// One list of contrast pairs for tokens.test.ts and the Tokens docs page.
// [foreground, background, minimum ratio]. The policy; it does not depend on the colour values.
type Pair = [fg: string, bg: string, min: number]

export const TEXT = 4.5 // WCAG 1.4.3
const NON_TEXT = 3 // WCAG 1.4.11: control borders, focus ring

export const pairs: Pair[] = [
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
  // Text on highlight or sun uses on-highlight or on-sun. In the dark palettes accent, muted and border-control fall short there:
  // Petrol dark on highlight, accent 3.84 and muted 3.33 (text needs 4.5); border-control 1.67 to 2.72 across the dark palettes (needs 3:1).
  ['color-on-highlight', 'color-highlight', TEXT], // Active pill, mint band
  ['color-on-sun', 'color-sun', TEXT], // Paused pill
  ['color-accent', 'color-highlight', NON_TEXT], // focus ring where it falls on the mint band (highlight card)
  ['color-chart-1', 'color-surface', NON_TEXT], // chart series sit on the card
  ['color-chart-2', 'color-surface', NON_TEXT],
  ['color-chart-3', 'color-surface', NON_TEXT],
  ['color-chart-4', 'color-surface', NON_TEXT],
]
