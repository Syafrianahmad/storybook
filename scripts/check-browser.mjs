// Real-browser accessibility checks with TRUSTED key presses (Playwright).
// The story tests use synthetic events (user-event). This catches what only a real browser does:
// native <dialog> focus, real Tab and Escape, reflow, reduced motion, forced colours.
//
//   npm run build-storybook && npm run check:browser
//   npm run check:browser -- --url http://localhost:6006   (against a running Storybook)
//   npm run check:browser -- --shots ./shots               (also save screenshots)
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { serve } from './serve-static.mjs'

const args = process.argv.slice(2)
const flag = (name) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}
const shotsDir = flag('--shots')
if (shotsDir) mkdirSync(shotsDir, { recursive: true })

const external = flag('--url')
const served = external ? null : await serve()
const origin = external ?? served.url
const base = `${origin}/iframe.html?viewMode=story&id=`

let failed = 0
let passed = 0
const check = (name, ok, detail = '') => {
  if (ok) passed++
  else failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`)
}

const browser = await chromium.launch()

// ready: a selector that must exist before the checks start (stories with a play function run on load).
// init: a function run in the page before any of its scripts (to set dir="rtl" on <html>, say).
async function open(id, { viewport = { width: 1280, height: 800 }, ready, init, ...contextOptions } = {}) {
  const context = await browser.newContext({ viewport, ...contextOptions })
  if (init) await context.addInitScript(init)
  const page = await context.newPage()
  await page.goto(base + id)
  await page.waitForSelector('#storybook-root *', { timeout: 20000 })
  if (ready) await page.waitForSelector(ready, { timeout: 10000 })
  // Storybook marks the story 'completed' once its play function has finished; two frames after that let React commit.
  await page.waitForFunction(() => ['completed', 'finished', 'errored', 'aborted'].includes(window.__STORYBOOK_PREVIEW__?.storyRenders?.at(-1)?.phase), null, { timeout: 20000 })
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  return page
}

// Waits for a change the app makes on its own, but never longer than `ms`. The check after it still judges the result.
const settle = (page, condition, ms = 1000, arg = null) => page.waitForFunction(condition, arg, { timeout: ms }).catch(() => {})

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

// Every component and template story, read from the index Storybook builds, so a new story is covered without editing this file.
// A dark story is skipped when its light twin (`x` or `x-light`) is listed: same layout in the other theme.
async function reflowStories() {
  const { entries } = await (await fetch(`${origin}/index.json`)).json()
  const known = new Set(Object.keys(entries))
  return Object.values(entries)
    .filter((entry) => entry.type === 'story' && /^(Components|Templates|Foundations)\//.test(entry.title))
    .map((entry) => entry.id)
    .filter((id) => {
      const twin = id.match(/^(.+)-dark$/)
      return !twin || !(known.has(twin[1]) || known.has(`${twin[1]}-light`))
    })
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
  await settle(page, () => !document.querySelector('dialog[open]'))
  check('Escape closes the dialog', await page.evaluate(() => !document.querySelector('dialog[open]')))
  check('focus returns to the opener', (await activeText(page)) === 'Delete Analytics', await activeText(page))
  await page.context().close()
})

// The first control is an Accordion heading (summary). Real Shift+Tab from it must wrap inside the dialog, not leave it.
await scenario('Dialog that starts on a summary (real keys)', async () => {
  const page = await open('components-dialog--trap-starts-on-summary', { ready: 'dialog[open]' })
  // The story's play function ends with focus on Close. Reopen the way a user does: Escape, then Enter on the opener.
  await page.keyboard.press('Escape')
  await settle(page, () => !document.querySelector('dialog[open]'))
  await page.keyboard.press('Enter')
  await page.waitForSelector('dialog[open]', { timeout: 5000 })
  const focus = () =>
    page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      text: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim(),
      inside: !!document.activeElement?.closest('dialog'),
    }))
  const first = await focus()
  check('opens with focus on the first heading', first.tag === 'SUMMARY' && first.text === 'First', `${first.tag} ${first.text}`)
  await page.keyboard.press('Shift+Tab')
  const back = await focus()
  check('Shift+Tab stays inside the dialog', back.inside, `${back.tag} ${back.text}`)
  check('Shift+Tab wraps to the Close button', back.text === 'Close', back.text)
  // Six Tabs from Close: wrap to the heading, then around again, so the heading is reached a second time.
  const visits = []
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    visits.push(await focus())
  }
  check('every Tab after the wrap stays inside the dialog', visits.every((v) => v.inside))
  check('Tab reaches the heading again after the wrap', visits.filter((v) => v.tag === 'SUMMARY' && v.text === 'First').length >= 2, visits.map((v) => v.text).join(' > '))
  await page.context().close()
})

// A disabled radio group and a hidden input sit first in the DOM. The cycle must skip them: Shift+Tab from the safe action
// reaches Close, and Tab from Close goes on to the safe action instead of sticking on Close.
await scenario('Dialog skips controls that cannot take focus (real keys)', async () => {
  const page = await open('components-dialog--skips-unfocusable-controls', { ready: 'dialog[open]' })
  // The story's play function opens the dialog and ends on Keep workspace. Close it, then open it with a real click on the opener.
  await page.keyboard.press('Escape')
  await settle(page, () => !document.querySelector('dialog[open]'))
  await page.getByRole('button', { name: 'Delete Analytics' }).click()
  await page.waitForSelector('dialog[open]', { timeout: 5000 })
  check('opens with focus on the safe action', (await activeText(page)) === 'Keep workspace', await activeText(page))
  await page.keyboard.press('Shift+Tab')
  const onClose = await page.evaluate(
    () => document.activeElement?.classList.contains('dialog__close') === true && !!document.activeElement.closest('dialog'),
  )
  check('Shift+Tab from the safe action reaches the Close button, inside the dialog', onClose, await activeText(page))
  // Tab from Close on its own: focus is put on Close first, so this check does not depend on the Shift+Tab step above.
  await page.getByRole('button', { name: 'Close' }).focus()
  await page.keyboard.press('Tab')
  check('Tab from Close is not stuck: it wraps to Keep workspace', (await activeText(page)) === 'Keep workspace', await activeText(page))
  await page.keyboard.press('Tab')
  check('Tab moves on to Delete workspace', (await activeText(page)) === 'Delete workspace', await activeText(page))
  await page.context().close()
})

// Focus on open starts on a checked radio or the selected tab, not on the safe action. Focus on open must land on that
// tab stop, real Shift+Tab from it must reach Close inside the dialog, and Tab from Close must come back to it.
// Each step has its own check: the stop is focused first, so the Shift+Tab check does not depend on the focus check.
// Like the summary check: Escape closes the story's dialog, then Enter on the opener opens it the way a user does.
const TAB_STOPS = [
  ['components-dialog--trap-starts-on-checked-radio', 'input[type="radio"][value="no"]'],
  ['components-dialog--trap-starts-on-selected-tab', '[role="tab"][aria-selected="true"]'],
]
for (const [id, stop] of TAB_STOPS) {
  await scenario(`Dialog starts on the real tab stop (real keys): ${id}`, async () => {
    const page = await open(id, { ready: 'dialog[open]' })
    await page.keyboard.press('Escape')
    await settle(page, () => !document.querySelector('dialog[open]'))
    await page.keyboard.press('Enter')
    await page.waitForSelector('dialog[open]', { timeout: 5000 })
    const onStop = () => page.evaluate((selector) => document.activeElement?.matches(selector) === true, stop)
    // Where focus is, short: a failing Tab can leave the dialog for <body>, whose text is the whole page.
    const where = () =>
      page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.className || ''} inside=${!!document.activeElement?.closest('dialog')}`)
    check(`${id}: focus on open is on the tab stop`, await onStop(), await where())
    await page.locator(`dialog[open] ${stop}`).focus()
    await page.keyboard.press('Shift+Tab')
    const onClose = await page.evaluate(
      () => document.activeElement?.classList.contains('dialog__close') === true && !!document.activeElement.closest('dialog'),
    )
    check(`${id}: Shift+Tab from the tab stop reaches Close, inside the dialog`, onClose, await where())
    await page.locator('dialog[open] .dialog__close').focus()
    await page.keyboard.press('Tab')
    check(`${id}: Tab from Close returns to the tab stop`, await onStop(), await where())
    await page.context().close()
  })
}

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

// The first control of each component must take a real Tab and show a ring: a solid outline of at least 2px,
// which Windows high contrast keeps. Dialog focuses its first button itself; the MenuButton story ends with its
// menu open, so Escape returns focus to the trigger.
const FIRST_STOP = [
  ['components-button--primary', 'Tab'],
  ['components-checkbox--default', 'Tab'],
  ['components-radiogroup--default', 'Tab'],
  ['components-accordion--default', 'Tab'],
  ['components-tabs--default', 'Tab'],
  ['components-textfield--default', 'Tab'],
  ['components-dialog--default', null],
  ['components-menubutton--default', 'Escape'],
  // Empty: its play leaves focus alone, so the first real Tab lands on the first sort button.
  ['components-table--empty', 'Tab'],
  // Stories whose play leaves focus alone, so the first real Tab lands on the control.
  ['components-select--with-error', 'Tab'],
  ['components-combobox--with-error', 'Tab'],
  ['components-textarea--with-error', 'Tab'],
  ['components-switch--on', 'Tab'],
]
// Each story has its own page, so they run 8 at a time; the results are printed in list order.
for (const forcedColors of ['none', 'active']) {
  await scenario(`Focus ring on the first control (forced colours: ${forcedColors})`, async () => {
    // allSettled: one story that fails to open is reported on its own line, and the other results still print.
    const results = await Promise.allSettled(
      FIRST_STOP.map(async ([id, key]) => {
        const page = await open(id, { forcedColors })
        // Proves the emulation is on, so the 'active' pass really runs under forced colours.
        const forced = forcedColors === 'active' && id === FIRST_STOP[0][0] ? await page.evaluate(() => matchMedia('(forced-colors: active)').matches) : undefined
        if (key) await page.keyboard.press(key)
        const ring = await page.evaluate(() => {
          const el = document.activeElement
          const style = getComputedStyle(el)
          return { name: el?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 30) || el?.tagName, style: style.outlineStyle, width: parseFloat(style.outlineWidth) }
        })
        await page.context().close()
        return { id, forced, ring }
      }),
    )
    results.forEach((result, i) => {
      const id = FIRST_STOP[i][0]
      if (result.status === 'rejected') {
        return check(`${id} opens for the focus ring (forced colours: ${forcedColors})`, false, String(result.reason?.message ?? result.reason).split('\n')[0])
      }
      const { forced, ring } = result.value
      if (forced !== undefined) check('forced colours are switched on', forced)
      check(`${id} shows a focus ring`, ring.style === 'solid' && ring.width >= 2, `${ring.name}: ${ring.style} ${ring.width}px`)
    })
  })
}

// Native controls do their own keyboard work; these press real keys, not the story's user-event play.
await scenario('Native controls keep their keyboard behaviour (real keys)', async () => {
  // Button: Enter and Space each click the native element, which runs its onClick.
  let page = await open('components-button--primary')
  await page.keyboard.press('Tab')
  await page.evaluate(() => {
    window.activations = 0
    document.querySelector('button.btn').addEventListener('click', () => window.activations++)
  })
  await page.keyboard.press('Enter')
  await page.keyboard.press(' ')
  const clicks = await page.evaluate(() => window.activations)
  check('Button: Enter and Space each click it', clicks === 2, `${clicks} click(s)`)
  await page.context().close()

  // Checkbox: Tab reaches the box, Space checks it.
  page = await open('components-checkbox--default')
  await page.keyboard.press('Tab')
  const box = page.getByRole('checkbox', { name: 'Send me release notes' })
  check('Checkbox: Tab reaches the box', await box.evaluate((el) => el === document.activeElement))
  await page.keyboard.press(' ')
  check('Checkbox: Space checks it', await box.isChecked())
  await page.context().close()

  // RadioGroup: one tab stop. Tab enters on the first choice, ArrowDown moves and selects, the next Tab leaves.
  page = await open('components-radiogroup--default')
  const focusedRadio = () => page.evaluate(() => (document.activeElement?.type === 'radio' ? document.activeElement.value : null))
  await page.keyboard.press('Tab')
  check('RadioGroup: Tab enters on the first choice', (await focusedRadio()) === 'email', String(await focusedRadio()))
  await page.keyboard.press('ArrowDown')
  check(
    'RadioGroup: ArrowDown moves focus and selects the next choice',
    (await focusedRadio()) === 'sms' && (await page.getByRole('radio', { name: 'Text message' }).isChecked()),
  )
  await page.keyboard.press('Tab')
  check('RadioGroup: the next Tab leaves the group', (await focusedRadio()) === null, String(await focusedRadio()))
  await page.keyboard.press('Shift+Tab')
  check('RadioGroup: Shift+Tab re-enters on the checked choice', (await focusedRadio()) === 'sms', String(await focusedRadio()))
  await page.context().close()

  // Accordion: the heading is the control. Enter opens, Space closes; the state is the details "open" attribute.
  page = await open('components-accordion--default')
  await page.keyboard.press('Tab')
  const section = page.locator('details').first()
  const isOpen = () => section.evaluate((el) => el.hasAttribute('open'))
  check('Accordion: Tab reaches the first heading', await page.evaluate(() => document.activeElement?.tagName === 'SUMMARY'))
  check('Accordion: the section starts closed', !(await isOpen()))
  await page.keyboard.press('Enter')
  const opened = await isOpen()
  check('Accordion: Enter opens the section', opened)
  await page.keyboard.press(' ')
  // Requires the section to be open first, so a failed Enter cannot make this pass.
  check('Accordion: Space closes it', opened && !(await isOpen()))
  await page.context().close()
})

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

// An unbroken title wider than the dialog wraps inside it: the page and the dialog itself must not scroll sideways.
await scenario('Long dialog title on a 320 px screen', async () => {
  const page = await open('components-dialog--long-title', { viewport: { width: 320, height: 700 }, ready: 'dialog[open]' })
  const overflow = await page.evaluate(() => {
    const dialog = document.querySelector('dialog')
    return {
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      dialog: dialog.scrollWidth - dialog.clientWidth,
    }
  })
  check('the page does not scroll sideways', overflow.page <= 0, `overflow ${overflow.page}px`)
  check('the dialog does not scroll sideways: its title wraps inside it', overflow.dialog <= 0, `overflow ${overflow.dialog}px`)
  await page.context().close()
})

