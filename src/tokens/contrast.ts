// WCAG 2.x contrast ratio between two hex colours (1 to 21).

// #RGB or #RRGGBB, any case, surrounding spaces ignored; returns #RRGGBB in upper case. A minifier shortens #FFFFFF to #fff
// and getComputedStyle returns that text, so the built Colors page reads short hex. Anything else throws instead of
// becoming NaN (the page once showed "NaN:1" and a fail badge).
export function normalizeHex(value: string): string {
  const hex = value.trim().toUpperCase()
  if (/^#[0-9A-F]{6}$/.test(hex)) return hex
  if (/^#[0-9A-F]{3}$/.test(hex)) return `#${[...hex.slice(1)].map((c) => c + c).join('')}`
  throw new Error(`Not a #RGB or #RRGGBB colour: "${value}"`)
}

const channel = (hex: string, i: number) => {
  const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

const luminance = (value: string) => {
  const hex = normalizeHex(value)
  return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2)
}

export function contrastRatio(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a)
  return (hi + 0.05) / (lo + 0.05)
}
