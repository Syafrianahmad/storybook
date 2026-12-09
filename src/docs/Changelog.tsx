import { Badge } from '../components/Badge/Badge'
import { TokenPage, TokenSection } from '../tokens/TokenDocs'
import { parseChangeset, sortEntries, type Bump } from './changelog'
import './Changelog.css'

// The Changelog page (src/docs/Changelog.mdx embeds it). Docs only: src/index.ts never imports it.
// The entries are the changesets waiting for the first release, read from .changeset/ when Storybook builds, so the page
// follows the files. `changeset version` removes them and writes CHANGELOG.md; this page then shows the next release's.
const RAW = import.meta.glob('../../.changeset/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

const ENTRIES = sortEntries(
  Object.entries(RAW).flatMap(([path, raw]) => {
    const entry = parseChangeset(path.split('/').pop()!.replace(/\.md$/, ''), raw)
    return entry ? [entry] : []
  }),
)

// Breaking is danger with its word, a feature is success, a fix is info: the word says it, colour only helps.
const KINDS: Record<Bump, { label: string; variant: 'danger' | 'success' | 'info' }> = {
  major: { label: 'Breaking', variant: 'danger' },
  minor: { label: 'Feature', variant: 'success' },
  patch: { label: 'Fix', variant: 'info' },
}

export function Changelog() {
  return (
    <TokenPage
      title="Changelog"
      intro={`${ENTRIES.length} changes are waiting for the first release, breaking changes first. Each comes from a changeset file in .changeset/.`}
    >
      <TokenSection title="Next release">
        {ENTRIES.length === 0 ? (
          <p className="clog__empty">Nothing is waiting. Add a changeset with npm run changeset when a change reaches people who use the package.</p>
        ) : (
          <ol className="clog__list">
            {ENTRIES.map((entry) => (
              <li key={entry.id} className="clog__item">
                <Badge variant={KINDS[entry.bump].variant} variantLabel="">
                  {KINDS[entry.bump].label}
                </Badge>
                <p className="clog__summary">{entry.summary}</p>
                <code className="clog__id">{entry.id}.md</code>
              </li>
            ))}
          </ol>
        )}
      </TokenSection>
    </TokenPage>
  )
}