// An unbroken word wider than the panel wraps inside it: the panel and the page must not scroll sideways.
await scenario('Tabs panel with an unbroken word on a 320 px screen', async () => {
  const page = await open('components-tabs--long-panel', { viewport: { width: 320, height: 700 }, ready: '.tabs__panel' })
  const overflow = await page.evaluate(() => {
    const panel = document.querySelector('.tabs__panel')
    return {
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      panel: panel.scrollWidth - panel.clientWidth,
    }
  })
  check('the page does not scroll sideways', overflow.page <= 0, `overflow ${overflow.page}px`)
  check('the panel wraps its unbroken word', overflow.panel <= 0, `overflow ${overflow.panel}px`)
  await page.context().close()
})

// A long dialog scrolls inside itself. A real wheel over it must reach its end without scrolling the page behind.
await scenario('Long dialog on a 320 px screen (real wheel)', async () => {
  const page = await open('components-dialog--long-content', { viewport: { width: 320, height: 480 }, ready: 'dialog[open]' })
  // A tall page behind the dialog, so a wheel that leaks through would really scroll it.
  await page.evaluate(() => {
    const spacer = document.createElement('div')
    spacer.style.height = '3000px'
    document.body.append(spacer)
  })
  const box = await page.locator('dialog').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400)
  await page.waitForTimeout(300) // a page that scrolls by mistake would move within this time
  const state = await page.evaluate(() => {
    const dialog = document.querySelector('dialog')
    const onScreen = (el) => {
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !!hit && el.contains(hit)
    }
    const button = (name) => [...dialog.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
    return {
      pageCanScroll: document.documentElement.scrollHeight > innerHeight,
      atEnd: dialog.scrollTop + dialog.clientHeight >= dialog.scrollHeight - 1,
      scrollTop: dialog.scrollTop,
      close: onScreen(button('Close')),
      actions: ['Keep workspace', 'Delete workspace'].every((name) => onScreen(button(name))),
      scrollY: window.scrollY,
    }
  })
  check('the page behind is tall enough to scroll', state.pageCanScroll)
  check('the wheel scrolls the dialog to its end', state.scrollTop > 0 && state.atEnd, `scrollTop ${state.scrollTop}, atEnd ${state.atEnd}`)
  check('the close button is on screen and can be pressed', state.close)
  check('the actions are on screen and can be pressed', state.actions)
  check('the page behind does not scroll', state.scrollY === 0, `scrollY ${state.scrollY}`)
  // Escape closes it, focus goes back to the opener, and Enter opens it again: it must start at the top, with the title on screen.
  await page.keyboard.press('Escape')
  await settle(page, () => !document.querySelector('dialog[open]'))
  await page.keyboard.press('Enter')
  await page.waitForSelector('dialog[open]', { timeout: 5000 })
  const reopened = await page.evaluate(() => {
    const dialog = document.querySelector('dialog')
    const title = dialog.querySelector('h2').getBoundingClientRect()
    const box = dialog.getBoundingClientRect()
    return { scrollTop: dialog.scrollTop, titleInBox: title.top >= box.top && title.bottom <= box.bottom }
  })
  check('reopened with Enter, the dialog starts at the top', reopened.scrollTop === 0, `scrollTop ${reopened.scrollTop}`)
  check('the title is inside the dialog box when it opens', reopened.titleInBox)
  check('Keep workspace has focus when it opens', (await activeText(page)) === 'Keep workspace', await activeText(page))
  await page.context().close()
})

await scenario('Reduced motion', async () => {
  const button = await open('components-button--loading', { reducedMotion: 'reduce' })
  const spinner = await button.locator('.btn__spinner').evaluate((el) => getComputedStyle(el).animationName)
  check('spinner stops spinning', spinner === 'none', spinner)
  await button.context().close()
  const dialog = await open('components-dialog--open-light', { reducedMotion: 'reduce', ready: 'dialog[open]' })
  const transition = await dialog.locator('dialog').evaluate((el) => getComputedStyle(el).transitionProperty)
  check('dialog only fades', /opacity/.test(transition) && !/transform/.test(transition), transition)
  await dialog.context().close()
})

// Stage 4 motion, component by component. By default each one moves with transform (or height, for Accordion);
// with reduced motion no transform moves: its transition or animation is gone, and only a fade may stay.
// Read from computed styles right after the interaction, so no fixed wait is needed.
const motionOf = (page, selector, pseudo) =>
  page.locator(selector).first().evaluate((el, ps) => {
    const style = getComputedStyle(el, ps)
    const seconds = Math.max(...style.transitionDuration.split(',').map((value) => parseFloat(value)))
    return { property: style.transitionProperty, seconds, animation: style.animationName }
  }, pseudo ?? null)
await scenario('Motion per component: transform moves by default, not under reduced motion', async () => {
  const cases = [
    ['Button press', 'components-button--primary', null, '.btn', null, 'transition'],
    ['Checkbox check', 'components-checkbox--default', (page) => page.locator('.checkbox__input').click(), '.checkbox__input', null, 'animation'],
    ['RadioGroup choice', 'components-radiogroup--default', (page) => page.locator('.radio-group__input').nth(1).click(), '.radio-group__input:checked', null, 'animation'],
    ['Tabs underline', 'components-tabs--default', null, '.tabs__list', '::after', 'transition'],
    ['Dialog', 'components-dialog--open-light', null, 'dialog', null, 'transition'],
    ['MenuButton menu', 'components-menubutton--open-light', null, '.menu-button__menu', null, 'transition'],
    ['Combobox list', 'components-combobox--default', null, '.combobox__list', null, 'transition'],
    ['Switch knob', 'components-switch--default', (page) => page.locator('.switch__input').click(), '.switch__knob', null, 'transition'],
  ]
  for (const [name, id, act, selector, pseudo, kind] of cases) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await open(id, { reducedMotion, ready: selector.replace(':checked', '') })
      if (act) await act(page)
      const motion = await motionOf(page, selector, pseudo)
      const moves = kind === 'animation' ? motion.animation !== 'none' : /transform|all/.test(motion.property) && motion.seconds > 0
      if (reducedMotion === 'no-preference') check(`${name} moves by default`, moves, JSON.stringify(motion))
      else check(`${name} has no transform motion with reduced motion`, !moves, JSON.stringify(motion))
      await page.context().close()
    }
  }
  // Accordion: the content height runs where the browser can animate it, and is instant with reduced motion.
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const page = await open('components-accordion--default', { reducedMotion, ready: '.accordion__item' })
    const motion = await motionOf(page, '.accordion__item', '::details-content')
    const supported = await page.evaluate(() => CSS.supports('selector(::details-content)') && CSS.supports('interpolate-size: allow-keywords'))
    if (reducedMotion === 'no-preference') check('Accordion content height runs by default (Chromium)', !supported || (/block-size/.test(motion.property) && motion.seconds > 0), JSON.stringify(motion))
    else check('Accordion content opens at once with reduced motion', motion.seconds === 0, JSON.stringify(motion))
    await page.context().close()
  }
})

// The sliding Tabs underline ends under the tab that was chosen, with real keys, and it scrolls with the list.
await scenario('Tabs underline follows the selected tab (real keys)', async () => {
  const page = await open('components-tabs--default', { ready: '.tabs__list[data-indicator]' })
  await page.getByRole('tab').first().focus()
  await page.keyboard.press('End')
  const lined = () =>
    page.evaluate(() => {
      const list = document.querySelector('.tabs__list')
      const tab = list.querySelector('[aria-selected="true"]')
      const style = getComputedStyle(list, '::after')
      const [scaleX, , , , x] = style.transform.match(/-?[\d.]+/g).map(Number)
      return Math.abs(x - tab.offsetLeft) < 1 && Math.abs(scaleX - tab.offsetWidth) < 1
    })
  await settle(page, () => {
    const list = document.querySelector('.tabs__list')
    return list.getAnimations({ subtree: true }).length === 0
  })
  check('after End, the underline sits under the last tab', await lined())
  await page.context().close()
})

// The page's real pixels in a box, as [r, g, b] per pixel: a screenshot decoded by the page's own canvas, so no PNG
// library is needed. Reads what was drawn, so it catches a bar placed by a wrong formula that the styles agree with.
const pixelsOf = async (page, clip) => {
  const png = (await page.screenshot({ clip })).toString('base64')
  return page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const context = canvas.getContext('2d')
    context.drawImage(bitmap, 0, 0)
    const rgba = context.getImageData(0, 0, bitmap.width, bitmap.height).data
    const out = []
    for (let i = 0; i < rgba.length; i += 4) out.push([rgba[i], rgba[i + 1], rgba[i + 2]])
    return out
  }, png)
}
const near = (a, b) => a.every((value, i) => Math.abs(value - b[i]) <= 24)
const rgbOf = (colour) => colour.match(/\d+/g).slice(0, 3).map(Number)

// Right-to-left text: dir="rtl" on <html> (how a right-to-left site sets it) and on a wrapper (the RightToLeft stories).
// The Tabs underline is found in the screenshot's pixels under the selected tab, after real arrow keys; the Switch knob
// is on the right when off and slides to the left when Space turns it on. Reduced motion, so nothing is mid-slide.
await scenario('Right-to-left: Tabs underline and arrows, Switch knob (real keys, real pixels)', async () => {
  // At 'interactive' the page is parsed and its scripts have not run yet, so the components first render right to left.
  const toRtl = () => document.addEventListener('readystatechange', () => document.documentElement.setAttribute('dir', 'rtl'), { once: true })
  for (const [id, init, label] of [
    ['components-tabs--default', toRtl, '<html dir="rtl">'],
    ['components-tabs--right-to-left', undefined, 'RightToLeft story'],
    ['components-tabs--right-to-left-dark', undefined, 'RightToLeft story, dark'],
    ['components-tabs--right-to-left-wrapped', undefined, 'wrapped, 200 px'],
  ]) {
    const page = await open(id, { init, reducedMotion: 'reduce', ready: '.tabs__list[data-indicator]' })
    const accent = rgbOf(await page.evaluate(() => getComputedStyle(document.querySelector('.tabs__list'), '::after').backgroundColor))
    // The share of accent pixels in the 3px band at the bottom of each tab: the selected one's bar, and the others.
    const bands = async () => {
      const boxes = await page.evaluate(() =>
        [...document.querySelectorAll('[role="tab"]')].map((tab) => {
          const box = tab.getBoundingClientRect()
          return { selected: tab.getAttribute('aria-selected') === 'true', name: tab.textContent, x: box.left + 4, y: box.bottom - 3, width: box.width - 8, height: 3 }
        }),
      )
      return Promise.all(
        boxes.map(async ({ selected, name, ...clip }) => {
          const pixels = await pixelsOf(page, clip)
          return { selected, name, share: pixels.filter((pixel) => near(pixel, accent)).length / pixels.length }
        }),
      )
    }
    const underSelected = async (step) => {
      const found = await bands()
      const chosen = found.find((band) => band.selected)
      const others = found.filter((band) => !band.selected)
      check(
        `${label}: ${step}, the underline is drawn under "${chosen?.name}" and under no other tab`,
        !!chosen && chosen.share > 0.9 && others.every((band) => band.share < 0.1),
        found.map((band) => `${band.name} ${band.share.toFixed(2)}`).join(', '),
      )
    }
    const firstRight = await page.evaluate(() => {
      const [a, b] = document.querySelectorAll('[role="tab"]')
      return getComputedStyle(a).direction === 'rtl' && a.getBoundingClientRect().left > b.getBoundingClientRect().left
    })
    check(`${label}: the first tab is on the right`, firstRight)
    await underSelected('on load')
    await page.getByRole('tab', { selected: true }).focus()
    await page.keyboard.press('ArrowLeft')
    check(`${label}: ArrowLeft moves to the next tab (Keyboard)`, (await activeText(page)) === 'Keyboard', await activeText(page))
    await underSelected('after ArrowLeft')
    await page.keyboard.press('End')
    await underSelected('after End')
    await page.keyboard.press('ArrowRight')
    check(`${label}: ArrowRight moves back to the previous tab`, (await activeText(page)) === 'Keyboard', await activeText(page))
    await page.context().close()
  }

  for (const [id, init, label] of [
    ['components-switch--default', toRtl, '<html dir="rtl">'],
    ['components-switch--right-to-left', undefined, 'RightToLeft story'],
    ['components-switch--right-to-left-dark', undefined, 'RightToLeft story, dark'],
  ]) {
    const page = await open(id, { init, reducedMotion: 'reduce', ready: '.switch__input' })
    const knob = () =>
      page.evaluate(() => {
        const track = document.querySelector('.switch__input').getBoundingClientRect()
        const box = document.querySelector('.switch__knob').getBoundingClientRect()
        return { fromLeft: box.left - track.left, fromRight: track.right - box.right, checked: document.querySelector('.switch__input').checked }
      })
    // The stories' play functions may leave the switch on, so Space is pressed until it is off, then once more.
    await page.locator('.switch__input').focus()
    if ((await knob()).checked) await page.keyboard.press('Space')
    const off = await knob()
    check(`${label}: off, the knob is at the right (start) end`, !off.checked && off.fromRight < 8 && off.fromLeft > 16, JSON.stringify(off))
    await page.keyboard.press('Space')
    const on = await knob()
    check(`${label}: Space turns it on and the knob is at the left (end) end`, on.checked && on.fromLeft < 8 && on.fromRight > 16, JSON.stringify(on))
    await page.context().close()
  }

  // A scrolling list in right-to-left text fades its end, the left edge, and after End its start, the right edge.
  const page = await open('components-tabs--right-to-left-scrolling', { reducedMotion: 'reduce', ready: '.tabs__list[data-indicator]' })
  const fade = () =>
    page.evaluate(() => {
      const list = document.querySelector('.tabs__list')
      const mask = getComputedStyle(list).maskImage
      return { mask, left: /to left|270deg/.test(mask) }
    })
  await page.getByRole('tab', { selected: true }).focus()
  await page.keyboard.press('Home')
  await settle(page, () => document.querySelector('.tabs__list').hasAttribute('data-more-end'))
  const atStart = await fade()
  check('RightToLeftScrolling: at the start, the left edge fades (more tabs to the left)', atStart.left, atStart.mask)
  await page.keyboard.press('End')
  await settle(page, () => document.querySelector('.tabs__list').hasAttribute('data-more-start'))
  const atEnd = await fade()
  check('RightToLeftScrolling: after End, the right edge fades (more tabs to the right)', !atEnd.left && /to right|90deg/.test(atEnd.mask), atEnd.mask)
  await page.context().close()
})

