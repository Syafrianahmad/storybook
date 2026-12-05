// Takes the two Dashboard screenshots on the Introduction page again, from the built Storybook, and records what they
// show (readDashboard: the Active projects card, the donut's label, the picture's height) and the hash of the sources
// they show (intro-sources.mjs), so check-intro.mjs can tell when they are out of date.
//
//   npm run shots:intro   (builds Storybook first)
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { DASHBOARD_STORIES, SHOTS_FILE, SHOT_WIDTH, dashboardSourceHash, openDashboard, readDashboard } from './intro-sources.mjs'
import { serve } from './serve-static.mjs'

const { server, url } = await serve()
const browser = await chromium.launch()
// 1280 px wide at 1x, JPEG quality 80, down to the end of the Activity section: the summary cards and every chart,
// with no card cut in half.
const page = await browser.newPage({ viewport: { width: SHOT_WIDTH, height: 900 } })
const shown = {}
for (const [theme, id] of Object.entries(DASHBOARD_STORIES)) {
  await openDashboard(page, url, id)
  shown[theme] = await readDashboard(page)
  const file = `src/docs/dashboard-${theme}.jpg`
  await page.screenshot({ path: file, type: 'jpeg', quality: 80, fullPage: true, clip: { x: 0, y: 0, width: SHOT_WIDTH, height: shown[theme].height } })
  console.log(`wrote ${file}: ${SHOT_WIDTH} x ${shown[theme].height}`)
}
await browser.close()
server.close()
writeFileSync(SHOTS_FILE, `${JSON.stringify({ sourceHash: dashboardSourceHash(), shown }, null, 2)}\n`)
console.log(`wrote ${SHOTS_FILE}`)
