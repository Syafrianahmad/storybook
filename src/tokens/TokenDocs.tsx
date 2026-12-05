import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '../components/Button/Button'
import { VisuallyHidden } from '../components/VisuallyHidden/VisuallyHidden'
import usage from './token-usage.json'
import './TokenDocs.css'
import './TokenNav.css'

// Shared frame for the Foundations pages. Docs only: Storybook imports it, src/index.ts never does.

// The page's one polite status region: in the page, empty, from the start, so a screen reader reads what is put in it.
// Each message is a new node (its own key), so copying the same token twice is read twice.
type Announce = (message: string) => void
const AnnounceContext = createContext<Announce>(() => {})

type TokenPageProps = {
  title: string
  intro: ReactNode
  /** Section titles for an "On this page" list of links under the intro, for a long page. Each must be a TokenSection's title. */
  toc?: string[]
  /** Shown before the title, such as the brand mark on the Introduction. Decorative: the title names the page. */
  logo?: ReactNode
  children: ReactNode
}

// A section's id from its title: "Surface & text" is #tok-surface-text. Stable, so a link to a section can be shared.
const sectionId = (title: string) => `tok-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

export function TokenPage({ title, intro, toc, logo, children }: TokenPageProps) {
  const [message, setMessage] = useState({ text: '', count: 0 })
  const announce = useCallback<Announce>((text) => setMessage((current) => ({ text, count: current.count + 1 })), [])
  return (
    <AnnounceContext.Provider value={announce}>
      <main className="tokdoc">
        <header className="tokdoc__intro">
          {logo}
          <h1>{title}</h1>
          <p>{intro}</p>
        </header>
        {toc && (
          <nav className="tokdoc__toc" aria-label="On this page">
            <ul>
              {toc.map((section) => (
                <li key={section}>
                  <a href={`#${sectionId(section)}`}>{section}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {children}
        <p role="status" className="visually-hidden">
          {message.text && <span key={message.count}>{message.text}</span>}
        </p>
      </main>
    </AnnounceContext.Provider>
  )
}

type TokenSectionProps = { title: string; children: ReactNode }

export function TokenSection({ title, children }: TokenSectionProps) {
  const id = sectionId(title)
  return (
    <section className="tokdoc__section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  )
}

// The Clipboard API first. Without it (an http page, an old browser, a denied permission) the older copy command on a
// hidden text box, and focus goes back to the button. Resolves false when neither copied.
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Denied or not allowed here: try the older way below.
  }
  const back = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const box = document.createElement('textarea')
  box.value = text
  box.setAttribute('readonly', '')
  box.className = 'visually-hidden'
  document.body.append(box)
  box.select()
  let copied: boolean
  try {
    copied = document.execCommand('copy')
  } catch {
    copied = false
  }
  box.remove()
  back?.focus()
  return copied
}

type CopyState = 'idle' | 'copied' | 'failed'
const COPY_WORDS: Record<CopyState, string> = { idle: 'Copy', copied: 'Copied', failed: 'Not copied' }

/** The text to paste, and a real button that copies it. The button's name is "Copy var(--name)"; the result shows as a word and is read out. */
export function CopyToken({ name }: { name: string }) {
  const value = `var(--${name})`
  const announce = useContext(AnnounceContext)
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<number | undefined>(undefined)
  const code = useRef<HTMLElement>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = async () => {
    const copied = await copyText(value)
    setState(copied ? 'copied' : 'failed')
    if (copied) announce(`Copied ${value}`)
    else {
      // Nothing could copy: select the text, so Ctrl+C (Cmd+C) copies it.
      const selection = window.getSelection()
      if (code.current && selection) {
        const range = document.createRange()
        range.selectNodeContents(code.current)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      announce(`Could not copy. ${value} is selected: press Control+C or Command+C to copy it.`)
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2000)
  }
  return (
    <span className="tokdoc__copy">
      <code ref={code} className="tokdoc__var">
        {value}
      </code>
      <Button variant="secondary" className="tokdoc__copy-button" data-state={state} onClick={copy}>
        {COPY_WORDS[state]}
        <VisuallyHidden> {value}</VisuallyHidden>
      </Button>
    </span>
  )
}

type Users = { components: string[]; templates: string[] }
const users: Record<string, Users> = usage.users
const kept: Record<string, string> = usage.kept

/** Which components and templates use the token, from src/tokens/token-usage.json (scripts/token-usage.mjs). */
export function UsedBy({ name }: { name: string }) {
  const use = users[`--${name}`] ?? { components: [], templates: [] }
  if (use.components.length === 0 && use.templates.length === 0) {
    return <p className="tokdoc__used">Not used yet. {kept[`--${name}`] ?? ''}</p>
  }
  // Folded: the list can be a dozen names per token, and a page has dozens of tokens. The summary says how many.
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  const summary = [use.components.length > 0 && count(use.components.length, 'component'), use.templates.length > 0 && count(use.templates.length, 'template')]
    .filter(Boolean)
    .join(', ')
  return (
    <details className="tokdoc__used">
      <summary>Used by {summary}</summary>
      <p>
        {use.components.length > 0 && `${use.components.join(', ')}.`}
        {use.components.length > 0 && use.templates.length > 0 && ' '}
        {use.templates.length > 0 && `Templates: ${use.templates.join(', ')}.`}
      </p>
    </details>
  )
}

/** The copy button and the "Used by" line, under a token. */
export function TokenTools({ name }: { name: string }) {
  return (
    <div className="tokdoc__tools">
      <CopyToken name={name} />
      <UsedBy name={name} />
    </div>
  )
}

type Example = { title: string; example: ReactNode; why: ReactNode }

// A right and a wrong use side by side. The words Do and Don't, a tick or a cross, and a solid or dashed edge tell
// them apart, so none of it rests on colour.
export function DoDont({ rule, good, bad }: { rule: ReactNode; good: Example; bad: Example }) {
  const examples: [kind: 'do' | 'dont', word: string, item: Example][] = [
    ['do', 'Do', good],
    ['dont', "Don't", bad],
  ]
  return (
    <div className="tokdoc__rule">
      <p className="tokdoc__rule-text">{rule}</p>
      <div className="tokdoc__dodont">
        {examples.map(([kind, word, { title, example, why }]) => (
          <figure key={kind} className={`tokdoc__example tokdoc__example--${kind}`}>
            <figcaption>
              <span className="tokdoc__verdict">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                  {kind === 'do' ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : <path d="M6 6l12 12M18 6 6 18" />}
                </svg>
                {word}:
              </span>{' '}
              {title}
            </figcaption>
            <div className="tokdoc__example-stage">{example}</div>
            <p className="tokdoc__why">{why}</p>
          </figure>
        ))}
      </div>
    </div>
  )
}