// Right-to-left on <html>, as a right-to-left site sets it, on the component stories themselves: the error icon, the
// Checkbox and Radio boxes, the Alert icon and the Select arrow change sides (read from the screenshot's pixels where a
// colour marks the part), and the MenuButton menu opens under the trigger's right edge and follows real arrow keys.
await scenario('Right-to-left on <html>: error icon, Checkbox, Radio, Alert, Select arrow, MenuButton (real keys, real pixels)', async () => {
  const toRtl = () => document.addEventListener('readystatechange', () => document.documentElement.setAttribute('dir', 'rtl'), { once: true })
  // The middle of `part` against the middle of `text`: in right-to-left text the part is on the right.
  const sides = async (page, part, text) =>
    page.evaluate(([partSelector, textSelector]) => {
      const middle = (el) => {
        const box = el.getBoundingClientRect()
        return box.left + box.width / 2
      }
      const partEl = document.querySelector(partSelector)
      const textEl = document.querySelector(textSelector)
      return { dir: getComputedStyle(partEl).direction, part: Math.round(middle(partEl)), text: Math.round(middle(textEl)) }
    }, [part, text])
  for (const [id, part, text, name] of [
    ['components-textfield--with-error', '.tf__icon', '.tf__error', 'TextField error icon'],
    ['components-checkbox--with-error', '.checkbox__input', '.checkbox__label', 'Checkbox box'],
    ['components-checkbox--with-error', '.checkbox__icon', '.checkbox__error', 'Checkbox error icon'],
    ['components-radiogroup--default', 'input[type="radio"]', '.radio-group label', 'Radio circle'],
    ['components-alert--variants', '.alert__icon', '.alert__message', 'Alert icon'],
  ]) {
    const page = await open(id, { init: toRtl, reducedMotion: 'reduce', ready: part })
    const found = await sides(page, part, text)
    check(`${name}: on the right of its text in right-to-left`, found.dir === 'rtl' && found.part > found.text, JSON.stringify(found))
    await page.context().close()
  }

  // The Select arrow, found by its colour (the text colour) in the screenshot: in the left third of the box, not the right.
  const page = await open('components-select--default', { init: toRtl, reducedMotion: 'reduce', ready: '.select__control' })
  const select = await page.evaluate(() => {
    const control = document.querySelector('.select__control')
    const box = control.getBoundingClientRect()
    return { x: box.left, y: box.top, width: box.width, height: box.height, colour: getComputedStyle(document.querySelector('.select__arrow')).color }
  })
  // The chosen option's text has the arrow's colour too, so it is made transparent: only the arrow is left in that colour.
  await page.addStyleTag({ content: '.select__control { color: transparent !important; }' })
  const third = Math.floor(select.width / 3)
  const inkIn = async (x) => {
    const pixels = await pixelsOf(page, { x, y: select.y + 4, width: third, height: select.height - 8 })
    return pixels.filter((pixel) => near(pixel, rgbOf(select.colour))).length
  }
  const left = await inkIn(select.x)
  const right = await inkIn(select.x + select.width - third)
  check('Select: the arrow is drawn at the left end in right-to-left (pixels of the arrow colour)', left >= 4 && right * 4 < left, `left ${left}, right ${right}`)
  await page.context().close()

  // MenuButton: Enter opens the menu under the trigger, lined up with its right edge; arrows and Escape still work.
  const menuPage = await open('components-menubutton--default', { init: toRtl, reducedMotion: 'reduce', ready: '.menu-button__trigger' })
  // The story's play leaves its menu open: a click outside closes it first.
  if ((await menuPage.locator('.menu-button__trigger').getAttribute('aria-expanded')) === 'true') await menuPage.mouse.click(2, 2)
  await settle(menuPage, () => !document.querySelector('[role="menu"]'))
  await menuPage.locator('.menu-button__trigger').focus()
  await menuPage.keyboard.press('Enter')
  await settle(menuPage, () => document.activeElement?.getAttribute('role') === 'menuitem')
  const menu = await menuPage.evaluate(() => {
    const trigger = document.querySelector('.menu-button__trigger').getBoundingClientRect()
    const list = document.querySelector('[role="menu"]').getBoundingClientRect()
    return { dir: getComputedStyle(document.querySelector('[role="menu"]')).direction, right: Math.round(trigger.right - list.right), below: list.top >= trigger.bottom - 1, focused: document.activeElement.textContent }
  })
  check('MenuButton: Enter opens the menu below the trigger, its right edge on the trigger\'s right edge', menu.dir === 'rtl' && Math.abs(menu.right) <= 1 && menu.below, JSON.stringify(menu))
  const firstItem = menu.focused
  await menuPage.keyboard.press('ArrowDown')
  const second = await activeText(menuPage)
  check('MenuButton: ArrowDown moves to the next item in right-to-left too', second !== firstItem && !!second, `${firstItem} -> ${second}`)
  await menuPage.keyboard.press('Escape')
  check('MenuButton: Escape closes the menu and returns focus to the trigger', (await menuPage.evaluate(() => document.activeElement?.classList.contains('menu-button__trigger'))) === true)
  await menuPage.context().close()
})

// Target size (WCAG 2.2, 2.5.8) in the templates, in the real browser at 1280 px and at 320 px with 200% text: every
// visible link, button, field, summary, tab and menu item is 24 by 24 CSS px or more. A Checkbox or Radio is measured
// with its label, which is part of its target. The Target size page measures the components; this covers the pages.
await scenario('Target size: every control in the templates is 24 by 24 or more (1280 px, and 320 px with 200% text)', async () => {
  const bigText = () => document.addEventListener('readystatechange', () => { document.documentElement.style.fontSize = '32px' }, { once: true })
  for (const id of ['templates-dashboard--overview', 'templates-settings-form--invalid']) {
    for (const [viewport, init, label] of [
      [{ width: 1280, height: 800 }, undefined, '1280 px'],
      [{ width: 320, height: 700 }, bigText, '320 px, 32px text'],
    ]) {
      const page = await open(id, { viewport, init, reducedMotion: 'reduce' })
      const small = await page.evaluate(() => {
        const targets = [...document.querySelectorAll('#storybook-root :is(a[href], button, input, select, textarea, summary, [role="tab"], [role="menuitem"])')]
        return targets
          .map((element) => {
            const hit = element.matches('input[type="checkbox"], input[type="radio"]') && element.closest('label') ? element.closest('label') : element
            const box = hit.getBoundingClientRect()
            const style = getComputedStyle(element)
            return { name: (element.textContent || element.getAttribute('aria-label') || element.name || element.tagName).trim().slice(0, 40), width: Math.round(box.width * 10) / 10, height: Math.round(box.height * 10) / 10, shown: box.width > 1 && box.height > 1 && style.visibility !== 'hidden' }
          })
          .filter((target) => target.shown && (target.width < 23.5 || target.height < 23.5))
      })
      check(`${id} at ${label}: no visible target below 24 by 24`, small.length === 0, small.map((target) => `${target.name} ${target.width}x${target.height}`).join('; '))
      await page.context().close()
    }
  }
})

// User preferences, each turned on in the browser (emulateMedia, or the DevTools protocol for reduced transparency): the
// page's live line follows it, and a real component on the page changes (reduced motion, forced colours) or provably
// does not (more contrast, colour scheme, reduced transparency: the page says "not supported" for those). The theme
// changes with data-theme, and 200% text doubles a Button's text.
await scenario('User preferences: each one turned on in the browser, and what really changes', async () => {
  const id = 'foundations-user-preferences--default'
  // The live line is React state set by a matchMedia listener, so it is waited for (at most a second), then read.
  const live = async (page, media) => {
    await settle(page, (query) => document.querySelector(`[data-live="${query}"]`)?.dataset.on === 'true', 1000, media)
    return page.evaluate((query) => document.querySelector(`[data-live="${query}"]`)?.dataset.on, media)
  }
  const look = (page) =>
    page.evaluate(() => {
      const style = (selector) => getComputedStyle(document.querySelector(selector))
      return {
        spinner: style('.tokdoc__pref-spinner .btn__spinner').animationName,
        arrow: style('[data-preference="forced-colors"] .select__arrow').color,
        track: style('[data-preference="contrast"] .switch__input').backgroundColor,
        trackBorder: style('[data-preference="contrast"] .switch__input').borderTopColor,
        surface: style('[data-preference="color-scheme"] .tokdoc__pref-example').backgroundColor,
        page: style('.tokdoc').color,
        badge: style('[data-preference="transparency"] .badge').backgroundColor,
      }
    })
  let page = await open(id, { ready: '[data-live]' })
  const before = await look(page)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  const reduced = await look(page)
  check('Reduced motion on: the live line says on, and the busy Button stops spinning', (await live(page, '(prefers-reduced-motion: reduce)')) === 'true' && before.spinner !== 'none' && reduced.spinner === 'none', `${before.spinner} -> ${reduced.spinner}`)
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  await page.emulateMedia({ forcedColors: 'active' })
  const forced = await look(page)
  check('Forced colours on: the live line says on, and the Select arrow takes the system text colour', (await live(page, '(forced-colors: active)')) === 'true' && forced.arrow !== before.arrow, `${before.arrow} -> ${forced.arrow}`)
  await page.emulateMedia({ forcedColors: 'none' })

  await page.emulateMedia({ contrast: 'more' })
  const more = await look(page)
  check('More contrast on: the live line says on, and nothing changes (not supported, as the page says)', (await live(page, '(prefers-contrast: more)')) === 'true' && more.track === before.track && more.trackBorder === before.trackBorder, `${before.track} / ${more.track}`)
  await page.emulateMedia({ contrast: 'no-preference' })

  await page.emulateMedia({ colorScheme: 'dark' })
  const darkScheme = await look(page)
  check('Dark colour scheme on: the live line says on, and the page keeps its light theme (not followed, as the page says)', (await live(page, '(prefers-color-scheme: dark)')) === 'true' && darkScheme.surface === before.surface && darkScheme.page === before.page, `${before.surface} / ${darkScheme.surface}`)
  await page.emulateMedia({ colorScheme: 'light' })

  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
  const clear = await look(page)
  check('Reduced transparency on: the live line says on, and nothing changes (not supported, as the page says)', (await live(page, '(prefers-reduced-transparency: reduce)')) === 'true' && clear.badge === before.badge && clear.surface === before.surface, `${before.badge} / ${clear.badge}`)
  await page.context().close()

  // The theme is data-theme, not the system setting: the dark story's surface differs from the light one's.
  page = await open('foundations-user-preferences--default-dark', { ready: '[data-live]' })
  const themed = await look(page)
  check('data-theme="dark" changes the surface (the theme is the app\'s choice)', themed.surface !== before.surface && (await page.evaluate(() => document.querySelector('[data-theme-now]').dataset.themeNow)) === 'dark', `${before.surface} -> ${themed.surface}`)
  await page.context().close()

  // 200% text: the root at 32px doubles the Button's text, and the live line reads it.
  const size = async (init) => {
    const sized = await open(id, { ready: '.tokdoc__pref-text button', init })
    const found = await sized.evaluate(() => ({ button: parseFloat(getComputedStyle(document.querySelector('.tokdoc__pref-text button')).fontSize), live: document.querySelector('[data-text-now]').dataset.textNow }))
    await sized.context().close()
    return found
  }
  const normal = await size(undefined)
  const doubled = await size(() => document.addEventListener('readystatechange', () => { document.documentElement.style.fontSize = '32px' }, { once: true }))
  check('200% text: the root at 32px doubles the Button text, and the live line says 32', doubled.button === normal.button * 2 && doubled.live === '32', `${normal.button}px -> ${doubled.button}px, live ${doubled.live}`)
})

// Data visualization: the SVG colour vision filters draw what the page's numbers say (each swatch's pixels against the
// simulated colour the test checks), and the Dashboard's charts keep the rules: legend in drawing order, a different
// legend shape per series, and a name and a data table for each chart.
await scenario('Data visualization: colour vision filters match the numbers; Dashboard legends, shapes and tables', async () => {
  for (const id of ['foundations-data-visualization--default', 'foundations-data-visualization--default-dark']) {
    const page = await open(id, { ready: '.tokdoc__sim-swatch' })
    const swatches = await page.evaluate(() =>
      [...document.querySelectorAll('.tokdoc__sim-swatch')].map((swatch) => ({ sim: swatch.closest('[data-simulation]').dataset.simulation, token: swatch.dataset.token, expected: swatch.dataset.expected })),
    )
    const off = []
    for (const swatch of swatches) {
      // On screen first: a clip is taken from the viewport.
      const box = await page.evaluate(([sim, token]) => {
        const el = document.querySelector(`[data-simulation="${sim}"] .tokdoc__sim-swatch[data-token="${token}"]`)
        el.scrollIntoView({ block: 'center' })
        const rect = el.getBoundingClientRect()
        return { x: Math.round(rect.left + rect.width / 2 - 2), y: Math.round(rect.top + rect.height / 2 - 2) }
      }, [swatch.sim, swatch.token])
      const pixels = await pixelsOf(page, { x: box.x, y: box.y, width: 4, height: 4 })
      const expected = [1, 3, 5].map((i) => parseInt(swatch.expected.slice(i, i + 2), 16))
      if (!pixels.every((pixel) => pixel.every((value, i) => Math.abs(value - expected[i]) <= 6))) off.push(`${swatch.sim} ${swatch.token}: ${pixels[0]} vs ${expected}`)
    }
    check(`${id}: each of ${swatches.length} filtered swatches shows the simulated colour the test checks (within 6 of 255)`, swatches.length >= 12 && off.length === 0, off.slice(0, 4).join('; '))
    await page.context().close()
  }

  const page = await open('templates-dashboard--overview', { ready: '.dash__legend' })
  const charts = await page.evaluate(() => {
    const seriesOf = (element) => {
      if (element.matches('.dash__seg-active')) return 1
      if (element.matches('.dash__seg-paused')) return 3
      return Number(element.className.baseVal?.match?.(/--(\d)/)?.[1] ?? element.className.match(/--(\d)/)?.[1])
    }
    const shapeOf = (swatch) => {
      const style = getComputedStyle(swatch)
      return `${style.borderRadius}|${style.clipPath}|${style.borderTopWidth}`
    }
    return {
      legends: [...document.querySelectorAll('.dash__legend')].map((legend) => {
        const card = legend.parentElement
        const drawn = [...new Set([...card.querySelectorAll('.dash__bar, .dash__seg-active, .dash__seg-paused')].map(seriesOf))]
        const listed = [...legend.querySelectorAll('.dash__swatch')].map((swatch) => Number(swatch.className.match(/dash__swatch--(\d)/)[1]))
        return { title: card.querySelector('h3')?.textContent, drawn, listed }
      }),
      shapes: [1, 2, 3].map((n) => document.querySelector(`.dash__swatch--${n}`)).filter(Boolean).map(shapeOf),
      named: [...document.querySelectorAll('.dash [role="img"]')].map((chart) => ({
        label: chart.getAttribute('aria-label') ?? '',
        table: !!chart.parentElement.querySelector('details.dash__data table'),
      })),
    }
  })
  for (const legend of charts.legends) {
    check(`Dashboard "${legend.title}": the legend lists the series in drawing order`, legend.drawn.length > 1 && JSON.stringify(legend.drawn) === JSON.stringify(legend.listed), `drawn ${legend.drawn}, legend ${legend.listed}`)
  }
  check('Dashboard: each series has its own legend shape (circle, hollow square, diamond)', charts.shapes.length === 3 && new Set(charts.shapes).size === 3, charts.shapes.join(' / '))
  check(`Dashboard: each of ${charts.named.length} charts has a text alternative and a data table`, charts.named.length >= 3 && charts.named.every((chart) => chart.label.length > 20 && chart.table), JSON.stringify(charts.named.map((chart) => chart.table)))
  await page.context().close()
})

