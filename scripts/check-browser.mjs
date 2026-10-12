// Real-browser accessibility checks with TRUSTED key presses (Playwright).
// The story tests use synthetic events (user-event). This catches what only a real browser does:
// native <dialog> focus, real Tab and Escape, reflow, reduced motion, forced colours.
//
//   npm run build-storybook && npm run check:browser
//   npm run check:browser -- --url http://localhost:6006   (against a running Storybook)
//   npm run check:browser -- --shots ./shots               (also save screenshots)
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const flag = (name) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}
const shotsDir = flag('--shots')
if (shotsDir) mkdirSync(shotsDir, { recursive: true })

// A tiny static server for storybook-static/, so no dev server is needed (and CI can run it).
const ROOT = resolve('storybook-static')
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.map': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}

function serve() {
  if (!existsSync(join(ROOT, 'iframe.html'))) {
    console.error('storybook-static/ not found. Run "npm run build-storybook" first, or pass --url.')
    process.exit(2)
  }
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname))
    const file = join(ROOT, path === '/' ? 'index.html' : path)
    if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end('not found')
      return
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
  })
  return new Promise((done) =>
    server.listen(0, '127.0.0.1', () => done({ server, url: `http://127.0.0.1:${server.address().port}` })),
  )
}

const external = flag('--url')
const served = external ? null : await serve()
const base = `${external ?? served.url}/iframe.html?viewMode=story&id=`

