import { Badge } from '../components/Badge/Badge'
import { Button } from '../components/Button/Button'
import { Checkbox } from '../components/Checkbox/Checkbox'
import { Switch } from '../components/Switch/Switch'
import { TextField } from '../components/TextField/TextField'
import { pairs } from '../tokens/pairs'
import { PALETTES } from '../tokens/palettes'
import { TokenPage, TokenSection } from '../tokens/TokenDocs'
import dashboardDark from './dashboard-dark.jpg'
import dashboardLight from './dashboard-light.jpg'
// What the screenshots show, recorded by `npm run shots:intro`; check:intro fails when the built Dashboard differs.
import shots from './dashboard-shots.json'
// Written by `npm run check:intro -- --write`; `npm run verify` fails when they differ from the real run.
import verifyCounts from './verify-counts.json'
import './Introduction.css'

// The Introduction page (src/docs/Introduction.mdx embeds it). Docs only: src/index.ts never imports it.
// Contrast checks are counted from pairs.ts and palettes.ts, so they follow the code. The test counts and the screenshots
// are checked by `npm run check:intro` (part of `npm run verify`), so the page cannot state stale numbers.
const CONTRAST_CHECKS = pairs.length * Object.keys(PALETTES).length * 2

// One folder per component, each with its stories: counted from the files, so a new component changes the number.
const COMPONENTS = Object.keys(import.meta.glob('../components/*/*.stories.tsx')).length
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty']

const GITHUB = 'https://github.com/Syafrianahmad/storybook'

// Links open in the Storybook window, not inside the preview frame.
const link = (path: string) => `./?path=${path}`

// "2026-12-04" as "4 December 2026", in UTC so the day does not shift with the reader's time zone.
const countsDate = new Date(`${verifyCounts.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const INSTALL = `# Not on npm: build the package from source and install the tarball
git clone ${GITHUB}.git
cd storybook
npm ci
npm run build
npm pack            # writes storybookui-0.0.0.tgz

# In your app (React 19)
npm install ../storybook/storybookui-0.0.0.tgz`

const USAGE = `import 'storybookui/tokens.css'
import 'storybookui/index.css'
import { Button, TextField } from 'storybookui'

export function Signup() {
  return (
    <form>
      <TextField label="Email" type="email" hint="We send the receipt here." />
      <Button type="submit">Create account</Button>
    </form>
  )
}`

// The brand mark (.storybook/brand/storybookui-mark-*.svg), same shapes, drawn in the accent token so it follows the
// theme and the palette. Decorative: the h1 next to it says the name.
const MARK = (
  <svg className="intro__mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <rect x="4" y="4" width="56" height="56" rx="17" fill="none" stroke="currentColor" strokeWidth="4" />
    <rect x="13" y="13" width="38" height="38" rx="9" fill="currentColor" />
  </svg>
)

const alt = (theme: 'light' | 'dark') => {
  const shown = shots.shown[theme]
  return `The Dashboard template in the ${theme} theme: summary cards (${shown.activeProjects}), a bar chart of issues, a line chart of response times and the project status donut (${shown.donut.replace(/^Donut chart\. /, '')}).`
}

export function Introduction() {
  return (
    <TokenPage
      title="StorybookUI"
      logo={MARK}
      intro={`${WORDS[COMPONENTS] ?? COMPONENTS} accessible React components. Every key and every ARIA state on the docs pages is proved by a test, in light and dark, and axe checks every story.`}
    >
      <div className="intro__actions">
        <a className="intro__cta intro__cta--primary" href={link('/docs/components-button--docs')} target="_top">
          View components
        </a>
        <a className="intro__cta" href={GITHUB}>
          Source on GitHub
        </a>
      </div>

      {/* Real components, not pictures: Tab goes through them. */}
      <section className="intro__strip" aria-labelledby="intro-strip">
        <h2 id="intro-strip" className="intro__strip-title">
          Live components: press Tab to try them
        </h2>
        <div className="intro__strip-row">
          <Button>Save changes</Button>
          <Button variant="secondary">Cancel</Button>
          <Switch label="Email me a weekly summary" />
          <Checkbox label="Remember this device" />
          <Badge variant="success">Published</Badge>
          <TextField label="Project name" defaultValue="Atlas" />
        </div>
      </section>

      <section aria-labelledby="intro-numbers">
        <h2 id="intro-numbers" className="visually-hidden">
          In numbers
        </h2>
        <dl className="intro__stats">
          <div>
            <dt>Components</dt>
            <dd>{COMPONENTS}</dd>
          </div>
          <div>
            <dt>Contrast checks</dt>
            <dd>{CONTRAST_CHECKS}</dd>
          </div>
          <div>
            <dt>Smallest control</dt>
            <dd>44 px</dd>
          </div>
          <div>
            <dt>Tests</dt>
            <dd>{verifyCounts.tests}</dd>
          </div>
          <div>
            <dt>Browser checks</dt>
            <dd>{verifyCounts.browserChecks}</dd>
          </div>
        </dl>
        <p className="intro__note">
          {pairs.length} colour pairs in {Object.keys(PALETTES).length} palettes and 2 themes. Test counts from <code>npm run verify</code>, {countsDate}. No
          runtime dependencies: React 19 is the only peer dependency.
        </p>
      </section>

      <TokenSection title="Install">
        <p className="intro__note">
          <strong>Not published.</strong> The package is private and source only: it is not on npm, so <code>npm install storybookui</code> does not
          work. Build it and install the tarball, as <code>npm run check:package</code> does in an empty project.
        </p>
        <pre className="intro__code" tabIndex={0} role="region" aria-label="Install from source">
          <code>{INSTALL}</code>
        </pre>
        <pre className="intro__code" tabIndex={0} role="region" aria-label="Usage">
          <code>{USAGE}</code>
        </pre>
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
          <img src={dashboardLight} alt={alt('light')} width={1280} height={shots.shown.light.height} />
          <img src={dashboardDark} alt={alt('dark')} width={1280} height={shots.shown.dark.height} />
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
            : one docs page per component: examples, when to use it, keys, ARIA and props.
          </li>
        </ul>
      </TokenSection>
    </TokenPage>
  )
}
