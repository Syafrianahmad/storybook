import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { Alert } from '../../components/Alert/Alert'
import { Badge } from '../../components/Badge/Badge'
import { Button } from '../../components/Button/Button'
import { Checkbox } from '../../components/Checkbox/Checkbox'
import { Dialog } from '../../components/Dialog/Dialog'
import { MenuButton } from '../../components/MenuButton/MenuButton'
import { RadioGroup } from '../../components/RadioGroup/RadioGroup'
import { Select } from '../../components/Select/Select'
import { Switch } from '../../components/Switch/Switch'
import { Table } from '../../components/Table/Table'
import type { TableColumn } from '../../components/Table/Table'
import { Textarea } from '../../components/Textarea/Textarea'
import { TextField } from '../../components/TextField/TextField'
import './SettingsForm.css'

// A Storybook sample, not an API: one settings page where the components work together in a real form flow.
// Validation runs on submit, never while typing. After a failed submit each field shows its error (the Field pattern),
// an error summary (role="alert") lists links to the fields and takes focus. Only the summary is read out then: a field
// whose error is in the summary gets announceError={false}, so its error is its description and not a second alert. An
// error that a blur adds later, for a field the summary does not list, is read out by the field itself. A field's error goes as soon as it is
// fixed, and a field checks itself again when it loses focus. A successful submit fills a polite status and leaves focus
// where it is. Plain React state, no form library.

type Values = {
  name: string
  email: string
  bio: string
  language: string
  timezone: string
  theme: string
  productUpdates: boolean
  securityAlerts: boolean
  terms: boolean
}

type Field = 'name' | 'email' | 'timezone' | 'terms'
type Errors = Partial<Record<Field, string>>

const initialValues: Values = {
  name: '',
  email: '',
  bio: '',
  language: 'en',
  timezone: '',
  theme: 'system',
  productUpdates: false,
  securityAlerts: true,
  terms: false,
}

// The order of the fields on the page, which is also the order of the summary.
const fieldOrder: Field[] = ['name', 'email', 'timezone', 'terms']

// Each message says what to do, not what went wrong.
const check: Record<Field, (values: Values) => string | undefined> = {
  name: (values) => (values.name.trim() ? undefined : 'Enter your name.'),
  email: (values) =>
    !values.email.trim()
      ? 'Enter your email address.'
      : /^\S+@\S+\.\S+$/.test(values.email.trim())
        ? undefined
        : 'Enter an email address like name@example.com.',
  timezone: (values) => (values.timezone ? undefined : 'Choose a time zone.'),
  terms: (values) => (values.terms ? undefined : 'Agree to the terms to save your settings.'),
}

const without = (errors: Errors, field: Field): Errors => {
  const rest = { ...errors }
  delete rest[field]
  return rest
}

const validate = (values: Values): Errors => {
  const errors: Errors = {}
  for (const field of fieldOrder) {
    const message = check[field](values)
    if (message) errors[field] = message
  }
  return errors
}

type Session = { id: string; device: string; place: string; active: string }
const sessions: Session[] = [
  { id: 'laptop', device: 'Firefox on Linux', place: 'Jakarta', active: 'Now' },
  { id: 'phone', device: 'Safari on iPhone', place: 'Bandung', active: '2 hours ago' },
  { id: 'tablet', device: 'Chrome on Android', place: 'Surabaya', active: '3 days ago' },
]
const sessionColumns: TableColumn<Session>[] = [
  {
    id: 'device',
    header: 'Device',
    rowHeader: true,
    sortValue: (row) => row.device,
    cell: (row) => (
      <span className="sf__device">
        {row.device}
        {row.id === 'laptop' && <Badge variant="success" variantLabel="">This device</Badge>}
      </span>
    ),
  },
  { id: 'place', header: 'Location', cell: (row) => row.place, sortValue: (row) => row.place },
  { id: 'active', header: 'Last active', cell: (row) => row.active },
]

const accountMenu = [
  { id: 'export', label: 'Export my data' },
  { id: 'delete', label: 'Delete account' },
]

