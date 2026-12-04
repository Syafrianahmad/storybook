// Fails when component or template CSS/TSX holds a literal colour instead of a var(--cl-*) token.
// The tokens are the one source of colour (docs/AGENTS.md rule 3, DESIGN.md), so an AI agent or contributor cannot slip a hex in unnoticed.
// Exempt: `mask` declarations (only alpha matters), story files (`*.stories.tsx`), and the listed ALLOWED values, each with its reason.
//
//   npm run check:tokens            # scans src/components and src/templates
//   node scripts/check-tokens.mjs <dir>...   # scans other roots (used to prove the gate fails)
//
// ponytail: regex, not a CSS/TS parser. Named colours (`white`, `red`) and `color-mix()` are not checked; add them if they ever appear.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOTS = process.argv.length > 2 ? process.argv.slice(2) : ['src/components', 'src/templates']

// A literal that is allowed on purpose. Keep this list short; every entry needs a reason a reviewer can check.
const ALLOWED = [
  {
    file: 'src/components/Dialog/Dialog.css',
    value: 'rgb(31 27 51 / 0.6)',
    why: 'Custom properties are not reliable inside ::backdrop, so the scrim is literal (comment in Dialog.css).',
  },
]

const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/

const sourceFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    if (entry.name.endsWith('.css')) return [{ path, kind: 'css' }]
    if (entry.name.endsWith('.tsx') && !entry.name.endsWith('.stories.tsx')) return [{ path, kind: 'tsx' }]
    return []
  })

// Blank out comments but keep their newlines, so reported line numbers stay right.
const blankCssComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '))
const blankTsComments = (text) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:\\])\/\/[^\n]*/g, (match, prefix) => `${prefix}${' '.repeat(match.length - prefix.length)}`)

const problems = []
for (const root of ROOTS) {
  for (const { path: file, kind } of sourceFiles(root)) {
    const rel = relative(process.cwd(), file).split('\\').join('/')
    const raw = readFileSync(file, 'utf8')
    if (kind === 'css') {
      const text = blankCssComments(raw)
      for (const match of text.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g)) {
        const [, property, rawValue] = match
        const value = rawValue.trim().replace(/\s+/g, ' ')
        if (!COLOR.test(value) || /mask/.test(property)) continue
        if (ALLOWED.some((item) => item.file === rel && item.value === value)) continue
        const line = text.slice(0, match.index).split('\n').length
        problems.push(`${rel}:${line}  ${property}: ${value}`)
      }
    } else {
      const text = blankTsComments(raw)
      for (const match of text.matchAll(new RegExp(COLOR.source, 'g'))) {
        const value = match[0]
        if (ALLOWED.some((item) => item.file === rel && item.value === value)) continue
        const line = text.slice(0, match.index).split('\n').length
        problems.push(`${rel}:${line}  literal colour in TSX: ${value}`)
      }
    }
  }
}

if (problems.length > 0) {
  console.error('Literal colours in component/template code. Use a var(--cl-*) token, or add a reasoned entry to ALLOWED in scripts/check-tokens.mjs:')
  for (const problem of problems) console.error(`  ${problem}`)
  process.exit(1)
}
console.log(`check:tokens: no literal colours in ${ROOTS.join(', ')} (css + tsx)`)
