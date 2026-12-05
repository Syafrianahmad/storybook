// The files the Dashboard screenshots on the Introduction page depend on, and one hash over them.
// shots-intro.mjs stores the hash next to the images; check-intro.mjs fails when the sources have moved on since.
// Stories and tests are left out: they do not change how the Dashboard looks.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const SHOTS_FILE = 'src/docs/dashboard-shots.json'
export const SHOT_WIDTH = 1280
export const DASHBOARD_STORIES = { light: 'templates-dashboard--overview', dark: 'templates-dashboard--overview-dark' }

export function dashboardSources() {
  // The stories file too: the Overview story's args are the data the pictures show.
  const files = ['src/templates/Dashboard/Dashboard.tsx', 'src/templates/Dashboard/Dashboard.css', 'src/templates/Dashboard/Dashboard.stories.tsx', 'src/tokens/tokens.css', '.storybook/preview.css']
  for (const folder of readdirSync('src/components')) {
    for (const name of readdirSync(join('src/components', folder))) {
      if (/\.(tsx|css)$/.test(name) && !/\.(stories|test)\.tsx$/.test(name)) files.push(`src/components/${folder}/${name}`)
    }
  }
  return files.sort()
}

// Line endings are normalised, so a Windows checkout gives the same hash.
export function dashboardSourceHash() {
  const hash = createHash('sha256')
  for (const file of dashboardSources()) hash.update(`${file}\n${readFileSync(file, 'utf8').replace(/\r\n/g, '\n')}\n`)
  return hash.digest('hex')
}

// Opens a Dashboard story of the built Storybook and waits until it is drawn and still.
export async function openDashboard(page, url, id) {
  await page.goto(`${url}/iframe.html?viewMode=story&id=${id}`)
  await page.waitForSelector('#dash-activity', { timeout: 20000 })
  await page.waitForFunction(() => ['completed', 'finished', 'errored', 'aborted'].includes(window.__STORYBOOK_PREVIEW__?.storyRenders?.at(-1)?.phase), null, { timeout: 20000 })
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))))
}

// What the pictures say, read from the page: the Active projects card and the donut's label. Recorded next to the
// pictures by shots-intro.mjs, read again from the built Storybook by check-intro.mjs, and used in the images' alt text.
// The height is where the picture ends: under the Activity section, so no card is cut in half.
export function readDashboard(page) {
  return page.evaluate(() => {
    const card = [...document.querySelectorAll('#dash-summary *')].find((element) => element.textContent?.trim() === 'Active projects')?.parentElement
    const donut = document.querySelector('#dash-activity [aria-label^="Donut chart"]')
    return {
      activeProjects: card?.innerText.replace(/\s+/g, ' ').trim() ?? '',
      donut: donut?.getAttribute('aria-label') ?? '',
      height: Math.ceil(document.querySelector('#dash-activity').getBoundingClientRect().bottom + window.scrollY) + 24,
    }
  })
}
