// Reads the pending changesets (.changeset/*.md) for the Changelog docs page. Docs only: src/index.ts never imports it.
// A changeset is a front matter line (`'storybookui': minor`) and a Markdown body; the body's first paragraph is the entry.

export type Bump = 'major' | 'minor' | 'patch'

export type Entry = {
  /** The changeset's file name without .md. */
  id: string
  bump: Bump
  /** The first paragraph, as plain text: Markdown code ticks and emphasis are removed. */
  summary: string
}

const BUMPS: readonly Bump[] = ['major', 'minor', 'patch']

const plain = (markdown: string) => markdown.replace(/`([^`]*)`/g, '$1').replace(/\*\*([^*]*)\*\*/g, '$1').replace(/\s+/g, ' ').trim()

/** One changeset file, or null when it is not one (no front matter bump, or an empty body). */
export function parseChangeset(id: string, raw: string): Entry | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw.trim())
  if (!match) return null
  const bump = BUMPS.find((name) => new RegExp(`:\\s*${name}\\s*$`, 'm').test(match[1]))
  const summary = plain(match[2].trim().split(/\r?\n\s*\r?\n/)[0] ?? '')
  return bump && summary ? { id, bump, summary } : null
}

/** Breaking changes first, then features, then fixes; each group in file-name order. */
export function sortEntries(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => BUMPS.indexOf(a.bump) - BUMPS.indexOf(b.bump) || a.id.localeCompare(b.id))
}
