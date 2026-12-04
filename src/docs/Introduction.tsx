import { pairs } from '../tokens/pairs'
import { PALETTES } from '../tokens/palettes'
import { TokenPage, TokenSection } from '../tokens/TokenDocs'
import dashboardDark from './dashboard-dark.jpg'
import dashboardLight from './dashboard-light.jpg'
// Written by `npm run check:intro -- --write`; `npm run verify` fails when they differ from the real run.
import verifyCounts from './verify-counts.json'
import './Introduction.css'

// The Introduction page (src/docs/Introduction.mdx embeds it). Docs only: src/index.ts never imports it.
// Contrast checks are counted from pairs.ts and palettes.ts, so they follow the code. The test counts come from the last
// `npm run verify` and the screenshots from Templates/Dashboard: update both by hand when they change.
const CONTRAST_CHECKS = pairs.length * Object.keys(PALETTES).length * 2

// Links open in the Storybook window, not inside the preview frame.
const link = (path: string) => `./?path=${path}`

// "2026-12-04" as "4 December 2026", in UTC so the day does not shift with the reader's time zone.
const countsDate = new Date(`${verifyCounts.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function Introduction() {
  return (
    <TokenPage title="StorybookUI" intro="Accessible React components, tested for keyboard use and ARIA.">
      <TokenSection title="In numbers">
        <dl className="intro__facts">
          <div>
            <dt>15 components</dt>
            <dd>Button, TextField, Tabs, Dialog, Checkbox, RadioGroup, Accordion, MenuButton, Badge, Table, Alert, VisuallyHidden, Select, Textarea and Switch, on native elements where one exists.</dd>
          </div>
          <div>
            <dt>{CONTRAST_CHECKS} contrast checks</dt>
            <dd>
              {pairs.length} colour pairs in {Object.keys(PALETTES).length} palettes and 2 themes: 4.5:1 for text, 3:1 for borders, the focus ring and chart
              series.
            </dd>
          </div>
          <div>
            <dt>44 px targets</dt>
            <dd>Every interactive control is at least 2.75rem (44 px) tall.</dd>
          </div>
          <div>
            <dt>
              {verifyCounts.tests} tests, {verifyCounts.browserChecks} browser checks
            </dt>
            <dd>
              Every story renders in Chromium with axe, and an axe violation fails the run. Real key presses, reflow at 320 px and forced colours are checked
              against the built Storybook. Counts from <code>npm run verify</code>, {countsDate}.
            </dd>
          </div>
        </dl>
        <p className="intro__note">No runtime dependencies: React 19 is the only peer dependency.</p>
      </TokenSection>

      <TokenSection title="Dashboard template">
        <p className="intro__note">
          A page built only from these components and tokens, in light and dark. It lives in Storybook, not in the package.{' '}
          <a href={link('/story/templates-dashboard--overview')} target="_top">
            Open the Dashboard
          </a>
          .
        </p>
        <div className="intro__shots">
          <img src={dashboardLight} alt="Dashboard in the light theme: summary cards, a bar chart of issues and a donut of project status." width={1280} height={860} />
          <img src={dashboardDark} alt="The same Dashboard in the dark theme." width={1280} height={860} />
        </div>
      </TokenSection>

      <TokenSection title="Start here">
        <ul className="intro__links">
          <li>
            <a href={link('/story/foundations-tokens--colors')} target="_top">
              Foundations
            </a>
            : colours with their contrast results, type, spacing, shape and motion.
          </li>
          <li>
            <a href={link('/docs/components-button--docs')} target="_top">
              Components
            </a>
            : one docs page per component, with its states in light and dark.
          </li>
          <li>
            <a href="https://github.com/Syafrianahmad/storybook">Source on GitHub</a>.
          </li>
        </ul>
      </TokenSection>
    </TokenPage>
  )
}
