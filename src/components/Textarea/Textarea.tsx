import { useId, useState } from 'react'
import type { ChangeEvent, ComponentPropsWithRef } from 'react'
import { Field } from '../TextField/Field'
import '../VisuallyHidden/VisuallyHidden.css'
import '../TextField/TextField.css'
import './Textarea.css'

export type TextareaProps = ComponentPropsWithRef<'textarea'> & {
  /** The height in lines. Default 4. People can make it taller by dragging its corner. */
  rows?: number
  /** The visible label. It is the accessible name. */
  label: string
  /** Help text under the label. Read as the description, before the counter and the error. */
  hint?: string
  /** Shown under the field and marks it invalid. The consumer decides when, usually after blur. */
  error?: string
  /** Text read after the label when the field is required. Default '(required)'; translate it here. */
  requiredLabel?: string
  /**
   * true (default): the error is read out when it appears (role="alert"). Set false in a form whose error summary is
   * announced on submit and takes focus, so only the summary speaks. The error stays the control's description either way.
   */
  announceError?: boolean
  /** With `maxLength`: show how many characters are left, under the field. */
  showCount?: boolean
  /** The counter's words. Default '1 character left' and 'N characters left'; translate them here. */
  countLabel?: (remaining: number) => string
}

const defaultCountLabel = (remaining: number) => (remaining === 1 ? '1 character left' : `${remaining} characters left`)

// Far from the limit, then near it (the last 10%, at least 10 characters), then at it.
type Zone = 'far' | 'near' | 'limit'
const zoneOf = (remaining: number, max: number): Zone =>
  remaining <= 0 ? 'limit' : remaining <= Math.max(10, Math.ceil(max * 0.1)) ? 'near' : 'far'

// TextField's frame (label, hint, reserved error slot, aria-describedby) around a native <textarea> that grows only
// downwards (resize: vertical). The counter under it is plain text, read with the description when the field is focused.
// A screen reader hears it on its own only twice: when the text comes near the limit and when it reaches it. A live
// counter that changed on every key would talk over the typing.
export function Textarea({
  label,
  hint,
  error,
  requiredLabel = '(required)',
  announceError,
  showCount = false,
  countLabel = defaultCountLabel,
  id,
  className,
  rows = 4,
  maxLength,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  onChange,
  ...rest
}: TextareaProps) {
  const generated = useId()
  const controlId = id ?? generated
  const countId = `${controlId}-count`
  const initial = String(rest.value ?? rest.defaultValue ?? '').length
  const [ownLength, setOwnLength] = useState(initial)
  // The polite message: set only when the zone changes, so typing inside a zone announces nothing.
  const [announcement, setAnnouncement] = useState('')
  const length = rest.value === undefined ? ownLength : String(rest.value).length
  const counting = showCount && typeof maxLength === 'number' && maxLength > 0
  const remaining = counting ? Math.max(maxLength - length, 0) : 0

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.currentTarget.value.length
    if (counting) {
      const before = zoneOf(maxLength - length, maxLength)
      const after = zoneOf(maxLength - next, maxLength)
      if (after !== before) setAnnouncement(after === 'far' ? '' : countLabel(Math.max(maxLength - next, 0)))
    }
    setOwnLength(next)
    onChange?.(event)
  }

  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
      requiredLabel={requiredLabel}
      announceError={announceError}
      id={controlId}
      describedBy={describedBy}
      extraDescribedBy={counting ? countId : undefined}
      invalid={invalid}
      frameClassName="tf--textarea"
      after={
        counting && (
          <>
            <p className="textarea__count" id={countId} data-zone={zoneOf(remaining, maxLength)}>
              {countLabel(remaining)}
            </p>
            <span className="visually-hidden" role="status">
              {announcement}
            </span>
          </>
        )
      }
    >
      {(control) => (
        <textarea
          className={['tf__input', 'textarea__control', className].filter(Boolean).join(' ')}
          rows={rows}
          maxLength={maxLength}
          {...rest}
          {...control}
          onChange={handleChange}
        />
      )}
    </Field>
  )
}
