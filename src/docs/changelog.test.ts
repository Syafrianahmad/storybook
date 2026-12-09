import { describe, expect, it } from 'vitest'
import { parseChangeset, sortEntries } from './changelog'

const file = (bump: string, body: string) => `---\n'storybookui': ${bump}\n---\n\n${body}\n`

describe('parseChangeset', () => {
  it('reads the bump and the first paragraph as plain text', () => {
    const entry = parseChangeset('add-combobox', file('minor', 'Added `Combobox`: a **text field**\nthat filters.\n\n- more detail'))
    expect(entry).toEqual({ id: 'add-combobox', bump: 'minor', summary: 'Added Combobox: a text field that filters.' })
  })

  it('reads major and patch', () => {
    expect(parseChangeset('a', file('major', 'Removed a token.'))?.bump).toBe('major')
    expect(parseChangeset('b', file('patch', 'Fixed a bug.'))?.bump).toBe('patch')
  })

  it('returns null for a file that is not a changeset', () => {
    expect(parseChangeset('README', '# Changesets\n\nHello')).toBeNull()
    expect(parseChangeset('empty', file('minor', ''))).toBeNull()
    expect(parseChangeset('none', "---\n'storybookui': none\n---\n\nText")).toBeNull()
  })
})

describe('sortEntries', () => {
  it('puts breaking changes first, then features, then fixes, by file name inside a group', () => {
    const entries = [
      { id: 'z-fix', bump: 'patch' as const, summary: 's' },
      { id: 'b-feature', bump: 'minor' as const, summary: 's' },
      { id: 'a-feature', bump: 'minor' as const, summary: 's' },
      { id: 'c-breaking', bump: 'major' as const, summary: 's' },
    ]
    expect(sortEntries(entries).map((entry) => entry.id)).toEqual(['c-breaking', 'a-feature', 'b-feature', 'z-fix'])
  })
})