// Foundations pages, with real keys and the real clipboard: Enter on a copy button puts var(--cl-*) on the clipboard and
// the polite status says so; the Layout slider follows the arrow keys; every Focus cell of Focus & States has a visible
// ring under forced colours (an outline, so it survives them); and each Foundations page fits 320 px with 200% text.
await scenario('Foundations: copy, slider, Focus & States under forced colours, 320 px with 200% text (real keys)', async () => {
  let page = await open('foundations-spacing--default', { permissions: ['clipboard-read', 'clipboard-write'], ready: '.tokdoc__copy-button' })
  await page.getByRole('button', { name: 'Copy var(--cl-space-4)' }).focus()
  await page.keyboard.press('Enter')
  await settle(page, () => document.querySelector('[role="status"]')?.textContent.includes('Copied'))
  const copied = await page.evaluate(async () => ({
    clipboard: await navigator.clipboard.readText(),
    status: document.querySelector('.tokdoc > [role="status"]').textContent,
    button: document.activeElement.textContent,
  }))
  check('Enter on "Copy var(--cl-space-4)" puts it on the clipboard', copied.clipboard === 'var(--cl-space-4)', copied.clipboard)
  check('the polite status says Copied, and the button shows it in words', copied.status === 'Copied var(--cl-space-4)' && copied.button.startsWith('Copied'), JSON.stringify(copied))
  await page.context().close()

  page = await open('foundations-layout-reflow--default', { ready: '.tokdoc__range' })
  const columns = () => page.evaluate(() => parseInt(document.querySelector('.tokdoc__measured[role="status"]').textContent))
  // The story's play leaves the box narrow, so End first: the whole width.
  await page.locator('.tokdoc__range').focus()
  await page.keyboard.press('End')
  await settle(page, () => parseInt(document.querySelector('.tokdoc__measured[role="status"]').textContent) > 1)
  const before = await columns()
  await page.keyboard.press('Home')
  await settle(page, (wide) => parseInt(document.querySelector('.tokdoc__measured[role="status"]').textContent) < wide, 1000, before)
  const after = await columns()
  check('Layout & Reflow: Home on the slider narrows the box and the column count follows', after < before && (await page.locator('.tokdoc__range').inputValue()) === '20', `${before} -> ${after}`)
  await page.keyboard.press('ArrowRight')
  check('Layout & Reflow: ArrowRight moves the slider one step', (await page.locator('.tokdoc__range').inputValue()) === '25')
  await page.context().close()

  for (const id of ['foundations-focus-states--default', 'foundations-focus-states--default-dark']) {
    page = await open(id, { forcedColors: 'active', ready: '.tokdoc__states' })
    await settle(page, () => document.querySelector('style[data-forced-states]')?.textContent && document.querySelectorAll('[data-force-focus]').length >= 11)
    const rings = await page.evaluate(() => ({
      forced: matchMedia('(forced-colors: active)').matches,
      cells: [...document.querySelectorAll('[data-sample-state="focus"]')].map((sample) => {
        const target = sample.querySelector('[data-force-focus]')
        const parts = [target, target?.nextElementSibling].filter(Boolean).map((el) => getComputedStyle(el))
        const ring = parts.find((style) => style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2)
        return { name: sample.closest('section').querySelector('h3').textContent, ring: ring ? `${ring.outlineWidth} ${ring.outlineStyle} ${ring.outlineColor}` : null }
      }),
    }))
    check(`${id}: forced colours are on`, rings.forced)
    const missing = rings.cells.filter((cell) => !cell.ring || /rgba\(.*,\s*0\)/.test(cell.ring))
    check(`${id}: every Focus cell (${rings.cells.length}) shows a visible outline ring under forced colours`, rings.cells.length >= 11 && missing.length === 0, missing.map((cell) => cell.name).join(', '))
    await shot(page, `${id}-forced.png`)
    await page.context().close()
  }

  // The live first cell is reached with a real Tab and shows the house ring.
  page = await open('foundations-focus-states--default', { ready: '.tokdoc__states' })
  await page.locator('body').click({ position: { x: 1, y: 1 } })
  await page.keyboard.press('Tab')
  const live = await page.evaluate(() => {
    const el = document.activeElement
    return { cell: el?.closest('[data-sample-state]')?.getAttribute('data-sample-state'), ring: getComputedStyle(el).outlineStyle, text: el?.textContent }
  })
  check('Focus & States: the first Tab lands on the live Button and shows its ring', live.cell === 'default' && live.ring === 'solid' && live.text === 'Save', JSON.stringify(live))
  await page.context().close()

  // Each Foundations page at 320 px with 200% text: nothing scrolls sideways.
  const { entries } = await (await fetch(`${origin}/index.json`)).json()
  const foundations = Object.values(entries).filter((entry) => entry.type === 'story' && entry.title.startsWith('Foundations/') && !entry.id.endsWith('-dark') && !(entry.tags ?? []).includes('!dev'))
  for (const { id } of foundations) {
    page = await open(id, { viewport: { width: 320, height: 700 }, init: () => document.addEventListener('readystatechange', () => { document.documentElement.style.fontSize = '32px' }, { once: true }) })
    const wide = await page.evaluate(() => ({
      font: getComputedStyle(document.documentElement).fontSize,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      culprit: [...document.querySelectorAll('#storybook-root *')].find((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && !el.closest('.tokdoc__scroll'))?.className ?? '',
    }))
    check(`${id} at 320 px with 32px text: no sideways scroll`, wide.font === '32px' && wide.overflow <= 0, JSON.stringify(wide))
    await page.context().close()
  }
})

// Closing fades the dialog out, but focus goes back to the opener at once: the motion never delays it.
await scenario('Dialog closes with a fade and returns focus at once (real keys)', async () => {
  const page = await open('components-dialog--default', { ready: 'dialog[open]' })
  await page.keyboard.press('Escape')
  const atOnce = await page.evaluate(() => ({
    open: document.querySelector('dialog').open,
    shown: getComputedStyle(document.querySelector('dialog')).display !== 'none',
    focus: document.activeElement?.textContent?.trim(),
  }))
  check('Escape removes [open] and returns focus to the opener at once', !atOnce.open && atOnce.focus === 'Delete Analytics', JSON.stringify(atOnce))
  check('the dialog is still drawn while it fades out (Chromium)', atOnce.shown, JSON.stringify(atOnce))
  await settle(page, () => getComputedStyle(document.querySelector('dialog')).display === 'none')
  check('the dialog is hidden once the fade ends', await page.evaluate(() => getComputedStyle(document.querySelector('dialog')).display === 'none'))
  await page.context().close()
})

// Press feedback (Button) and the Accordion chevron are transitions, so reduced motion must switch them off.
await scenario('Transitions with and without reduced motion', async () => {
  const durations = async (reducedMotion) => {
    const button = await open('components-button--primary', { reducedMotion })
    const press = await button.locator('button.btn').evaluate((el) => getComputedStyle(el).transitionDuration)
    await button.context().close()
    const accordion = await open('components-accordion--default', { reducedMotion })
    const chevron = await accordion
      .locator('.accordion__summary')
      .first()
      .evaluate((el) => getComputedStyle(el, '::after').transitionDuration)
    await accordion.context().close()
    return { press, chevron }
  }
  const normal = await durations('no-preference')
  const reduced = await durations('reduce')
  check('Button press transition runs by default', normal.press !== '0s', normal.press)
  check('Button press transition is off with reduced motion', reduced.press === '0s', reduced.press)
  check('Accordion chevron turns by default', normal.chevron !== '0s', normal.chevron)
  check('Accordion chevron does not turn with reduced motion', reduced.chevron === '0s', reduced.chevron)
})

// Forced colours replace the palette, so the selected tab's underline must differ from the idle ones, or the selection is invisible.
await scenario('Tabs under forced colours: the selected tab has its own underline', async () => {
  for (const id of ['components-tabs--default', 'components-tabs--default-dark']) {
    const page = await open(id, { forcedColors: 'active' })
    const underline = await page.evaluate(() => {
      const colour = (selected) => {
        const tab = document.querySelector(`[role="tab"][aria-selected="${selected}"]`)
        return tab ? getComputedStyle(tab).borderBottomColor : null
      }
      const bar = getComputedStyle(document.querySelector('.tabs__list'), '::after').content
      return { forced: matchMedia('(forced-colors: active)').matches, selected: colour('true'), idle: colour('false'), bar }
    })
    check(`${id}: forced colours are on`, underline.forced)
    check(`${id}: selected and idle underlines differ`, !!underline.selected && underline.selected !== underline.idle, `${underline.selected} vs ${underline.idle}`)
    // The sliding underline is not drawn here: the selected tab's own Highlight border marks it.
    check(`${id}: the sliding underline is off under forced colours`, underline.bar === 'none', underline.bar)
    await page.context().close()
  }
})

// Forced colours drop the box shadow, so a card shows its edge only through its border. Without the author's 1px border the UA's 3px dialog border shows instead, so the width is checked exactly.
// A transparent border is no edge at all (it reads as rgba(0, 0, 0, 0) even when it is 1px solid), so its colour must be a real one, not the card's background.
const transparent = (colour) => /^rgba\(.*,\s*0\)$/.test(colour)
await scenario('Card edges survive forced colours: each card has a solid, visible border', async () => {
  for (const [id, selector] of [
    ['components-dialog--open-light', '.dialog'],
    ['components-accordion--one-open', '.accordion__item'],
    ['components-menubutton--open-light', '.menu-button__menu'],
    ['templates-dashboard--default', '.dash__card'],
    ['templates-dashboard--default', '.dash__band'],
    ['templates-settings-form--empty', '.sf__card'],
  ]) {
    const page = await open(id, { forcedColors: 'active' })
    const edge = await page.locator(selector).first().evaluate((el) => {
      const style = getComputedStyle(el)
      return {
        forced: matchMedia('(forced-colors: active)').matches,
        width: parseFloat(style.borderTopWidth),
        line: style.borderTopStyle,
        colour: style.borderTopColor,
        background: style.backgroundColor,
      }
    })
    check(`${id}: forced colours are on`, edge.forced)
    check(`${id}: ${selector} has a 1px solid border`, edge.width === 1 && edge.line === 'solid', `${edge.width}px ${edge.line}`)
    check(
      `${id}: ${selector} border is visible (not transparent, not the card background)`,
      !transparent(edge.colour) && edge.colour !== edge.background,
      `${edge.colour} on ${edge.background}`,
    )
    await page.context().close()
  }
})

// Badge is non-interactive (skipped by Tab), and its 3 variants keep a 1px solid border and distinct aria-hidden icon under forced colours.
await scenario('Badge (non-interactive and forced colours)', async () => {
  const iconPaths = new Set()
  for (const id of ['components-badge--info', 'components-badge--success', 'components-badge--danger']) {
    const page = await open(id, { forcedColors: 'active', ready: '.badge' })
    const badge = await page.locator('.badge').evaluate((el) => {
      const style = getComputedStyle(el)
      const svg = el.querySelector('svg')
      const iconStyle = svg ? getComputedStyle(svg) : null
      const paths = svg ? [...svg.querySelectorAll('path')].map((p) => p.getAttribute('d')).join(' ') : ''
      return {
        forced: matchMedia('(forced-colors: active)').matches,
        width: parseFloat(style.borderTopWidth),
        line: style.borderTopStyle,
        colour: style.borderTopColor,
        background: style.backgroundColor,
        ariaHidden: svg?.getAttribute('aria-hidden'),
        stroke: iconStyle?.stroke ?? '',
        paths,
      }
    })
    check(`${id}: forced colours are on`, badge.forced)
    check(`${id}: has a 1px solid border`, badge.width === 1 && badge.line === 'solid', `${badge.width}px ${badge.line}`)
    check(
      `${id}: border is visible (not transparent, not background)`,
      !transparent(badge.colour) && badge.colour !== badge.background,
      `${badge.colour} on ${badge.background}`,
    )
    check(
      `${id}: keeps an aria-hidden SVG marker with visible stroke`,
      badge.ariaHidden === 'true' && badge.paths.length > 0 && !transparent(badge.stroke),
      `${badge.ariaHidden} stroke=${badge.stroke}`,
    )
    if (badge.paths) iconPaths.add(badge.paths)
    await page.context().close()
  }
  check('Badge variants have three distinct non-colour icon shapes', iconPaths.size === 3, `${iconPaths.size} shape(s)`)

  const tabPage = await open('components-badge--not-in-tab-order', { ready: '.badge' })
  await tabPage.getByRole('button', { name: 'Before' }).focus()
  await tabPage.keyboard.press('Tab')
  check('Badge is skipped by real Tab', (await activeText(tabPage)) === 'After', await activeText(tabPage))
  await tabPage.context().close()
})

// Puts focus just before the story, so the next real Tab reaches its first control whatever the play left focused.
const focusBeforeStory = (page) =>
  page.evaluate(() => {
    const start = document.createElement('button')
    start.textContent = 'start'
    document.body.prepend(start)
    start.focus()
  })
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

// Stage 7: Table. Real Tab, Enter and Space on the sort buttons set aria-sort and reorder the rows; a table too wide for
// 320 px scrolls inside a named, focusable box that real arrow keys scroll; a stacked table at 320 px with 200% text keeps
// every sort button on screen and the page from scrolling sideways.
await scenario('Table (real keys, scroll area, stacked at 320 px with 200% text)', async () => {
  let page = await open('components-table--default')
  const state = () =>
    page.evaluate(() => ({
      sort: [...document.querySelectorAll('th[aria-sort]')].map((th) => `${th.textContent.trim()} ${th.getAttribute('aria-sort')}`),
      first: document.querySelector('tbody th')?.textContent,
      focus: document.activeElement?.textContent?.trim(),
    }))
  // The story's play has sorted by Projects; reload the order the way a person would, from the Name button.
  await page.getByRole('button', { name: 'Name' }).focus()
  await page.keyboard.press('Enter')
  let now = await state()
  check('Table: Enter on Name sorts ascending, and only that header has aria-sort', now.sort.join() === 'Name ascending' && now.first === 'Arjun Rao', JSON.stringify(now))
  await page.keyboard.press(' ')
  now = await state()
  check('Table: Space sorts the same column descending, and focus stays on the button', now.sort.join() === 'Name descending' && now.first === 'Mei Tanaka' && now.focus === 'Name', JSON.stringify(now))
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  now = await state()
  check('Table: Projects sorts numbers as numbers (4 first)', now.sort.join() === 'Projects ascending' && now.first === 'Bayu Pratama', JSON.stringify(now))
  await page.context().close()

  page = await open('components-table--wide', { viewport: { width: 320, height: 700 }, ready: '.table[tabindex]' })
  const pageOverflow = await sideways(page)
  check('Table wide at 320 px: the page does not scroll sideways', pageOverflow <= 0, `overflow ${pageOverflow}px`)
  await focusBeforeStory(page)
  await page.keyboard.press('Tab')
  const area = await page.evaluate(() => {
    const el = document.activeElement
    return { role: el?.getAttribute('role'), name: document.getElementById(el?.getAttribute('aria-labelledby') ?? '')?.textContent, ring: getComputedStyle(el).outlineStyle, width: parseFloat(getComputedStyle(el).outlineWidth) }
  })
  check('Table wide: Tab reaches the scroll area, a region named by the caption, with a ring', area.role === 'region' && area.name === 'Releases' && area.ring === 'solid' && area.width >= 2, JSON.stringify(area))
  await page.keyboard.press('ArrowRight')
  await settle(page, () => document.activeElement.scrollLeft > 0)
  const scrolled = await page.evaluate(() => document.activeElement.scrollLeft)
  check('Table wide: a real ArrowRight scrolls the table, not the page', scrolled > 0 && (await sideways(page)) <= 0, `scrollLeft ${scrolled}`)
  await page.context().close()

  page = await open('components-table--stacked', { viewport: { width: 320, height: 700 } })
  await page.evaluate(() => (document.documentElement.style.fontSize = '32px'))
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const stacked = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    buttons: [...document.querySelectorAll('.table__sort')].map((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width > 1 }),
    display: getComputedStyle(document.querySelector('.table table')).display,
  }))
  check('Table stacked at 320 px with 200% text: rows stack, no sideways scroll', stacked.display === 'block' && stacked.overflow <= 0, JSON.stringify(stacked))
  check('Table stacked: every sort button is on screen', stacked.buttons.length === 3 && stacked.buttons.every(Boolean), JSON.stringify(stacked.buttons))
  await page.getByRole('button', { name: 'Role' }).focus()
  await page.keyboard.press('Enter')
  check('Table stacked: Enter on Role sorts by role', (await page.evaluate(() => document.querySelector('th[aria-sort]')?.textContent.trim())) === 'Role')
  await page.context().close()
})

