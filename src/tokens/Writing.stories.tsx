import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { Alert } from '../components/Alert/Alert'
import { Button } from '../components/Button/Button'
import { TextField } from '../components/TextField/TextField'
import { DoDont, TokenPage, TokenSection } from './TokenDocs'
import audit from './writing-audit.json'

// Every string on this page comes from writing-audit.json, which scripts/writing-audit.mjs reads from the components'
// and templates' TSX. The only strings typed here are the counter-examples (Invalid input, Submit, a lone placeholder),
// and each is shown as a Don't.
type Entry = { text: string; files: string[] }
const strings = audit.strings as Record<'buttons' | 'labels' | 'hints' | 'errors' | 'statuses' | 'placeholders', Entry[]>
const fromTemplates = (list: Entry[]) => list.filter((entry) => entry.files.some((file) => file.startsWith('templates/')))
const find = (list: Entry[], text: string) => {
  const entry = list.find((item) => item.text === text)
  if (!entry) throw new Error(`"${text}" is no longer in the sources: update the Writing page`)
  return entry.text
}

// Real strings the rules point at. find() throws if a template stops using one, so the page cannot quote a stale string.
const EMAIL_ERROR = find(strings.errors, 'Enter an email address like name@example.com.')
const EMAIL_HINT = find(strings.hints, 'We send receipts and security alerts here.')
const SAVE = find(strings.buttons, 'Save settings')
const DELETE = find(strings.buttons, 'Delete account')
const KEEP = find(strings.buttons, 'Keep account')
const SAVED = find(strings.statuses, 'Settings saved.')
const SUMMARY = find(strings.statuses, 'There is 1 problem / are … problems to fix')

function List({ entries, name }: { entries: Entry[]; name: string }) {
  return (
    <ul className="tokdoc__strings" data-strings={name}>
      {entries.map((entry) => (
        <li key={entry.text}>
          <q>{entry.text}</q> <span className="tokdoc__used">{entry.files.join(', ')}</span>
        </li>
      ))}
    </ul>
  )
}

