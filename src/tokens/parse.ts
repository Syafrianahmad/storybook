// Custom properties declared in the first `selector { ... }` block of a CSS text.
export function parseBlock(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`tokens.css has no "${selector}" block`)
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
}

export const LIGHT = ':root, [data-theme="light"]'
export const DARK = '[data-theme="dark"]'
