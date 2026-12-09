import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Alert } from '../../components/Alert/Alert'
import { Button } from '../../components/Button/Button'
import { Checkbox } from '../../components/Checkbox/Checkbox'
import { TextField } from '../../components/TextField/TextField'
import './SignIn.css'

// A Storybook sample, not an API: a sign-in form with its failure states. Validation runs on submit, never while typing.
// A failed check puts focus on the first field with an error; each field shows its own error as its description and
// takes the screen reader's attention once (TextField announces it). A valid submit shows the busy Button (not disabled,
// so focus stays), then the result in a polite status. The "server" is a stub: the one password it accepts is shown
// on the page, so the template can be tried without an account. Plain React state, no form library.

export const DEMO_PASSWORD = 'correct horse'

type Errors = { email?: string; password?: string }

const validate = (email: string, password: string): Errors => {
  const trimmed = email.trim()
  const emailMessage = !trimmed
    ? 'Enter your email address.'
    : !/^\S+@\S+\.\S+$/.test(trimmed)
      ? 'Enter an email address like name@example.com.'
      : undefined
  const passwordMessage = !password
    ? 'Enter your password.'
    : password.length < 8
      ? 'Use at least 8 characters.'
      : undefined
  return { email: emailMessage, password: passwordMessage }
}

type Result = 'none' | 'wrong' | 'signedIn'

export function SignIn({ delay = 600 }: { /** How long the stub server takes, in ms. */ delay?: number }) {
  const id = useId()
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result>('none')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setResult('none')
    const found = validate(email, password)
    setErrors(found)
    if (found.email) return emailRef.current?.focus()
    if (found.password) return passwordRef.current?.focus()
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      setResult(password === DEMO_PASSWORD ? 'signedIn' : 'wrong')
    }, delay)
  }

  return (
    <div className="si">
      <form className="si__card" onSubmit={submit} noValidate aria-labelledby={`${id}-title`}>
        <h1 id={`${id}-title`}>Sign in</h1>
        <p className="si__note">
          Demo: any email works, and the password is <code>{DEMO_PASSWORD}</code>.
        </p>
        <TextField
          ref={emailRef}
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          error={errors.email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (errors.email) setErrors((current) => ({ ...current, email: undefined }))
          }}
        />
        <TextField
          ref={passwordRef}
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          hint="At least 8 characters."
          value={password}
          error={errors.password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (errors.password) setErrors((current) => ({ ...current, password: undefined }))
          }}
        />
        <Checkbox label="Keep me signed in on this device" />
        <Button type="submit" loading={busy}>
          Sign in
        </Button>
        <Alert variant={result === 'signedIn' ? 'success' : 'error'} className="si__status">
          {result === 'wrong' && <span key="wrong">That email and password do not match. Check them and try again.</span>}
          {result === 'signedIn' && <span key="in">Signed in. This is a demo, so nothing was saved.</span>}
        </Alert>
      </form>
    </div>
  )
}