function WritingDocs() {
  return (
    <TokenPage
      title="Writing for the interface"
      intro={`How the words in the components and templates are written. The examples are real: ${Object.values(strings).reduce((sum, list) => sum + list.length, 0)} strings read from the source by scripts/writing-audit.mjs, which also fails the tests on the patterns below.`}
    >
      <TokenSection title="Error messages">
        <DoDont
          rule="Say what to do, in the words of the field. An error names the fix, not the fault, and ends with a full stop."
          good={{
            title: 'From the Settings form',
            example: <TextField label="Email" defaultValue="anna@" hint={EMAIL_HINT} error={EMAIL_ERROR} announceError={false} />,
            why: 'It names the fix and shows the shape of a right answer.',
          }}
          bad={{
            title: 'A vague error',
            example: <TextField label="Email" defaultValue="anna@" error="Invalid input" announceError={false} />,
            why: 'It says something is wrong, not what. The audit fails on it (and on Required, Too short, Error).',
          }}
        />
        <p>Every field error in the sources:</p>
        <List entries={strings.errors} name="errors" />
      </TokenSection>

      <TokenSection title="Button labels">
        <DoDont
          rule="A verb and an object: what happens when it is pressed. A button that destroys says what goes; the safe choice beside it says what stays."
          good={{
            title: 'From the Settings form',
            example: (
              <div className="tokdoc__icon-row">
                <Button>{SAVE}</Button>
                <Button variant="secondary">{KEEP}</Button>
                <Button variant="danger">{DELETE}</Button>
              </div>
            ),
            why: 'Each label reads on its own, in a list of buttons from a screen reader, without the dialog around it.',
          }}
          bad={{
            title: 'Generic labels',
            example: (
              <div className="tokdoc__icon-row">
                <Button>Submit</Button>
                <Button variant="secondary">No</Button>
                <Button variant="danger">Yes</Button>
              </div>
            ),
            why: 'Yes to what? The audit fails on OK, Submit, Click here, Yes, No and the rest of its list.',
          }}
        />
        <p>Every button and menu item label in the sources (… is text filled in at run time):</p>
        <List entries={strings.buttons} name="buttons" />
      </TokenSection>

      <TokenSection title="Status and success messages">
        <p>
          Past tense for what is done, present for what is under way, and the next step if there is one. A status goes in the
          page&apos;s live region, filled in place, so it is read out without moving focus.
        </p>
        <Alert variant="success" variantLabel="">
          {SAVED}
        </Alert>
        <p>
          An error summary counts the problems and lists one link per field, in the order of the form:{' '}
          <q data-summary>{SUMMARY}</q> (the Settings form; “There are 4 problems to fix” when four fields fail).
        </p>
        <List entries={strings.statuses} name="statuses" />
      </TokenSection>

      <TokenSection title="Labels, hints and placeholders">
        <DoDont
          rule="Every field has a visible label. A hint says what the answer is for or how it should look; a placeholder never stands in for either: it goes when typing starts, and its pale text is hard to read."
          good={{
            title: 'A label and a hint',
            example: <TextField label="Email" hint={EMAIL_HINT} />,
            why: 'The label stays while typing, and the hint is read as the field’s description.',
          }}
          bad={{
            title: 'A placeholder for a label (drawn, not a real field)',
            example: (
              <span className="tokdoc__mock-field" aria-hidden="true">
                <span className="tokdoc__mock-input tokdoc__mock-placeholder">Email</span>
              </span>
            ),
            why: 'Once typing starts nothing says what the field is. The audit fails on a placeholder without a label.',
          }}
        />
        <p>
          Labels are short nouns (“Time zone”), or a sentence the person agrees to (“I agree to the terms of service”). Hints
          are full sentences. Placeholders in the sources: {strings.placeholders.length}.
        </p>
        <List entries={fromTemplates(strings.labels)} name="labels" />
        <List entries={strings.hints} name="hints" />
      </TokenSection>

      <TokenSection title="The audit">
        <p data-findings={audit.findings.length}>
          Findings now: {audit.findings.length}. <code>src/tokens/foundations.test.ts</code> runs{' '}
          <code>scripts/writing-audit.mjs</code> and fails on any of these:
        </p>
        <ul className="tokdoc__list">
          <li>
            A button or menu item labelled {audit.generic.map((word) => `“${word}”`).join(', ')} (any case, end punctuation
            ignored).
          </li>
          <li>A field error that is only {audit.vagueErrors.map((word) => `“${word}”`).join(', ')}.</li>
          <li>A placeholder on a control with no label of its own.</li>
          <li>
            A one-word button in a template, unless it is listed with its reason:{' '}
            {Object.entries(audit.oneWord)
              .map(([word, reason]) => `“${word}”: ${reason}`)
              .join(' ')}
          </li>
          <li>A writing-audit.json that no longer matches the sources (<code>node scripts/writing-audit.mjs --write</code>).</li>
        </ul>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Writing for the interface',
  component: WritingDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof WritingDocs>

export default meta
type Story = StoryObj<typeof meta>

// The lists are the audit's strings; the rules' examples are real; the audit has no finding.
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(audit.findings).toEqual([])
    await expect(canvasElement.querySelector('[data-findings]')?.getAttribute('data-findings')).toBe('0')
    for (const [name, list] of [
      ['errors', strings.errors],
      ['buttons', strings.buttons],
      ['statuses', strings.statuses],
      ['hints', strings.hints],
    ] as const) {
      await expect(canvasElement.querySelectorAll(`[data-strings="${name}"] li`)).toHaveLength(list.length)
    }
    // The Do example shows the real error, and it is the field's description.
    const good = within(canvasElement.querySelector('.tokdoc__example--do') as HTMLElement)
    await expect(good.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription(`${EMAIL_HINT} ${EMAIL_ERROR}`)
    await expect(canvas.getByRole('button', { name: DELETE })).toBeVisible()
    await expect(canvasElement.querySelector('[data-summary]')).toHaveTextContent(/^There is 1 problem \/ are … problems to fix$/)
    await expect(canvas.getAllByText("Don't:")).toHaveLength(3)
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
