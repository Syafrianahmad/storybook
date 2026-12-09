// A small CSS reader for the Foundations pages and their tests. Pure: it takes the text, so a story passes the files
// it read with `?raw` and a Node test passes the files it read with node:fs (Vitest blanks `?raw` CSS in Node).

export type Rule = { file: string; at: string[]; selector: string; body: string }

export const fileName = (path: string) => path.split('/').pop() ?? path

// Comments out, then each `prelude { ... }` block, recursing into @media, @container and @supports.
// ponytail: enough for these files (no strings with braces in them); not a general CSS parser.
export function readRules(file: string, text: string, at: string[] = []): Rule[] {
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

/** Every rule of a set of files, keyed by path. */
export const rulesOf = (sources: Record<string, string>) => Object.entries(sources).flatMap(([path, text]) => readRules(fileName(path), text))

export const declared = (rule: Rule, property: string) => rule.body.match(new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;]+)`))?.[1].trim()

/** The declarations of a rule, in order: [property, value]. */
export const declarations = (rule: Rule) =>
  rule.body
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.includes(':'))
    .map((part): [string, string] => [part.slice(0, part.indexOf(':')).trim(), part.slice(part.indexOf(':') + 1).trim()])