// Stage 7: Alert. The live region is in the page, empty, before anything happens, and a real key fills that same node
// (a region added with its text is often not read). The box moves in by default and only fades with reduced motion.
// Under forced colours each variant keeps a solid border and its own icon shape.
await scenario('Alert (live region filled in place, motion, forced colours)', async () => {
  for (const [id, role, button] of [
    ['components-alert--status-live', 'status', 'Save draft'],
    ['components-alert--urgent-live', 'alert', 'Pay now'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await open(id, { reducedMotion })
      // These stories have no play, so the page is as a person meets it: nothing pressed yet.
      const before = await page.evaluate((r) => {
        const region = document.querySelector(`[role="${r}"]`)
        window.__region = region
        return { empty: region.childElementCount === 0 && region.textContent === '', height: region.getBoundingClientRect().height }
      }, role)
      if (reducedMotion === 'no-preference') check(`${id}: the ${role} region is in the page and empty before the message`, before.empty && before.height === 0, JSON.stringify(before))
      await page.getByRole('button', { name: button }).focus()
      await page.keyboard.press('Enter')
      await page.waitForSelector('.alert', { timeout: 5000 })
      const after = await page.evaluate((r) => {
        const region = document.querySelector(`[role="${r}"]`)
        const style = getComputedStyle(region.querySelector('.alert'))
        const seconds = Math.max(...style.transitionDuration.split(',').map(parseFloat))
        return { same: region === window.__region, text: region.textContent, property: style.transitionProperty, seconds, focus: document.activeElement?.textContent?.trim() }
      }, role)
      if (reducedMotion === 'no-preference') {
        check(`${id}: a real Enter fills the same region (not a new one), and focus stays on the button`, after.same && after.text.length > 0 && after.focus === button, JSON.stringify(after))
        check(`${id}: the message moves in by default`, /transform/.test(after.property) && after.seconds > 0, after.property)
      } else {
        check(`${id}: with reduced motion the message only fades`, !/transform|all/.test(after.property), after.property)
      }
      await page.context().close()
    }
  }
  const page = await open('components-alert--variants', { forcedColors: 'active', ready: '.alert' })
  const boxes = await page.evaluate(() =>
    [...document.querySelectorAll('.alert')].map((box) => {
      const style = getComputedStyle(box)
      return { forced: matchMedia('(forced-colors: active)').matches, width: parseFloat(style.borderTopWidth), line: style.borderTopStyle, colour: style.borderTopColor, background: style.backgroundColor, icon: box.querySelector('svg').innerHTML }
    }),
  )
  check('Alert variants under forced colours: forced colours are on', boxes.length === 4 && boxes.every((box) => box.forced))
  check('Alert variants keep a visible 1px solid border under forced colours', boxes.every((box) => box.width === 1 && box.line === 'solid' && !transparent(box.colour) && box.colour !== box.background), JSON.stringify(boxes.map((box) => box.colour)))
  check('Alert variants have four different icon shapes', new Set(boxes.map((box) => box.icon)).size === 4)
  await page.context().close()
})

// Stage 7: VisuallyHidden. The hidden text names the icon-only button for a real Tab, and takes up a 1px box only.
await scenario('VisuallyHidden (names a control, takes no room)', async () => {
  const page = await open('components-visuallyhidden--default')
  await focusBeforeStory(page)
  await page.keyboard.press('Tab')
  const named = await page.getByRole('button', { name: 'Delete row' }).evaluate((el) => el === document.activeElement)
  check('a real Tab reaches the icon-only button named by the hidden text', named)
  const box = await page.locator('.visually-hidden').evaluate((el) => {
    const r = el.getBoundingClientRect()
    return { w: r.width, h: r.height, clip: getComputedStyle(el).clipPath }
  })
  check('the hidden text is a 1px box clipped to nothing', box.w <= 1 && box.h <= 1 && box.clip === 'inset(50%)', JSON.stringify(box))
  await page.context().close()
})

// Stage 7: the Dashboard's project table uses Table and its status uses Alert. At 320 px with 200% text, real keys sort
// the stacked rows; a real delete fills the status region that was in the page, empty, from the start.
await scenario('Dashboard table sorts and its status is filled in place (real keys, 320 px with 200% text)', async () => {
  const page = await open('templates-dashboard--overview', { viewport: { width: 320, height: 700 } })
  await page.evaluate(() => (document.documentElement.style.fontSize = '32px'))
  const region = await page.evaluate(() => {
    const heading = [...document.querySelectorAll('h3')].find((h) => h.textContent === 'Projects')
    const status = document.getElementById(heading.getAttribute('aria-describedby'))
    window.__status = status
    return { role: status?.getAttribute('role'), empty: status?.textContent === '' }
  })
  check('the Projects status is a status region, empty at first', region.role === 'status' && region.empty, JSON.stringify(region))
  await page.getByRole('button', { name: 'Project', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  const sorted = await page.evaluate(() => ({
    sort: document.querySelector('.dash__table th[aria-sort]')?.textContent.trim() + ' ' + document.querySelector('.dash__table th[aria-sort]')?.getAttribute('aria-sort'),
    first: document.querySelector('.dash__table tbody th')?.textContent,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }))
  check('Enter twice on Project sorts the projects Z to A', sorted.sort === 'Project descending' && sorted.first === 'Delta', JSON.stringify(sorted))
  check('the sorted, stacked table does not scroll the page sideways', sorted.overflow <= 0, `overflow ${sorted.overflow}px`)
  await page.getByRole('button', { name: 'Actions for Cobalt' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('[role="menu"]', { timeout: 5000 })
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.waitForSelector('dialog[open]', { timeout: 5000 })
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await settle(page, () => window.__status.textContent.includes('deleted'), 3000)
  const after = await page.evaluate(() => {
    const heading = [...document.querySelectorAll('h3')].find((h) => h.textContent === 'Projects')
    const status = document.getElementById(heading.getAttribute('aria-describedby'))
    return { same: status === window.__status, text: status.textContent, box: !!status.querySelector('.alert--success') }
  })
  check('a real delete fills the same status region with a success message', after.same && after.text === 'Success: Cobalt deleted.' && after.box, JSON.stringify(after))
  await page.context().close()
})

// Stage 8: Select, Textarea and Switch with real keys. Select stays the browser's own (type-ahead chooses), Textarea's
// count speaks only near the limit, Switch turns with Space (not Enter) and shows its state by the knob's side and a check,
// also under forced colours. Each fits a 320 px screen with 200% text.
await scenario('Select, Textarea, Switch (real keys, forced colours, 320 px with 200% text)', async () => {
  let page = await open('components-select--with-error')
  await focusBeforeStory(page)
  await page.keyboard.press('Tab')
  const select = page.getByRole('combobox', { name: 'Region (required)' })
  check('Select: a real Tab reaches the native select', await select.evaluate((el) => el === document.activeElement && el.tagName === 'SELECT'))
  await page.keyboard.type('a')
  check('Select: typing a letter chooses the matching option (the browser\'s type-ahead)', (await select.inputValue()) === 'asia', await select.inputValue())
  const described = await select.evaluate((el) => el.getAttribute('aria-describedby').split(' ').map((id) => document.getElementById(id)?.textContent).join(' | '))
  check('Select: described by the hint, then the error', described === 'Where your data is stored. | Choose a region to continue.', described)
  await page.context().close()

  page = await open('components-textarea--with-count', { ready: 'textarea' })
  const field = page.getByRole('textbox', { name: 'Status page message' })
  await field.focus()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Delete')
  const heard = []
  await page.exposeFunction('__heard', (text) => heard.push(text))
  await page.evaluate(() => new MutationObserver(() => window.__heard(document.querySelector('[role="status"]').textContent)).observe(document.querySelector('[role="status"]'), { childList: true, characterData: true, subtree: true }))
  await page.keyboard.type('We are moving to a new data centre today')
  await settle(page, () => document.querySelector('[role="status"]').textContent === '0 characters left')
  const said = heard.filter((text, i) => text && text !== heard[i - 1])
  check('Textarea: 40 real key presses change the polite status only twice (near the limit, at it)', said.join(' / ') === '10 characters left / 0 characters left', said.join(' / '))
  await page.keyboard.type('x')
  check('Textarea: the browser stops typing at maxLength', (await field.inputValue()).length === 40)
  const resize = await field.evaluate((el) => getComputedStyle(el).resize)
  check('Textarea: resizes vertically only', resize === 'vertical', resize)
  await page.context().close()

  page = await open('components-switch--on', { reducedMotion: 'reduce' })
  await focusBeforeStory(page)
  await page.keyboard.press('Tab')
  const toggle = page.getByRole('switch', { name: 'Email me a weekly summary' })
  const knob = () => page.evaluate(() => {
    const input = document.querySelector('.switch__input')
    const k = input.nextElementSibling
    return { x: Math.round(k.getBoundingClientRect().left - input.getBoundingClientRect().left), check: getComputedStyle(k).color }
  })
  const on = await knob()
  await page.keyboard.press('Enter')
  check('Switch: Enter does not change it (a native checkbox)', await toggle.isChecked())
  await page.keyboard.press(' ')
  const off = await knob()
  check('Switch: a real Space turns it off', !(await toggle.isChecked()))
  check('Switch: off moves the knob to the start and hides the check', on.x - off.x >= 10 && transparent(off.check) && !transparent(on.check), JSON.stringify({ on, off }))
  await page.context().close()

  page = await open('components-switch--default', { forcedColors: 'active' })
  const forced = await page.evaluate(() => {
    const input = document.querySelector('.switch__input')
    const look = () => ({ track: getComputedStyle(input).backgroundColor, knob: getComputedStyle(input.nextElementSibling).backgroundColor, check: getComputedStyle(input.nextElementSibling).color, edge: getComputedStyle(input).borderTopColor })
    input.checked = false
    const offLook = look()
    input.checked = true
    const onLook = look()
    return { forced: matchMedia('(forced-colors: active)').matches, offLook, onLook }
  })
  check('Switch under forced colours: forced colours are on', forced.forced)
  check('Switch under forced colours: on and off differ in track and knob, the edge and knob are visible, and on shows its check', forced.offLook.track !== forced.onLook.track && forced.offLook.knob !== forced.offLook.track && !transparent(forced.offLook.edge) && !transparent(forced.onLook.check) && transparent(forced.offLook.check), JSON.stringify(forced))
  await page.context().close()

  for (const id of ['components-select--default', 'components-textarea--with-count', 'components-switch--long-label']) {
    page = await open(id, { viewport: { width: 320, height: 700 } })
    await page.evaluate(() => (document.documentElement.style.fontSize = '32px'))
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const overflow = await sideways(page)
    check(`${id} at 320 px with 200% text has no sideways scroll`, overflow <= 0, `overflow ${overflow}px`)
    await page.context().close()
  }
})

// Stage 8: the Dashboard's Settings tab uses Switch, Select and Textarea and keeps its "Settings saved." Alert. At 320 px
// with 200% text: no sideways scroll and no word split in the panel; a real Space turns a switch on, a real Enter on
// Save fills the Alert that was in the page, empty, from the start.
await scenario('Dashboard Settings (real keys, 320 px with 200% text)', async () => {
  const page = await open('templates-dashboard--overview', { viewport: { width: 320, height: 700 } })
  await page.evaluate(() => (document.documentElement.style.fontSize = '32px'))
  await page.getByRole('tab', { name: 'Projects' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForSelector('.switch__input', { state: 'visible', timeout: 5000 })
  const layout = await page.evaluate(() => {
    const panel = [...document.querySelectorAll('[role="tabpanel"]')].find((el) => !el.hidden)
    const words = []
    const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement
      if (!parent?.checkVisibility() || parent.closest('.visually-hidden')) continue
      for (const match of node.data.matchAll(/\S+/g)) {
        const range = document.createRange()
        range.setStart(node, match.index)
        range.setEnd(node, match.index + match[0].length)
        if (new Set([...range.getClientRects()].filter((box) => box.width > 0).map((box) => Math.round(box.top))).size > 1) words.push(match[0])
      }
    }
    const status = panel.querySelector('.alert-region')
    window.__saved = status
    return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, words, empty: status?.textContent === '' && status?.getAttribute('role') === 'status' }
  })
  check('Settings at 320 px with 200% text: no sideways scroll', layout.overflow <= 0, `overflow ${layout.overflow}px`)
  check('Settings at 320 px with 200% text: no word split across lines', layout.words.length === 0, layout.words.join(', '))
  check('Settings: the "Settings saved." status is in the page and empty before Save', layout.empty)
  const notify = page.getByRole('switch', { name: 'Notify me when a project is paused' })
  await notify.focus()
  await page.keyboard.press(' ')
  check('Settings: a real Space turns "Notify me when a project is paused" on', await notify.isChecked())
  await page.getByRole('button', { name: 'Save settings' }).focus()
  await page.keyboard.press('Enter')
  await settle(page, () => window.__saved.textContent.includes('Settings saved.'))
  const saved = await page.evaluate(() => {
    const panel = [...document.querySelectorAll('[role="tabpanel"]')].find((el) => !el.hidden)
    return { same: panel.querySelector('.alert-region') === window.__saved, text: window.__saved.textContent }
  })
  check('Settings: a real Enter on Save fills the same Alert with "Settings saved."', saved.same && saved.text === 'Success: Settings saved.', JSON.stringify(saved))
  await page.context().close()
})

// Stage 9: the Settings form template with real keys. Enter on Save with every field empty moves focus to the error
// summary (role="alert"); Tab reaches its first link and Enter moves focus into that field; a real click on another link
// does the same. Fixing each field with keys removes its error, and Enter on Save fills the polite status and leaves focus
// on Save. Reset asks first. At 320 px with 200% text the failed form neither scrolls sideways nor splits a word.
await scenario('Settings form: fail, follow the summary, fix, save (real keys and clicks)', async () => {
  const run = async (label, viewport, rootPx) => {
    const page = await open('templates-settings-form--empty', { viewport })
    await page.evaluate((px) => (document.documentElement.style.fontSize = `${px}px`), rootPx)
    const focusInfo = () =>
      page.evaluate(() => {
        const el = document.activeElement
        return { id: el?.id, cls: el?.className, text: el?.textContent?.trim().slice(0, 60), ring: getComputedStyle(el).outlineStyle }
      })
    await page.getByRole('button', { name: 'Save settings' }).focus()
    await page.keyboard.press('Enter')
    await settle(page, () => document.activeElement?.classList.contains('sf__summary'))
    let now = await focusInfo()
    check(`${label}: Enter on Save with empty fields moves focus to the error summary, with a ring`, /sf__summary/.test(now.cls) && now.text.startsWith('Error: There are 4 problems to fix') && now.ring === 'solid', JSON.stringify(now))
    const failed = await page.evaluate(() => ({
      role: document.querySelector('.sf__summary').getAttribute('role'),
      // Every live alert in the page: only the summary may speak on submit, not the field errors as well.
      alerts: [...document.querySelectorAll('[role="alert"]')].filter((el) => el.textContent.trim()).map((el) => el.className || el.tagName),
      invalid: [...document.querySelectorAll('[aria-invalid="true"]')].length,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      split: (() => {
        const words = []
        const walker = document.createTreeWalker(document.getElementById('storybook-root'), NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const parent = node.parentElement
          if (!parent?.checkVisibility() || parent.closest('.visually-hidden')) continue
          for (const match of node.data.matchAll(/\S+/g)) {
            const range = document.createRange()
            range.setStart(node, match.index)
            range.setEnd(node, match.index + match[0].length)
            if (new Set([...range.getClientRects()].filter((box) => box.width > 0).map((box) => Math.round(box.top))).size > 1) words.push(match[0])
          }
        }
        return words
      })(),
    }))
    check(`${label}: the failed form splits no word across lines`, failed.split.length === 0, failed.split.join(', '))
    check(`${label}: the summary is role="alert" and four fields are marked invalid`, failed.role === 'alert' && failed.invalid === 4, JSON.stringify(failed))
    check(`${label}: only the summary is an alert with text (the field errors are descriptions)`, failed.alerts.length === 1 && /sf__summary/.test(failed.alerts[0]), JSON.stringify(failed.alerts))
    check(`${label}: the failed form does not scroll sideways`, failed.overflow <= 0, `overflow ${failed.overflow}px`)
    await page.keyboard.press('Tab')
    now = await focusInfo()
    check(`${label}: Tab from the summary reaches its first link`, now.text === 'Enter your name.', JSON.stringify(now))
    await page.keyboard.press('Enter')
    now = await focusInfo()
    const nameId = await page.getByRole('textbox', { name: 'Name (required)' }).getAttribute('id')
    check(`${label}: Enter on the link moves focus into the Name field`, now.id === nameId, JSON.stringify(now))
    await page.keyboard.type('Mira Lestari')
    check(`${label}: typing a name removes its error`, (await page.getByRole('textbox', { name: 'Name (required)' }).getAttribute('aria-invalid')) === null)
    await page.locator('.sf__summary').getByRole('link', { name: 'Enter your email address.' }).click()
    now = await focusInfo()
    const emailId = await page.getByRole('textbox', { name: 'Email (required)' }).getAttribute('id')
    check(`${label}: a real click on a summary link moves focus into the Email field`, now.id === emailId, JSON.stringify(now))
    await page.keyboard.type('mira@example.com')
    await page.getByRole('combobox', { name: 'Time zone (required)' }).focus()
    await page.keyboard.type('j')
    await page.getByRole('checkbox', { name: 'I agree to the terms of service (required)' }).focus()
    await page.keyboard.press(' ')
    const left = await page.evaluate(() => document.querySelectorAll('[aria-invalid="true"]').length)
    check(`${label}: fixing each field with keys removes every error`, left === 0, `${left} invalid`)
    await page.getByRole('button', { name: 'Save settings' }).focus()
    await page.keyboard.press('Enter')
    await settle(page, () => document.querySelector('.sf__status')?.textContent.includes('Settings saved.'))
    const saved = await page.evaluate(() => ({
      status: document.querySelector('.sf__status').textContent,
      role: document.querySelector('.sf__status').getAttribute('role'),
      summary: document.querySelector('.sf__summary').textContent,
      focus: document.activeElement?.textContent?.trim(),
    }))
    check(`${label}: Enter on Save fills the polite status, empties the summary and leaves focus on Save`, saved.status === 'Success: Settings saved.' && saved.role === 'status' && saved.summary === '' && saved.focus === 'Save settings', JSON.stringify(saved))
    if (rootPx === 16) {
      await page.getByRole('button', { name: 'Reset all fields' }).focus()
      await page.keyboard.press('Enter')
      await page.waitForSelector('dialog[open]', { timeout: 5000 })
      check(`${label}: Enter on Reset all fields opens a confirmation with focus on Keep editing`, (await activeText(page)) === 'Keep editing', await activeText(page))
      await page.keyboard.press('Escape')
      await settle(page, () => !document.querySelector('dialog[open]'))
      check(`${label}: Escape keeps the fields and returns focus to Reset all fields`, (await activeText(page)) === 'Reset all fields' && (await page.getByRole('textbox', { name: 'Name (required)' }).inputValue()) === 'Mira Lestari', await activeText(page))
    }
    await page.context().close()
  }
  await run('1280 px', { width: 1280, height: 800 }, 16)
  await run('320 px with 200% text', { width: 320, height: 700 }, 32)
})

// :disabled maps to GrayText in forced colours and aria-disabled does not, so the empty trigger must name it, or it looks live.
await scenario('MenuButton with no items under forced colours looks disabled', async () => {
  const page = await open('components-menubutton--no-items', { forcedColors: 'active', ready: '.menu-button__trigger' })
  const look = await page.locator('.menu-button__trigger').evaluate((trigger) => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.color = 'GrayText'
    const gray = getComputedStyle(probe).color
    const style = getComputedStyle(trigger)
    return { gray, color: style.color, border: style.borderTopColor }
  })
  check('the empty trigger text is GrayText', look.color === look.gray, `${look.color} vs ${look.gray}`)
  check('the empty trigger border is GrayText', look.border === look.gray, `${look.border} vs ${look.gray}`)
  await page.context().close()
})

await scenario('MenuButton (real keys)', async () => {
  const page = await open('components-menubutton--open-light', { ready: '[role="menu"]' })
  check('the menu opens with focus on its first item', (await activeText(page)) === 'Duplicate', await activeText(page))
  await page.keyboard.press('Escape')
  await settle(page, () => !document.querySelector('[role="menu"]'))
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

// A menu stays on a 320 px screen with normal text and with 200% text (root font 32 px), from a trigger at the left
// and at the right edge. The menu picks its side when it opens, so it is reopened after the text size changes.
await scenario('MenuButton menu stays on a 320 px screen (normal and 200% text, menu open)', async () => {
  const ids = ['open-light', 'long-labels', 'width-caps-at-screen', 'at-right-edge'].map((name) => `components-menubutton--${name}`)
  for (const id of ids) {
    for (const rootPx of [16, 32]) {
      const page = await open(id, { viewport: { width: 320, height: 700 } })
      await page.evaluate((px) => (document.documentElement.style.fontSize = `${px}px`), rootPx)
      const trigger = page.locator('.menu-button__trigger')
      if (await page.$('[role="menu"]')) {
        await trigger.click()
        await settle(page, () => !document.querySelector('[role="menu"]'))
      }
      await trigger.click()
      await page.waitForSelector('[role="menu"]', { timeout: 5000 })
      const box = await page.evaluate(() => {
        const menu = document.querySelector('[role="menu"]').getBoundingClientRect()
        const width = document.documentElement.clientWidth
        return { left: Math.round(menu.left), right: Math.round(menu.right), width, overflow: document.documentElement.scrollWidth - width }
      })
      check(
        `${id} at root ${rootPx}px: the open menu is inside the screen, no sideways scroll`,
        box.left >= 0 && box.right <= box.width && box.overflow <= 0,
        JSON.stringify(box),
      )
      await page.context().close()
    }
  }
})

// Escape in a menu inside a dialog closes only the menu: the menu stops the key from reaching the dialog.
await scenario('MenuButton inside a Dialog (real keys)', async () => {
  const page = await open('components-menubutton--menu-in-dialog', { ready: 'dialog[open]' })
  await page.getByRole('button', { name: 'Actions' }).click()
  await page.waitForSelector('[role="menu"]', { timeout: 5000 })
  await page.keyboard.press('Escape')
  await settle(page, () => !document.querySelector('[role="menu"]'))
  check('Escape closes the menu', !(await page.$('[role="menu"]')))
  check('the dialog stays open', await page.evaluate(() => !!document.querySelector('dialog[open]')))
  await page.context().close()
})

// An empty MenuButton keeps its trigger in the Tab order (aria-disabled, not disabled), ignores Enter, Space, ArrowDown
// and ArrowUp, and keeps focus on the trigger. Items that come back must not reopen the menu from those keys.
await scenario('MenuButton with no items (real keys)', async () => {
  // no-items has the Next button after the trigger (emptied-keeps-focus renders its own story without it).
  const tabStop = await open('components-menubutton--no-items', { ready: '.menu-button__trigger' })
  await tabStop.getByRole('button', { name: 'Next' }).focus()
  await tabStop.keyboard.press('Shift+Tab')
  check('the empty trigger is in the Tab order', (await activeText(tabStop)) === 'Actions', await activeText(tabStop))
  await tabStop.context().close()

  // The story empties the menu on load and ends with the trigger focused.
  const page = await open('components-menubutton--emptied-keeps-focus', { ready: '.menu-button__trigger' })
  const menuOpen = () => page.evaluate(() => !!document.querySelector('[role="menu"]'))
  for (const key of ['Enter', ' ', 'ArrowDown', 'ArrowUp']) await page.keyboard.press(key)
  check(
    'Enter, Space, ArrowDown and ArrowUp do not open the empty menu',
    !(await menuOpen()) && (await page.getByRole('button', { name: 'Actions' }).getAttribute('aria-expanded')) === 'false',
  )
  check('focus stays on the trigger', (await activeText(page)) === 'Actions', await activeText(page))
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('set-items', {
        detail: [
          { id: 'duplicate', label: 'Duplicate' },
          { id: 'rename', label: 'Rename' },
          { id: 'archive', label: 'Archive' },
        ],
      }),
    ),
  )
  await settle(page, () => !document.querySelector('.menu-button__trigger[aria-disabled]'))
  check('items that come back do not reopen the menu by themselves', !(await menuOpen()))
  await page.keyboard.press('Enter')
  await page.waitForSelector('[role="menu"]', { timeout: 5000 }).catch(() => {})
  // An ArrowUp that was ignored while empty must not leave a "last item" flag: Enter opens on the first item.
  check('Enter then opens the menu on its first item', (await activeText(page)) === 'Duplicate', await activeText(page))
  await page.context().close()
})

// Reflow: at 200% and 400% zoom the page must not scroll sideways. Every component and template story is measured, 8 at a time.
// Zoom changes the CSS viewport width, so each story loads at 640 px and is then resized to 320 px: the same
// layout pass as zooming from 200% to 400%. One page per story, so each story loads once, not twice.
const overflowOf = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
async function measureReflow(id) {
  const page = await open(id, { viewport: { width: 640, height: 700 } })
  const at640 = await overflowOf(page)
  if (id.includes('dialog') || id.includes('tabs')) await shot(page, `${id}-640.png`)
  await page.setViewportSize({ width: 320, height: 700 })
  const at320 = await overflowOf(page)
  if (id.includes('dialog') || id.includes('tabs')) await shot(page, `${id}-320.png`)
  await page.context().close()
  return { 640: at640, 320: at320 }
}
await scenario('Reflow at 640px (200% zoom) and 320px (400% zoom), every component and template story', async () => {
  const ids = await reflowStories()
  for (let i = 0; i < ids.length; i += 8) {
    const batch = ids.slice(i, i + 8)
    const results = await Promise.allSettled(batch.map(measureReflow))
    results.forEach((result, j) => {
      const id = batch[j]
      if (result.status === 'rejected') return check(`${id} renders for reflow`, false, String(result.reason?.message ?? result.reason).split('\n')[0])
      for (const width of [640, 320]) check(`${id} has no horizontal scroll at ${width}px`, result.value[width] <= 0, `overflow ${result.value[width]}px`)
    })
  }
})

// The Dashboard template at 320 px with real keys: its Account menu, a row's menu and the delete dialog work from the keyboard,
// and the page never scrolls sideways. The story's play function ends with Atlas deleted, the Projects tab open and no menu open.
await scenario('Dashboard template at 320 px (real keys)', async () => {
  const page = await open('templates-dashboard--default', { viewport: { width: 320, height: 700 } })
  // Account: Enter opens its menu, Escape closes it and focus goes back to the trigger.
  await page.getByRole('button', { name: 'Account' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('[role="menu"]', { timeout: 5000 })
  const accountOverflow = await overflowOf(page)
  check('Account menu opens at 320 px without sideways scroll', accountOverflow <= 0, `overflow ${accountOverflow}px`)
  await page.keyboard.press('Escape')
  await settle(page, () => !document.querySelector('[role="menu"]'))
  check('Escape closes the Account menu and focus returns to Account', (await activeText(page)) === 'Account', await activeText(page))
  // Actions for Cobalt (Paused, so its first item is Resume): Enter opens the menu, End goes to Delete, Enter opens the dialog.
  await page.getByRole('button', { name: 'Actions for Cobalt' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('[role="menu"]', { timeout: 5000 })
  const cobaltOverflow = await overflowOf(page)
  check('the Cobalt menu opens at 320 px without sideways scroll', cobaltOverflow <= 0, `overflow ${cobaltOverflow}px`)
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.waitForSelector('dialog[open]', { timeout: 5000 })
  check('the delete dialog opens with focus on Keep project', (await activeText(page)) === 'Keep project', await activeText(page))
  // A real Escape closes the dialog and returns focus to the row's trigger.
  await page.keyboard.press('Escape')
  await settle(page, () => !document.querySelector('dialog[open]'))
  check('Escape closes the dialog', !(await page.$('dialog[open]')))
  check('focus returns to Actions for Cobalt', (await activeText(page)) === 'Actions for Cobalt', await activeText(page))
  await page.context().close()
})

// QA BUG-1: at 320 px with 200% text (root font 32 px) the Dashboard scrolled 286 px sideways and split words such as
// "Account" across lines. Each word is a Range: more than one line box means it was broken inside. Visually hidden text
// (1 px wide on purpose) is skipped. The overview and the state after the journey are both measured.
await scenario('Dashboard at 320 px with 200% text (root font 32 px): no sideways scroll, no word split', async () => {
  for (const id of ['templates-dashboard--overview', 'templates-dashboard--default']) {
    const page = await open(id, { viewport: { width: 320, height: 700 } })
    await page.evaluate(() => (document.documentElement.style.fontSize = '32px'))
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const overflow = await overflowOf(page)
    check(`${id} at root 32px has no horizontal scroll at 320px`, overflow <= 0, `overflow ${overflow}px`)
    const split = await page.evaluate(() => {
      const words = []
      const walker = document.createTreeWalker(document.getElementById('storybook-root'), NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement
        if (!parent?.checkVisibility() || parent.closest('.visually-hidden')) continue
        for (const match of node.data.matchAll(/\S+/g)) {
          const range = document.createRange()
          range.setStart(node, match.index)
          range.setEnd(node, match.index + match[0].length)
          const lines = new Set([...range.getClientRects()].filter((box) => box.width > 0).map((box) => Math.round(box.top)))
          if (lines.size > 1) words.push(match[0])
        }
      }
      return words
    })
    check(`${id} at root 32px splits no word across lines`, split.length === 0, split.join(', '))
    await page.context().close()
  }
})

// Stage 5: at 320 px with 200% text the Dashboard's Settings tab used to sit off screen inside a scrolling tab strip.
// Two tabs cannot sit side by side there, so the tabs wrap: nothing scrolls, every tab is on screen, real arrow keys
// still move between them, the sliding underline ends under the chosen tab, and forced colours keep its own underline.
await scenario('Tabs wrap at 320 px with 200% text (real keys, forced colours)', async () => {
  for (const forcedColors of ['none', 'active']) {
    const page = await open('templates-dashboard--overview', { viewport: { width: 320, height: 700 }, forcedColors })
    await page.evaluate(() => (document.documentElement.style.fontSize = '32px'))
    await page.waitForSelector('.tabs__list[data-wrap]', { timeout: 5000 }).catch(() => {})
    const layout = await page.evaluate(() => {
      const list = document.querySelector('.tabs__list')
      const width = document.documentElement.clientWidth
      return {
        wrap: list.hasAttribute('data-wrap'),
        scroll: list.scrollWidth - list.clientWidth,
        onScreen: [...list.querySelectorAll('[role="tab"]')].every((tab) => {
          const box = tab.getBoundingClientRect()
          return box.left >= 0 && box.right <= width
        }),
      }
    })
    const mode = forcedColors === 'active' ? ' (forced colours)' : ''
    check(`the tab list wraps instead of scrolling${mode}`, layout.wrap && layout.scroll <= 0, JSON.stringify(layout))
    check(`every tab is on screen${mode}`, layout.onScreen, JSON.stringify(layout))
    await page.getByRole('tab', { name: 'Projects' }).focus()
    await page.keyboard.press('ArrowRight')
    check(`ArrowRight moves to Settings${mode}`, (await activeText(page)) === 'Settings', await activeText(page))
    if (forcedColors === 'none') {
      await settle(page, () => document.querySelector('.tabs__list').getAnimations({ subtree: true }).length === 0)
      const lined = await page.evaluate(() => {
        const list = document.querySelector('.tabs__list')
        const tab = list.querySelector('[aria-selected="true"]')
        const bar = getComputedStyle(list, '::after').transform.match(/-?[\d.]+/g).map(Number)
        return { x: bar[4], y: bar[5], tabX: tab.offsetLeft, tabY: tab.offsetTop + tab.clientTop + tab.clientHeight }
      })
      check('the underline ends under Settings, on its row', Math.abs(lined.x - lined.tabX) < 1 && Math.abs(lined.y - lined.tabY) < 1, JSON.stringify(lined))
    } else {
      const underline = await page.evaluate(() => {
        const selected = getComputedStyle(document.querySelector('[role="tab"][aria-selected="true"]')).borderBottomColor
        const idle = getComputedStyle(document.querySelector('[role="tab"][aria-selected="false"]')).borderBottomColor
        return { selected, idle, bar: getComputedStyle(document.querySelector('.tabs__list'), '::after').content }
      })
      check('forced colours: Settings keeps its own underline and no bar is drawn', underline.selected !== underline.idle && underline.bar === 'none', JSON.stringify(underline))
    }
    await page.context().close()
  }
})

// Stage 6: the Dashboard's section links follow the scroll (IntersectionObserver), not only a click. Real keys move the
// page: Enter on "Review paused projects" jumps to Workspace, End goes to the bottom (Help), Home back to the top (Summary).
// Run at 1280 px, with reduced motion, and at 320 px with 200% text.
await scenario('Dashboard section links follow the scroll (real keys, reduced motion, 320 px with 200% text)', async () => {
  const runs = [
    ['1280 px', { viewport: { width: 1280, height: 800 } }, 16],
    ['reduced motion', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, 16],
    ['320 px with 200% text', { viewport: { width: 320, height: 700 } }, 32],
  ]
  for (const [label, options, rootPx] of runs) {
    const page = await open('templates-dashboard--overview', options)
    await page.evaluate((px) => (document.documentElement.style.fontSize = `${px}px`), rootPx)
    const current = () => page.evaluate(() => document.querySelector('.dash__nav [aria-current]')?.textContent ?? null)
    const waitFor = (name) => settle(page, (text) => document.querySelector('.dash__nav [aria-current]')?.textContent === text, 2000, name)
    check(`${label}: Summary is current at the top`, (await current()) === 'Summary', await current())
    await page.getByRole('link', { name: 'Review paused projects' }).focus()
    await page.keyboard.press('Enter')
    await waitFor('Workspace')
    check(`${label}: Enter on a link to Workspace makes Workspace current`, (await current()) === 'Workspace', await current())
    // Help turns current while the smooth scroll to the end is still moving, and Chrome drops a Home pressed before that
    // scroll has ended. So wait for its `scrollend` (or reduced motion's instant jump) before Home, as a person would.
    await page.evaluate(() => {
      window.__scrolled = false
      addEventListener('scrollend', () => (window.__scrolled = true), { once: true })
    })
    await page.keyboard.press('End')
    await waitFor('Help')
    check(`${label}: End (bottom of the page) makes Help current`, (await current()) === 'Help', await current())
    await settle(page, () => window.__scrolled, 3000)
    await page.keyboard.press('Home')
    await waitFor('Summary')
    check(`${label}: Home (top of the page) makes Summary current again`, (await current()) === 'Summary', await current())
    check(`${label}: exactly one link is current`, (await page.locator('.dash__nav [aria-current]').count()) === 1)
    await page.context().close()
  }
})

// Stage 6: the fonts are self-hosted (@fontsource woff2 files bundled into storybook-static), so a story makes no request
// to another origin (no font CDN), and Instrument Sans and DM Mono load from the same origin as the page.
await scenario('Fonts are self-hosted: no request leaves the Storybook origin', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()
  const requests = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goto(base + 'templates-dashboard--overview')
  await page.waitForSelector('#storybook-root *', { timeout: 20000 })
  await page.evaluate(() => document.fonts.ready)
  const foreign = requests.filter((url) => !url.startsWith(origin) && !/^(data|blob):/.test(url))
  check('no request goes to another origin', foreign.length === 0, foreign.slice(0, 3).join(', '))
  check('the fonts come as woff2 from the same origin', requests.some((url) => url.startsWith(origin) && /instrument-sans.*\.woff2$/.test(url)) && requests.some((url) => url.startsWith(origin) && /dm-mono.*\.woff2$/.test(url)))
  const loaded = await page.evaluate(() => ({ sans: document.fonts.check('16px "Instrument Sans"'), mono: document.fonts.check('16px "DM Mono"') }))
  check('Instrument Sans and DM Mono are loaded', loaded.sans && loaded.mono, JSON.stringify(loaded))
  await context.close()
})

// Disabled controls in dark: the browser's own grey reached about 3:1, and the labels looked enabled. The border (or the
// drawn box) and the label text must reach 3:1 against the page, measured from the computed colours.
await scenario('Disabled controls in dark: border and label 3:1 or more against the page', async () => {
  const cases = [
    ['components-button--disabled-dark', '.btn', '.btn'],
    ['components-textfield--disabled-dark', 'input', '.tf__label'],
    ['components-checkbox--disabled-dark', 'input[type="checkbox"]', '.checkbox'],
    ['components-checkbox--disabled-checked-dark', 'input[type="checkbox"]', '.checkbox'],
    ['components-radiogroup--disabled-dark', 'input[type="radio"]', '.radio-group__option'],
    ['components-select--disabled-dark', 'select', '.tf__label'],
    ['components-textarea--disabled-dark', 'textarea', '.tf__label'],
    ['components-switch--disabled-dark', 'input[role="switch"]', '.switch__row'],
    ['components-switch--disabled-on-dark', 'input[role="switch"]', '.switch__row'],
  ]
  for (const [id, control, label] of cases) {
    const page = await open(id, { ready: control })
    const result = await page.evaluate(
      ([controlSelector, labelSelector]) => {
        const rgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map(Number)
        const lum = ([r, g, b]) =>
          [r, g, b].map((c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0)
        const ratio = (a, b) => {
          const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((m, n) => n - m)
          return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100
        }
        const page = getComputedStyle(document.body).backgroundColor
        const box = document.querySelector(controlSelector)
        return {
          border: ratio(getComputedStyle(box).borderTopColor, page),
          label: ratio(getComputedStyle(document.querySelector(labelSelector)).color, page),
          drawn: getComputedStyle(box).appearance === 'none' || box.tagName !== 'INPUT' || box.type === 'text' || box.type === 'email',
        }
      },
      [control, label],
    )
    check(`${id}: border ${result.border}:1 and label ${result.label}:1 reach 3:1`, result.border >= 3 && result.label >= 3, JSON.stringify(result))
    check(`${id}: the control is drawn by the library, not the browser's grey`, result.drawn)
    await page.context().close()
  }
})

// The built Storybook minifies tokens.css (#FFFFFF becomes #fff) and the Colors page reads the computed values, so a
// contrast function that read only #RRGGBB showed "NaN:1" and a fail badge here while the dev-server story tests passed.
await scenario('Colors page in the built Storybook shows real contrast ratios', async () => {
  for (const id of ['foundations-tokens--colors', 'foundations-tokens--colors-dark', 'foundations-tokens--colors-brick']) {
    const page = await open(id, { ready: '.tokdoc__matrix [data-pair]' })
    const text = await page.evaluate(() => document.querySelector('#storybook-root').innerText)
    const cells = await page.$$eval('.tokdoc__matrix [data-pair]', (tds) => tds.map((td) => td.textContent))
    check(`${id} has no NaN`, !text.includes('NaN'), (text.match(/.{0,20}NaN.{0,20}/) ?? [''])[0])
    check(`${id} shows a ratio and Pass in every cell of the contrast matrix`, cells.length > 0 && cells.every((cell) => /^\d+\.\d\d:1Pass$/.test(cell)), cells.find((cell) => !/^\d+\.\d\d:1Pass$/.test(cell)) ?? `${cells.length} cells`)
    // The value under each swatch, as the sources write it (normalizeHex), not the minified text.
    const values = await page.$$eval('.tokdoc__card:has(.tokdoc__swatch) p:nth-of-type(2) code', (codes) => codes.map((c) => c.textContent))
    check(`${id} shows each colour as #RRGGBB`, values.length > 0 && values.every((v) => /^#[0-9A-F]{6}$/.test(v)), values.find((v) => !/^#[0-9A-F]{6}$/.test(v)) ?? '')
    await page.context().close()
  }
  // The matrix is wider than a phone: it scrolls in its own focusable box at 320 px with 200% text, the page does not.
  const page = await open('foundations-tokens--colors', { viewport: { width: 320, height: 700 }, ready: '.tokdoc__matrix' })
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' })
  const narrow = await page.evaluate(() => {
    const box = document.querySelector('.tokdoc__matrix-scroll')
    return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, scrolls: box.scrollWidth > box.clientWidth, focusable: box.tabIndex === 0, named: !!box.getAttribute('aria-labelledby') }
  })
  check('Colors at 320 px with 200% text: no sideways page scroll; the matrix scrolls in a focusable, named box', narrow.overflow <= 0 && narrow.scrolls && narrow.focusable && narrow.named, JSON.stringify(narrow))
  await page.context().close()
  // At 1280 px the whole matrix fits: no scrolling inside its box either (stage 13: compact cells, headers that break at
  // hyphens, the result as an icon with a hidden Pass or Fail).
  for (const id of ['foundations-tokens--colors', 'foundations-tokens--colors-dark']) {
    const wide = await open(id, { ready: '.tokdoc__matrix [data-pair]' })
    await wide.evaluate(() => document.fonts.ready)
    const fit = await wide.evaluate(() => {
      const box = document.querySelector('.tokdoc__matrix-scroll')
      return { scrollWidth: box.scrollWidth, clientWidth: box.clientWidth }
    })
    check(`${id} at 1280 px: the contrast matrix fits its box, no scrolling inside it`, fit.scrollWidth <= fit.clientWidth, JSON.stringify(fit))
    await wide.context().close()
  }
  const links = await open('foundations-tokens--colors', { viewport: { width: 320, height: 700 }, ready: '.tokdoc__matrix' })
  await links.addStyleTag({ content: 'html { font-size: 200% !important }' })

  await links.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Contrast of every checked pair' }).click()
  const top = await links.evaluate(() => Math.round(document.getElementById('tok-contrast-of-every-checked-pair').getBoundingClientRect().top))
  check('"On this page" link scrolls its section to the top', top >= 0 && top < 100, `section top ${top}px`)
  await links.context().close()
})

// Docs pages (stage 12): the component docs template, in the library's type and in the toolbar's theme, and readable
// at 320 px with 200% text. Docs pages are not stories, so the story tests cannot reach them.
const openDocs = async (id, { theme, viewport = { width: 1280, height: 800 } } = {}) => {
  const context = await browser.newContext({ viewport })
  const page = await context.newPage()
  await page.goto(`${base.replace('viewMode=story', 'viewMode=docs')}${id}${theme ? `&globals=theme:${theme}` : ''}`)
  await page.waitForSelector('.sbdocs-content h1', { timeout: 20000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
  return page
}
await scenario('Docs pages: font, theme and the component template', async () => {
  for (const theme of ['light', 'dark']) {
    const page = await openDocs('components-button--docs', { theme })
    const seen = await page.evaluate((theme) => {
      // The tokens of the theme, read from tokens.css itself, so it stays the only source of colour.
      const token = (name) => {
        const wrapper = document.createElement('div')
        wrapper.dataset.theme = theme
        const swatch = document.createElement('span')
        swatch.style.color = `var(${name})`
        wrapper.append(swatch)
        document.body.append(wrapper)
        const value = getComputedStyle(swatch).color
        wrapper.remove()
        return value
      }
      const style = (selector) => getComputedStyle(document.querySelector(selector))
      return {
        h1Font: style('.sbdocs-content h1').fontFamily,
        cellFont: style('.docblock-argstable td').fontFamily,
        pageBg: style('.sbdocs-wrapper').backgroundColor,
        bg: token('--cl-color-bg'),
        h1Colour: style('.sbdocs-content h1').color,
        text: token('--cl-color-text'),
        button: style('.docs-story .btn').backgroundColor,
        accent: token('--cl-color-accent'),
        headings: [...document.querySelectorAll('.cdocs h2')].map((h) => h.textContent),
      }
    }, theme)
    check(`Button docs (${theme}): headings and props table are Instrument Sans`, /^"?Instrument Sans/.test(seen.h1Font) && /^"?Instrument Sans/.test(seen.cellFont), `${seen.h1Font} / ${seen.cellFont}`)
    check(`Button docs (${theme}): page background and heading are the ${theme} tokens`, seen.pageBg === seen.bg && seen.h1Colour === seen.text, `bg ${seen.pageBg} vs ${seen.bg}, h1 ${seen.h1Colour} vs ${seen.text}`)
    check(`Button docs (${theme}): the stories follow the toolbar theme`, seen.button === seen.accent, `${seen.button} vs ${seen.accent}`)
    check(`Button docs (${theme}): sections in the template's order`, seen.headings.join(' > ') === 'Variants > When to use it > Keyboard > ARIA > Props', seen.headings.join(' > '))
    await page.context().close()
  }
  // Every component docs page at 320 px with 200% text: wide stories and the props table scroll in their own box.
  const { entries } = await (await fetch(`${origin}/index.json`)).json()
  for (const entry of Object.values(entries).filter((item) => item.type === 'docs' && item.title.startsWith('Components/'))) {
    const page = await openDocs(entry.id, { viewport: { width: 320, height: 700 } })
    await page.addStyleTag({ content: 'html { font-size: 200% !important }' })
    await page.waitForTimeout(200)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    const template = await page.$('.cdocs')
    check(`${entry.id} uses the template and has no sideways scroll at 320 px with 200% text`, !!template && overflow <= 0, `overflow ${overflow}px`)
    await page.context().close()
  }
})

// The manager at 390 px (a phone): the Palette toolbar shows a short name, and the full name is in the menu.
await scenario('Palette toolbar at 390 px', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 } })
  const page = await context.newPage()
  await page.goto(`${origin}/?path=/story/components-button--primary`)
  const palette = page.getByRole('button', { name: /palette/i }).first()
  await palette.waitFor({ timeout: 20000 })
  const label = (await palette.innerText()).trim()
  check('the Palette button shows a short name', label === '' || label.length <= 12, JSON.stringify(label))
  await context.close()
})

// Tabs at 390 px: the list is wider than the screen, so a chevron shows at the edge with more tabs.
await scenario('Tabs overflow hint at 390 px', async () => {
  const page = await open('components-tabs--default', { viewport: { width: 390, height: 700 } })
  const hint = await page.evaluate(() => {
    const list = document.querySelector('[role="tablist"]')
    const tabs = list.parentElement
    const narrow = list.scrollWidth > list.clientWidth
    return { narrow, end: getComputedStyle(tabs, '::after').content, start: getComputedStyle(tabs, '::before').content }
  })
  check('at 390 px a clipped tab list shows the end chevron and no start chevron', !hint.narrow || (hint.end !== 'none' && hint.start === 'none'), JSON.stringify(hint))
  await page.context().close()
})

// Combobox (stage 13): the keys pressed by a real browser, the polite count after a pause, right to left, and the open
// list on a 320 px screen with 200% text. The Default story's play leaves the list open on its first option.
const comboboxState = (page) =>
  page.evaluate(() => {
    const input = document.querySelector('[role="combobox"]')
    const id = input.getAttribute('aria-activedescendant')
    return {
      focus: document.activeElement === input,
      expanded: input.getAttribute('aria-expanded'),
      active: id ? document.getElementById(id)?.textContent : null,
      value: input.value,
      cursor: input.selectionStart,
      status: document.querySelector('.combobox [role="status"]').textContent,
    }
  })
await scenario('Combobox (real keys)', async () => {
  const page = await open('components-combobox--default', { ready: '[role="combobox"]' })
  let seen = await comboboxState(page)
  check('the list is open on its first option and DOM focus is in the field', seen.expanded === 'true' && seen.active === 'Amsterdam' && seen.focus, JSON.stringify(seen))
  await page.keyboard.press('Escape')
  seen = await comboboxState(page)
  check('Escape closes the list; focus stays in the field', seen.expanded === 'false' && seen.active === null && seen.focus, JSON.stringify(seen))
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  seen = await comboboxState(page)
  check('ArrowDown opens on the first option, ArrowDown again moves to the next', seen.expanded === 'true' && seen.active === 'Auckland' && seen.focus, JSON.stringify(seen))
  await page.keyboard.press('Enter')
  seen = await comboboxState(page)
  check('Enter chooses the option and closes the list', seen.value === 'Auckland' && seen.expanded === 'false', JSON.stringify(seen))
  await page.keyboard.press('Home')
  const home = (await comboboxState(page)).cursor
  await page.keyboard.press('End')
  const end = (await comboboxState(page)).cursor
  check('Home and End move the text cursor', home === 0 && end === 'Auckland'.length, `home ${home}, end ${end}`)
  await page.keyboard.press('Escape')
  seen = await comboboxState(page)
  check('Escape on a closed list clears the field', seen.value === '' && seen.focus, JSON.stringify(seen))
  await page.keyboard.type('lo')
  seen = await comboboxState(page)
  const quiet = seen.status
  await settle(page, () => document.querySelector('.combobox [role="status"]').textContent !== '', 2000)
  seen = await comboboxState(page)
  check('typing filters; the count is said once typing pauses, not at each key', quiet === '' && seen.status === '3 results' && seen.active === null, `at once "${quiet}", later "${seen.status}"`)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Tab')
  seen = await comboboxState(page)
  check('Tab leaves and closes the list without choosing', !seen.focus && seen.expanded === 'false' && seen.value === 'lo', JSON.stringify(seen))
  await page.context().close()
})

await scenario('Combobox right to left, forced colours, and on a 320 px screen with 200% text', async () => {
  const toRtl = () => document.addEventListener('readystatechange', () => document.documentElement.setAttribute('dir', 'rtl'), { once: true })
  const rtl = await open('components-combobox--default', { init: toRtl, ready: '[role="listbox"]:not([hidden])' })
  const edges = await rtl.evaluate(() => {
    const field = document.querySelector('[role="combobox"]').getBoundingClientRect()
    const list = document.querySelector('[role="listbox"]').getBoundingClientRect()
    const arrow = document.querySelector('.combobox__toggle').getBoundingClientRect()
    return { fieldRight: Math.round(field.right), listRight: Math.round(list.right), arrowNearLeft: arrow.left - field.left < field.right - arrow.right }
  })
  check('<html dir="rtl">: the list lines up with the right edge, the arrow sits on the left', Math.abs(edges.fieldRight - edges.listRight) <= 1 && edges.arrowNearLeft, JSON.stringify(edges))
  await rtl.keyboard.press('ArrowDown')
  const rtlActive = await rtl.evaluate(() => document.getElementById(document.querySelector('[role="combobox"]').getAttribute('aria-activedescendant'))?.textContent)
  check('<html dir="rtl">: ArrowDown still moves down the list', rtlActive === 'Auckland', String(rtlActive))
  await rtl.context().close()

  const forced = await open('components-combobox--default', { forcedColors: 'active', ready: '[role="listbox"]:not([hidden])' })
  const marked = await forced.evaluate(() => {
    const active = document.querySelector('.combobox__option[data-active]')
    const list = getComputedStyle(document.querySelector('.combobox__list'))
    return { outline: getComputedStyle(active).outlineStyle, listBorder: list.borderTopStyle + ' ' + list.borderTopWidth }
  })
  check('forced colours: the highlighted option has an outline and the list a visible edge', marked.outline === 'solid' && marked.listBorder === 'solid 1px', JSON.stringify(marked))
  await forced.context().close()

  for (const rootPx of [16, 32]) {
    const page = await open('components-combobox--default', { viewport: { width: 320, height: 700 }, ready: '[role="combobox"]' })
    await page.evaluate((px) => (document.documentElement.style.fontSize = `${px}px`), rootPx)
    await page.keyboard.press('Escape')
    await page.keyboard.press('ArrowDown')
    await page.waitForSelector('[role="listbox"]:not([hidden])')
    const box = await page.evaluate(() => {
      const list = document.querySelector('[role="listbox"]')
      list.scrollIntoView({ block: 'nearest' })
      const rect = list.getBoundingClientRect()
      return {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        top: Math.round(rect.top),
        bottom: Math.round(rect.bottom),
        width: document.documentElement.clientWidth,
        height: window.innerHeight,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        scrolls: list.scrollHeight > list.clientHeight,
      }
    })
    check(
      `Combobox at 320 px, root ${rootPx}px: the open list fits on the screen (it scrolls inside), no sideways scroll`,
      box.left >= 0 && box.right <= box.width && box.bottom - box.top <= box.height && box.overflow <= 0,
      JSON.stringify(box),
    )
    await page.context().close()
  }
})

// The favicons (stage 13): each <link rel="icon"> of the Storybook window points at a file that is there and is served
// with the type its link says, and the file really is that type.
await scenario('Favicons in the built Storybook', async () => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${origin}/`)
  const icons = await page.$$eval('link[rel="icon"]', (links) => links.map((link) => ({ href: link.href, type: link.type, sizes: link.getAttribute('sizes') })))
  check('the Storybook window links an SVG, a 16 px PNG and a 32 px PNG icon', icons.some((icon) => icon.type === 'image/svg+xml') && icons.some((icon) => icon.sizes === '16x16') && icons.some((icon) => icon.sizes === '32x32'), JSON.stringify(icons.map((icon) => icon.sizes ?? icon.type)))
  for (const icon of icons) {
    const response = await fetch(icon.href)
    const body = Buffer.from(await response.arrayBuffer())
    const really = body.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'image/png' : /^\s*<svg[\s>]/.test(body.toString('utf8', 0, 200)) ? 'image/svg+xml' : 'unknown'
    const size = really === 'image/png' ? `${body.readUInt32BE(16)}x${body.readUInt32BE(20)}` : null
    check(
      `${icon.href.replace(origin, '')}: 200, served and stored as ${icon.type}${icon.sizes ? `, ${icon.sizes}` : ''}`,
      response.status === 200 && response.headers.get('content-type') === icon.type && really === icon.type && (!icon.sizes || icon.sizes === size),
      `${response.status} ${response.headers.get('content-type')} ${really} ${size ?? ''}`,
    )
  }
  await context.close()
})

await browser.close()
served?.server.close()
// The count for check-intro.mjs, which compares it with the number on the Introduction page. Only a full run against the
// built Storybook writes it: a run against --url may be another build.
if (!external) {
  mkdirSync('.verify', { recursive: true })
  writeFileSync('.verify/check-browser.json', `${JSON.stringify({ checks: passed + failed, failed })}\n`)
}
console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)