export function SettingsForm() {
  const id = useId()
  const fieldId = (field: Field) => `${id}-${field}`
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<Errors>({})
  // The errors of the last failed submit, for the summary. It stays as it was until the next submit, so the alert
  // region does not speak again while the person fixes the fields one by one.
  const [summary, setSummary] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)
  // Counts successful saves: each one mounts a new message node, so the same words are read again.
  const [saves, setSaves] = useState(0)
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState<'reset' | 'delete' | null>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const focusSummary = useRef(false)

  // After a failed submit has rendered its summary, focus moves to it: it is read, and its links are the next Tab stops.
  useEffect(() => {
    if (!focusSummary.current) return
    focusSummary.current = false
    summaryRef.current?.focus()
  })

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    const next = { ...values, [key]: value }
    setValues(next)
    setSaves(0)
    setNotice('')
    // Fixing a field removes its error at once. A new error waits for the field's blur or the next submit.
    if (key in check && errors[key as Field] && !check[key as Field](next)) {
      setErrors((current) => without(current, key as Field))
    }
  }

  // After the first submit, a field checks itself again when the person leaves it.
  const recheck = (field: Field) => {
    if (!submitted) return
    const message = check[field](values)
    setErrors((current) => (message ? { ...current, [field]: message } : without(current, field)))
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = validate(values)
    setSubmitted(true)
    setErrors(found)
    setSummary(found)
    if (Object.keys(found).length > 0) {
      setSaves(0)
      focusSummary.current = true
      return
    }
    // Saved: the status says so politely, and focus stays on Save.
    setSaves((count) => count + 1)
  }

  const reset = () => {
    setValues(initialValues)
    setErrors({})
    setSummary({})
    setSubmitted(false)
    setSaves(0)
    setConfirm(null)
    setNotice('Your changes were discarded.')
  }

  // A link in the summary moves focus into its field. A plain #id jump only scrolls; it does not focus an input.
  const goTo = (field: Field) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    const element = document.getElementById(fieldId(field))
    element?.focus()
    element?.scrollIntoView({ block: 'center' })
  }

  const problems = fieldOrder.filter((field) => summary[field])

  return (
    <div className="sf">
      <header className="sf__intro">
        <h1>Settings</h1>
        <p className="sf__note">Fields marked (required) must be filled in. Changes are kept only when you save.</p>
      </header>

      {/* Both regions are in the page from the start, empty, so a screen reader announces what is put in them. */}
      <Alert
        ref={summaryRef}
        role="alert"
        variant="error"
        tabIndex={-1}
        className="sf__summary"
        title={problems.length > 0 ? `There ${problems.length === 1 ? 'is 1 problem' : `are ${problems.length} problems`} to fix` : undefined}
      >
        {problems.length > 0 && (
          <ul className="sf__problems">
            {problems.map((field) => (
              <li key={field}>
                <a href={`#${fieldId(field)}`} onClick={goTo(field)}>
                  {summary[field]}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Alert>

      {/* noValidate: the browser's own bubbles would stop the submit before this form can show its summary. */}
      <form className="sf__form" noValidate onSubmit={submit}>
        <section className="sf__card" aria-labelledby={`${id}-profile`}>
          <h2 id={`${id}-profile`}>Profile</h2>
          <TextField
            id={fieldId('name')}
            label="Name"
            autoComplete="name"
            required
            value={values.name}
            error={errors.name}
            announceError={!summary.name}
            onChange={(event) => set('name', event.target.value)}
            onBlur={() => recheck('name')}
          />
          <TextField
            id={fieldId('email')}
            label="Email"
            type="email"
            autoComplete="email"
            hint="We send receipts and security alerts here."
            required
            value={values.email}
            error={errors.email}
            announceError={!summary.email}
            onChange={(event) => set('email', event.target.value)}
            onBlur={() => recheck('email')}
          />
          <Textarea
            label="Bio"
            hint="Shown on your public profile."
            rows={3}
            maxLength={160}
            showCount
            value={values.bio}
            onChange={(event) => set('bio', event.target.value)}
          />
        </section>

        <section className="sf__card" aria-labelledby={`${id}-preferences`}>
          <h2 id={`${id}-preferences`}>Preferences</h2>
          <div className="sf__pair">
            <Select label="Language" value={values.language} onChange={(event) => set('language', event.target.value)}>
              <option value="en">English</option>
              <option value="id">Bahasa Indonesia</option>
              <option value="nl">Nederlands</option>
            </Select>
            <Select
              id={fieldId('timezone')}
              label="Time zone"
              required
              value={values.timezone}
              error={errors.timezone}
              announceError={!summary.timezone}
              onChange={(event) => set('timezone', event.target.value)}
              onBlur={() => recheck('timezone')}
            >
              <option value="">Choose a time zone</option>
              <option value="Asia/Jakarta">Jakarta (UTC+7)</option>
              <option value="Asia/Makassar">Makassar (UTC+8)</option>
              <option value="Asia/Jayapura">Jayapura (UTC+9)</option>
              <option value="Europe/Amsterdam">Amsterdam (UTC+1)</option>
            </Select>
          </div>
          <RadioGroup
            label="Theme"
            orientation="horizontal"
            items={[
              { value: 'system', label: 'Match my device' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            value={values.theme}
            onChange={(value) => set('theme', value)}
          />
          {/* Two on/off settings that belong together: a fieldset, so the legend is read with each switch. */}
          <fieldset className="sf__group">
            <legend>Email notifications</legend>
            <Switch label="Product updates" checked={values.productUpdates} onChange={(event) => set('productUpdates', event.target.checked)} />
            <Switch
              label="Security alerts"
              hint="Sign-ins from a new device."
              checked={values.securityAlerts}
              onChange={(event) => set('securityAlerts', event.target.checked)}
            />
          </fieldset>
          <div>
            <Checkbox
              id={fieldId('terms')}
              label="I agree to the terms of service"
              required
              checked={values.terms}
              error={errors.terms}
              announceError={!summary.terms}
              onChange={(event) => set('terms', event.target.checked)}
              onBlur={() => recheck('terms')}
            />
          </div>
        </section>

        <div className="sf__actions">
          <Button type="submit">Save settings</Button>
          {/* Reset throws work away, so it asks first. */}
          <Button type="button" variant="secondary" onClick={() => setConfirm('reset')}>
            Reset all fields
          </Button>
        </div>
        <Alert variant={saves > 0 ? 'success' : 'info'} className="sf__status">
          {saves > 0 && <span key={saves}>Settings saved.</span>}
          {saves === 0 && notice}
        </Alert>
      </form>

      <section className="sf__card" aria-labelledby={`${id}-sessions`}>
        <h2 id={`${id}-sessions`}>Signed-in devices</h2>
        <Table caption="Signed-in devices" captionHidden columns={sessionColumns} rows={sessions} rowKey={(row) => row.id} narrow="stack" />
      </section>

      <section className="sf__card" aria-labelledby={`${id}-account`}>
        <h2 id={`${id}-account`}>Account</h2>
        <p>Export a copy of your data, or delete the account and everything in it.</p>
        <div>
          <MenuButton
            items={accountMenu}
            onSelect={(choice) => {
              if (choice === 'delete') setConfirm('delete')
              else setNotice('Your export is being prepared. We email you a link.')
            }}
          >
            Account actions
          </MenuButton>
        </div>
      </section>

      <Dialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === 'delete' ? 'Delete your account?' : 'Discard your changes?'}
        description={
          confirm === 'delete'
            ? 'This removes your profile, settings and data. This can’t be undone.'
            : 'Every field goes back to how it was. Your saved settings stay as they are.'
        }
        actions={
          confirm === 'delete' ? (
            <>
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                Keep account
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirm(null)
                  setNotice('This is a demo: no account was deleted.')
                }}
              >
                Delete account
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                Keep editing
              </Button>
              <Button variant="danger" onClick={reset}>
                Discard changes
              </Button>
            </>
          )
        }
      />
    </div>
  )
}