let failed = 0
const check = (name, ok, detail = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`)
}

const browser = await chromium.launch()

// ready: a selector that must exist before the checks start (stories with a play function run on load).
async function open(id, { viewport = { width: 1280, height: 800 }, ready, ...contextOptions } = {}) {
  const context = await browser.newContext({ viewport, ...contextOptions })
  const page = await context.newPage()
  await page.goto(base + id)
  await page.waitForSelector('#storybook-root *', { timeout: 20000 })
  if (ready) await page.waitForSelector(ready, { timeout: 10000 })
  await page.waitForTimeout(600) // let the play function and enter animations settle
  return page
}

// An icon-only button has no text, so its aria-label names it.
const activeText = (page) =>
  page.evaluate(() => {
    const el = document.activeElement
    return el?.textContent?.trim() || el?.getAttribute('aria-label') || el?.tagName
  })

const shot = (page, name) => (shotsDir ? page.screenshot({ path: join(shotsDir, name) }) : undefined)

// A scenario that throws (a story failed to load, a selector never appeared) is a failure, not a crash.
async function scenario(title, run) {
  console.log(`== ${title}`)
  try {
    await run()
  } catch (error) {
    check(`${title} ran to the end`, false, String(error.message).split('\n')[0])
  }
}

await scenario('Dialog (real keys)', async () => {
  const page = await open('components-dialog--open-light', { ready: 'dialog[open]' })
  check('opens with focus on the safe action', (await activeText(page)) === 'Keep workspace', await activeText(page))
  await page.keyboard.press('Tab')
  check('Tab moves to Delete workspace', (await activeText(page)) === 'Delete workspace', await activeText(page))
  await page.keyboard.press('Tab')
  check('Tab moves to the Close button', (await activeText(page)) === 'Close', await activeText(page))
  await page.keyboard.press('Tab')
  check('Tab wraps to Keep workspace', (await activeText(page)) === 'Keep workspace', await activeText(page))
  await page.keyboard.press('Shift+Tab')
  check('Shift+Tab wraps back to the Close button', (await activeText(page)) === 'Close', await activeText(page))
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab')
  check('focus never leaves the dialog after 6 more Tabs', await page.evaluate(() => !!document.activeElement?.closest('dialog')))
  await shot(page, 'dialog-1280.png')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)
  check('Escape closes the dialog', await page.evaluate(() => !document.querySelector('dialog[open]')))
  check('focus returns to the opener', (await activeText(page)) === 'Delete Analytics', await activeText(page))
  await page.context().close()
})

await scenario('Tabs (real keys)', async () => {
  const page = await open('components-tabs--default')
  await page.keyboard.press('Tab')
  check('Tab enters on the selected tab', (await activeText(page)) === 'Overview', await activeText(page))
  await page.keyboard.press('ArrowRight')
  check(
    'ArrowRight selects Keyboard',
    (await activeText(page)) === 'Keyboard' &&
      (await page.getByRole('tab', { name: 'Keyboard' }).getAttribute('aria-selected')) === 'true',
  )
  await page.keyboard.press('End')
  check('End goes to the last tab', (await activeText(page)) === 'Screen reader', await activeText(page))
  await page.keyboard.press('ArrowRight')
  check('ArrowRight wraps to the first tab', (await activeText(page)) === 'Overview', await activeText(page))
  await page.keyboard.press('ArrowLeft')
  check('ArrowLeft wraps to the last tab', (await activeText(page)) === 'Screen reader', await activeText(page))
  await page.keyboard.press('Tab')
  check('Tab leaves the list for the panel', await page.evaluate(() => document.activeElement?.getAttribute('role') === 'tabpanel'))
  await page.context().close()
})

await scenario('TextField error (what is exposed)', async () => {
  const page = await open('components-textfield--with-error')
  const input = await page.evaluate(() => {
    const field = document.querySelector('input')
    const described = field.getAttribute('aria-describedby').split(' ').map((id) => document.getElementById(id)?.textContent?.trim())
    return { invalid: field.getAttribute('aria-invalid'), described: described.join(' | ') }
  })
  check('input is marked invalid', input.invalid === 'true', String(input.invalid))
  check(
    'hint and error both describe the input',
    input.described.includes('We send the receipt here.') && input.described.includes('Enter an email like name@domain.com'),
    input.described,
  )
  check('the error is an alert', (await page.getByRole('alert').count()) === 1)
  await page.context().close()
})

await scenario('Button', async () => {
  const idle = await open('components-button--primary')
  const widthIdle = await idle.locator('button.btn').evaluate((el) => el.getBoundingClientRect().width)
  await idle.context().close()
  const busy = await open('components-button--loading')
  const widthBusy = await busy.locator('button.btn').evaluate((el) => el.getBoundingClientRect().width)
  check('loading keeps the same width', Math.abs(widthIdle - widthBusy) < 0.5, `${widthIdle} vs ${widthBusy}`)
  await busy.context().close()
})

for (const [width, label] of [[640, '200%'], [320, '400%']]) {
  await scenario(`Reflow at ${width}px (${label} zoom)`, async () => {
    for (const id of ['components-button--primary', 'components-textfield--with-error', 'components-tabs--default', 'components-dialog--open-light']) {
      const page = await open(id, { viewport: { width, height: 700 }, ready: id.includes('dialog') ? 'dialog[open]' : undefined })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      check(`${id} has no horizontal scroll`, overflow <= 0, `overflow ${overflow}px`)
      if (id.includes('dialog') || id.includes('tabs')) await shot(page, `${id.replace('components-', '').split('--')[0]}-${width}.png`)
      await page.context().close()
    }
  })
}

await scenario('Narrow screen details', async () => {
  const dialog = await open('components-dialog--open-light', { viewport: { width: 320, height: 700 }, ready: 'dialog[open]' })
  const widths = await dialog.evaluate(() => {
    const box = document.querySelector('.dialog__actions').getBoundingClientRect().width
    return [...document.querySelectorAll('.dialog__actions > *')].map((el) => Math.round((el.getBoundingClientRect().width / box) * 100))
  })
  check('dialog actions take the full width', widths.length === 2 && widths.every((w) => w >= 99), widths.join('%, ') + '%')
  await dialog.context().close()
  // The OverflowHint story presses End on load, so which edge fades depends on its play function.
  // Here we only check that a fade exists when tabs overflow and that none exists when they fit.
  const maskOf = async (id) => {
    const page = await open(id)
    const mask = await page.getByRole('tablist').evaluate((el) => getComputedStyle(el).maskImage)
    await page.context().close()
    return mask
  }
  const overflowing = await maskOf('components-tabs--overflow-hint')
  check('clipped tabs fade at an edge', overflowing !== 'none', overflowing.slice(0, 40))
  const fitting = await maskOf('components-tabs--no-hint-when-tabs-fit')
  check('no fade when every tab fits', fitting === 'none', fitting.slice(0, 40))
})

await scenario('Reduced motion', async () => {
  const button = await open('components-button--loading', { reducedMotion: 'reduce' })
  const spinner = await button.locator('.btn__spinner').evaluate((el) => getComputedStyle(el).animationName)
  check('spinner stops spinning', spinner === 'none', spinner)
  await button.context().close()
  const dialog = await open('components-dialog--open-light', { reducedMotion: 'reduce', ready: 'dialog[open]' })
  const animation = await dialog.locator('dialog').evaluate((el) => getComputedStyle(el).animationName)
  check('dialog only fades', animation === 'dialog-fade', animation)
  await dialog.context().close()
})

await scenario('Forced colours (Windows high contrast)', async () => {
  const page = await open('components-button--primary', { forcedColors: 'active' })
  await page.keyboard.press('Tab')
  const ring = await page.locator('button.btn').evaluate((el) => {
    const style = getComputedStyle(el)
    return `${style.outlineStyle} ${style.outlineWidth}`
  })
  check('focus ring is still drawn', ring.startsWith('solid') && ring.includes('2px'), ring)
  await page.context().close()
})

await scenario('MenuButton (real keys)', async () => {
  const page = await open('components-menubutton--open-light', { ready: '[role="menu"]' })
  check('the menu opens with focus on its first item', (await activeText(page)) === 'Duplicate', await activeText(page))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(100)
  check(
    'Escape closes the menu and focus returns to the trigger',
    (await activeText(page)) === 'Actions' && !(await page.$('[role="menu"]')),
    await activeText(page),
  )
  await page.keyboard.press('ArrowDown')
  check('ArrowDown on the trigger opens the menu on its first item', (await activeText(page)) === 'Duplicate', await activeText(page))
  await page.keyboard.press('Tab')
  check(
    'Tab closes the menu and moves on to the next control',
    (await activeText(page)) === 'Next' && !(await page.$('[role="menu"]')),
    await activeText(page),
  )
  await page.context().close()
})

// A docs page renders many stories at once, so each story must keep its own theme: the theme cannot live
// only on <html>, or the story rendered last (a dark one) would recolour all the others.
await scenario('Docs page (each story keeps its own theme)', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()
  await page.goto(base.replace('viewMode=story', 'viewMode=docs') + 'components-button--docs')
  await page.waitForSelector('[id="anchor--components-button--primary-dark"] .btn', { timeout: 20000 })
  await page.waitForTimeout(600)
  const colours = await page.evaluate(() => {
    // The accent of each theme, read from the tokens themselves, so tokens.css stays the only source of colour.
    const accent = (theme) => {
      const wrapper = document.createElement('div')
      wrapper.dataset.theme = theme
      const swatch = document.createElement('span')
      swatch.style.color = 'var(--cl-color-accent)'
      wrapper.append(swatch)
      document.body.append(wrapper)
      const value = getComputedStyle(swatch).color
      wrapper.remove()
      return value
    }
    const fill = (story) =>
      getComputedStyle(document.querySelector(`[id="anchor--components-button--${story}"] .btn`)).backgroundColor
    return { light: accent('light'), dark: accent('dark'), primary: fill('primary'), primaryDark: fill('primary-dark') }
  })
  check('a light story shows the light accent', colours.primary === colours.light, `${colours.primary} vs ${colours.light}`)
  check('a dark story shows the dark accent', colours.primaryDark === colours.dark, `${colours.primaryDark} vs ${colours.dark}`)
  await context.close()
})

await browser.close()
served?.server.close()
console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)
