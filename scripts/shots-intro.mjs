// Takes the two Dashboard screenshots on the Introduction page again, from the built Storybook, and records the hash of
// the sources they show (intro-sources.mjs), so check-intro.mjs can tell when they are out of date.
//
//   npm run shots:intro   (builds Storybook first)
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { SHOTS_FILE, dashboardSourceHash } from './intro-sources.mjs'
import { serve } from './serve-static.mjs'

const { server, url } = await serve()
const browser = await chromium.launch()
// 1280 x 860 at 1x, JPEG quality 80: about 70 KB each, sharp enough for the half-width cards on the page.
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } })
for (const [theme, id] of [['light', 'templates-dashboard--overview'], ['dark', 'templates-dashboard--overview-dark']]) {
  await page.goto(`${url}/iframe.html?viewMode=story&id=${id}`)
  await page.waitForSelector('#storybook-root *', { timeout: 20000 })
  await page.waitForFunction(() => ['completed', 'finished', 'errored', 'aborted'].includes(window.__STORYBOOK_PREVIEW__?.storyRenders?.at(-1)?.phase), null, { timeout: 20000 })
  await page.evaluate(() => document.fonts.ready)
  // Nothing is mid-transition in the picture.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))))
  const file = `src/docs/dashboard-${theme}.jpg`
  await page.screenshot({ path: file, type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 1280, height: 860 } })
  console.log(`wrote ${file}`)
}
await browser.close()
server.close()
writeFileSync(SHOTS_FILE, `${JSON.stringify({ sourceHash: dashboardSourceHash() }, null, 2)}\n`)
console.log(`wrote ${SHOTS_FILE}`)
