// Fails when a component is missing from the exports, stories, docs or browser checks, or when package source names templates/.
// The folder names are the source of truth, so a new component cannot be forgotten without CI going red.
// Checks that each entry exists, not that it is right: a line can name a story and still be wrong.
// Comments are cut from the source files first, so a commented-out entry does not count as present.
//
//   npm run build-storybook && npm run check:coverage
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const readText = (path) => readFileSync(path, 'utf8')

// Cuts // and /* */ comments. String and template literals are matched first and kept, so 'http://x' survives.
// ponytail: a regex, not a parser. Enough for these files; a regex literal that holds a quote would confuse it.
const stripComments = (text) =>
  text.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (match, literal) => literal ?? '',
  )

// An import, export or dynamic import whose path names a templates/ segment. Run it on text with comments cut.
const TEMPLATE_SPECIFIER = /\b(?:from|import)\s*\(?\s*['"][^'"\n]*\btemplates\b[^'"\n]*['"]/

// A missing or empty index must fail, not pass: an empty list would make every check below vacuously true.
const readEntries = () => {
  try {
    return JSON.parse(readText('storybook-static/index.json')).entries ?? {}
  } catch {
    return {}
  }
}
const entries = Object.values(readEntries())
if (entries.length === 0) {
  console.error('storybook-static/index.json is missing or empty: run npm run build-storybook first.')
  process.exit(2)
}

const stories = entries.filter((entry) => entry.type === 'story')
const components = readdirSync('src/components', { withFileTypes: true })
  .filter((dir) => dir.isDirectory())
  .map((dir) => dir.name)

// `export { X }`, `export type { XProps }` and the mixed `export { X, type XProps }`: an inline `type` marks a type export.
const index = stripComments(readText('src/index.ts'))
const values = new Set()
const types = new Set()
for (const [, typeOnly, names] of index.matchAll(/export\s+(type\s+)?\{([^}]*)\}\s*from/g)) {
  for (const raw of names.split(',')) {
    const name = raw.trim()
    if (!name) continue
    if (typeOnly || name.startsWith('type ')) types.add(name.replace(/^type\s+/, ''))
    else values.add(name)
  }
}
const readme = readText('README.md')
const manual = readText('docs/manual-checks.md')
const prd = readText('docs/PRD.md')
// FIRST_STOP is the hand-written list of first controls, read without comments. The rest of check-browser must still
// name the component in a scenario. That is a name check, not proof that a real key was pressed.
const browser = stripComments(readText('scripts/check-browser.mjs'))
// Non-interactive components have no focusable control and are omitted from FIRST_STOP on purpose.
const NON_INTERACTIVE = new Set(['Alert', 'Badge', 'VisuallyHidden'])
const firstStop = browser.match(/const FIRST_STOP = \[[\s\S]*?\n\]/)?.[0] ?? ''
const firstStopIds = [...firstStop.matchAll(/'(components-[^']+)'/g)].map((match) => match[1])
const scenarios = browser.replace(firstStop, '')

let failed = 0
const check = (name, ok, detail = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`)
}

check('check-browser FIRST_STOP is found and has entries', firstStopIds.length > 0, `${firstStopIds.length} entries`)
// Templates are Storybook-only: no package source may import or export one, or it would ship in dist.
// Package source is src/index.ts and every non-story, non-test TS/TSX file under src/components.
const packageSource = [
  'src/index.ts',
  ...readdirSync('src/components', { recursive: true })
    .map((file) => join('src/components', file))
    .filter((file) => /\.tsx?$/.test(file) && !/\.(stories|test)\.tsx?$/.test(file)),
]
const offenders = packageSource.flatMap((file) => {
  const hit = stripComments(readText(file)).match(TEMPLATE_SPECIFIER)
  return hit ? [`${file}: ${hit[0]}`] : []
})
check('package source names no templates/ (src/index.ts, src/components; stories and tests excluded)', offenders.length === 0, offenders.join('; '))

for (const name of components) {
  const id = name.toLowerCase()
  const title = `Components/${name}`
  const storyIds = stories.filter((story) => story.title === title).map((story) => story.id)
  console.log(`== ${name}`)
  check(
    `${name} has ${name}.tsx, ${name}.css and ${name}.stories.tsx`,
    [`${name}.tsx`, `${name}.css`, `${name}.stories.tsx`].every((file) => existsSync(join('src/components', name, file))),
  )
  check(`src/index.ts exports ${name} and ${name}Props`, values.has(name) && types.has(`${name}Props`))
  check(`${title} has a story`, storyIds.length > 0)
  check(`${title} has a dark twin (id ends in -dark)`, storyIds.some((storyId) => storyId.endsWith('-dark')))
  check(`README has a ### ${name} section or a Components row`, readme.includes(`\n### ${name}\n`) || readme.includes(`| \`${name}\` |`))
  check(`manual-checks.md has a table row for ${name}`, manual.split('\n').some((line) => line.startsWith('|') && line.includes(`components-${id}--`)))
  if (NON_INTERACTIVE.has(name)) {
    check(`${name} is non-interactive (omitted from FIRST_STOP)`, !firstStopIds.some((storyId) => storyId.startsWith(`components-${id}--`)))
  } else {
    check(`check-browser FIRST_STOP lists ${name}`, firstStopIds.some((storyId) => storyId.startsWith(`components-${id}--`)))
  }
  check(`${name} is named in a scenario`, scenarios.includes(`components-${id}--`))
  check(`docs/PRD.md has a row for ${name}`, prd.includes(`| **${name}** |`))
}

// The reverse direction: a story titled Components/X with no folder X is a component the folder list does not know.
const orphans = [...new Set(stories.map((story) => story.title).filter((title) => title.startsWith('Components/')).map((title) => title.split('/')[1]))].filter(
  (name) => !components.includes(name),
)
check('every Components/ story has a src/components folder', orphans.length === 0, orphans.join(', '))

console.log(failed === 0 ? '\nCOVERAGE OK' : `\n${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)
