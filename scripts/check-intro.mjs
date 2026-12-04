// The Introduction page states two numbers and shows two Dashboard screenshots. This fails when either is out of date:
// - the test and browser-check counts in src/docs/verify-counts.json against the last `npm test` and `npm run check:browser`
//   (they write .verify/vitest.json and .verify/check-browser.json);
// - the Dashboard screenshots against the sources they show (the hash in src/docs/dashboard-shots.json).
//
//   npm test && npm run build-storybook && npm run check:browser && npm run check:intro
//   npm run check:intro -- --write    (writes the real counts and today's date into verify-counts.json)
//   npm run shots:intro               (takes the screenshots again and records their hash)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { SHOTS_FILE, dashboardSourceHash } from './intro-sources.mjs'

const COUNTS_FILE = 'src/docs/verify-counts.json'
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
let failed = 0
const check = (name, ok, detail = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`)
}

for (const [path, run] of [['.verify/vitest.json', 'npm test'], ['.verify/check-browser.json', 'npm run check:browser']]) {
  if (!existsSync(path)) {
    console.error(`${path} not found. Run "${run}" first.`)
    process.exit(2)
  }
}
const vitest = readJson('.verify/vitest.json')
const browser = readJson('.verify/check-browser.json')
const real = { tests: vitest.numTotalTests, browserChecks: browser.checks }

if (process.argv.includes('--write')) {
  const date = new Date().toISOString().slice(0, 10)
  writeFileSync(COUNTS_FILE, `${JSON.stringify({ ...real, date }, null, 2)}\n`)
  console.log(`wrote ${COUNTS_FILE}: ${real.tests} tests, ${real.browserChecks} browser checks, ${date}`)
}

const stated = readJson(COUNTS_FILE)
const hint = 'run "npm run check:intro -- --write"'
check('Introduction states the real number of tests', stated.tests === real.tests, `page ${stated.tests}, real ${real.tests}${stated.tests === real.tests ? '' : `; ${hint}`}`)
check(
  'Introduction states the real number of browser checks',
  stated.browserChecks === real.browserChecks,
  `page ${stated.browserChecks}, real ${real.browserChecks}${stated.browserChecks === real.browserChecks ? '' : `; ${hint}`}`,
)
check('the counts come from a run with no failures', vitest.success === true && browser.failed === 0, `tests success ${vitest.success}, browser failed ${browser.failed}`)
const shots = existsSync(SHOTS_FILE) ? readJson(SHOTS_FILE) : {}
check(
  'the Dashboard screenshots match the current Dashboard sources',
  shots.sourceHash === dashboardSourceHash(),
  shots.sourceHash === dashboardSourceHash() ? '' : 'sources changed since the last shots; run "npm run shots:intro"',
)

console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)
