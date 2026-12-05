import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { Field } from '../TextField/Field'
import '../TextField/TextField.css'
import '../VisuallyHidden/VisuallyHidden.css'
import './Combobox.css'

export type ComboboxOption = {
  /** The value a form submits and `onChange` receives. Unique in the list. */
  value: string
  /** The text of the option, shown in the list and in the field once chosen. Typing filters on it. */
  label: string
  /** Shown but not choosable: the arrow keys skip it and a click does nothing. */
  disabled?: boolean
}

export type ComboboxProps = {
  /** The visible label. It is the accessible name of the field. */
  label: string
  /** The choices, in order. Typing shows the ones whose label contains the text, in any case. */
  options: ComboboxOption[]
  /** Help text under the label. Read as the description, before the error. */
  hint?: string
  /** Shown under the field and marks it invalid. The consumer decides when, usually after blur or on submit. */
  error?: string
  /** Text read after the label when the field is required. Default '(required)'; translate it here. */
  requiredLabel?: string
  /**
   * true (default): the error is read out when it appears (role="alert"). Set false in a form whose error summary is
   * announced on submit and takes focus, so only the summary speaks. The error stays the field's description either way.
   */
  announceError?: boolean
  /** The chosen option's value. Set it to control the field: a choice then shows only when the app updates `value`. '' is no choice. */
  value?: string
  /** The option chosen first, when `value` is not set. Nothing is chosen by default. */
  defaultValue?: string
  /** Called with the value of the option the person chooses, or '' when they clear the field or edit the chosen text. */
  onChange?: (value: string) => void
  /** The field name a form submits the chosen value under (a hidden input). Without it, nothing is submitted. */
  name?: string
  /** Marks the field as required and adds `requiredLabel` to its name. The app checks it, as with `error`. */
  required?: boolean
  /** Turns the field off: it cannot be focused or opened. */
  disabled?: boolean
  /** The id of the text input; one is generated without it. */
  id?: string
  /** A class on the text input. */
  className?: string
  /** The polite status after typing. Default '1 result', 'N results' and 'No results'; translate it here. */
  resultsLabel?: (count: number) => string
  /** The accessible name of the button that shows the list. Default 'Show options'; translate it here. */
  toggleLabel?: string
}

const defaultResultsLabel = (count: number) => (count === 0 ? 'No results' : count === 1 ? '1 result' : `${count} results`)

// How long typing must pause before the number of results is read out, so a screen reader does not talk over each key.
const STATUS_DELAY = 500

// The WAI-ARIA "editable combobox with list autocomplete" pattern, with manual selection: typing filters the list, the
// arrow keys move a highlight (aria-activedescendant) while DOM focus stays in the text field, and only Enter or a click
// chooses. Escape closes the list, and a second Escape clears the field. Tab leaves and closes the list without choosing
// the highlighted option; the choice made before stays. Home and End move the text cursor, never the highlight.
export function Combobox({
  label,
  options,
  hint,
  error,
  requiredLabel = '(required)',
  announceError,
  value,
  defaultValue = '',
  onChange,
  name,
  required,
  disabled,
  id,
  className,
  resultsLabel = defaultResultsLabel,
  toggleLabel = 'Show options',
}: ComboboxProps) {
  const generated = useId()
  const inputId = id ?? generated
  const listId = `${inputId}-list`
  const statusId = `${inputId}-status`
  const optionId = (index: number) => `${inputId}-option-${index}`

  const [ownValue, setOwnValue] = useState(defaultValue)
  const chosen = value ?? ownValue
  const labelOf = (optionValue: string) => options.find((option) => option.value === optionValue)?.label ?? ''

  const [text, setText] = useState(() => labelOf(chosen))
  // The chosen value changed from outside (a controlled `value`, or options that arrive later): the field shows its
  // label. Set during render, React's pattern for state that follows a prop.
  const [shownFor, setShownFor] = useState(chosen)
  const chosenLabel = labelOf(chosen)
  if (shownFor !== chosen) {
    setShownFor(chosen)
    setText(chosenLabel)
  }

  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1) // index in `options`; -1 is "the text field itself"
  const [typed, setTyped] = useState(false) // the list follows typing (true) or shows every option (false)
  const [status, setStatus] = useState('')
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const query = text.trim().toLowerCase()
  // After a choice, or when the list is opened by the arrow keys or the button, every option shows; after typing, the
  // ones that match. Indexes stay those of `options`, so an option keeps its id.
  const shown = options.map((option, index) => ({ option, index })).filter(({ option }) => !typed || option.label.toLowerCase().includes(query))
  const enabled = shown.filter(({ option }) => !option.disabled).map(({ index }) => index)
  const listShown = open && shown.length > 0

  // A press outside the field and its list closes the list. A document listener, as in MenuButton.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  // The highlighted option stays in view in a list that scrolls.
  useEffect(() => {
    if (active >= 0) document.getElementById(optionId(active))?.scrollIntoView?.({ block: 'nearest' })
  })

  // The number of results, read once typing pauses. Only after typing: opening the list with the arrow keys says how many
  // options there are through the listbox itself. Cleared when the list closes, so the next count is read again.
  const resultText = open && typed ? resultsLabel(shown.length) : ''
  useEffect(() => {
    const timer = window.setTimeout(() => setStatus(resultText), resultText ? STATUS_DELAY : 0)
    return () => window.clearTimeout(timer)
  }, [resultText])

  const choose = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    if (value === undefined) setOwnValue(option.value)
    setText(option.label)
    setShownFor(option.value)
    setTyped(false)
    setOpen(false)
    setActive(-1)
    if (option.value !== chosen) onChange?.(option.value)
  }

  const clear = () => {
    setText('')
    setTyped(false)
    setActive(-1)
    if (chosen !== '') {
      if (value === undefined) setOwnValue('')
      setShownFor('')
      onChange?.('')
    }
  }

  const openList = (highlight: 'first' | 'last' | 'none') => {
    setOpen(true)
    // The list opened by a key shows every option once the text is the chosen label, so a person can change their mind.
    if (text === chosenLabel) setTyped(false)
    const pool = text === chosenLabel ? options.map((option, index) => ({ option, index })).filter(({ option }) => !option.disabled).map(({ index }) => index) : enabled
    setActive(highlight === 'first' ? (pool[0] ?? -1) : highlight === 'last' ? (pool.at(-1) ?? -1) : -1)
  }

  // The next or previous enabled option, wrapping at the ends, as the APG example does.
  const step = (direction: 1 | -1) => {
    if (enabled.length === 0) return
    const at = enabled.indexOf(active)
    const next = at === -1 ? (direction === 1 ? 0 : enabled.length - 1) : (at + direction + enabled.length) % enabled.length
    setActive(enabled[next])
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (!open) openList(event.altKey ? 'none' : 'first')
        else if (!event.altKey) step(1)
        return
      case 'ArrowUp':
        event.preventDefault()
        if (!open) openList(event.altKey ? 'none' : 'last')
        else if (event.altKey) {
          // Alt+ArrowUp: choose the highlighted option, if any, and close (APG).
          if (active >= 0) choose(active)
          else setOpen(false)
        } else step(-1)
        return
      case 'Enter':
        // Choosing must not submit the form the field is in. With the list closed, Enter submits as usual.
        if (listShown && active >= 0) {
          event.preventDefault()
          choose(active)
        }
        return
      case 'Escape':
        if (open) {
          // The field may sit in a Dialog, which also closes on Escape: stop here so only the list closes.
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
          setActive(-1)
        } else if (text !== '') {
          event.preventDefault()
          event.stopPropagation()
          clear()
        }
        return
      case 'Tab':
        // Leaves without choosing the highlighted option; the earlier choice, if any, stays.
        setOpen(false)
        setActive(-1)
        return
      case 'Home':
      case 'End':
      case 'ArrowLeft':
      case 'ArrowRight':
        // The keys of the text: the cursor moves, and the highlight goes back to the field.
        setActive(-1)
        return
      default:
    }
  }

  const onInput = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value
    setText(next)
    setTyped(true)
    setOpen(true)
    setActive(-1)
    // Editing the chosen text undoes the choice: what the field says is no longer an option.
    if (chosen !== '' && next !== chosenLabel) {
      if (value === undefined) setOwnValue('')
      setShownFor('')
      onChange?.('')
    }
  }

  const toggle = () => {
    if (disabled) return
    if (open) setOpen(false)
    else openList('none')
    inputRef.current?.focus()
  }

  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      requiredLabel={requiredLabel}
      announceError={announceError}
      id={inputId}
      frameClassName="tf--combobox"
    >
      {(control) => (
        <div ref={wrapperRef} className="combobox">
          <div className="combobox__box">
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              className={['tf__input', 'combobox__input', className].filter(Boolean).join(' ')}
              value={text}
              onChange={onInput}
              onKeyDown={onKeyDown}
              aria-autocomplete="list"
              aria-expanded={listShown}
              aria-controls={listId}
              aria-activedescendant={listShown && active >= 0 ? optionId(active) : undefined}
              autoComplete="off"
              spellCheck={false}
              required={required}
              disabled={disabled}
              {...control}
            />
            {/* For a mouse or a finger. Not a tab stop: the field already opens the list from the keyboard (APG). A press
                keeps focus in the field, so the list and the highlight stay tied to it. */}
            <button
              type="button"
              className="combobox__toggle"
              tabIndex={-1}
              aria-label={toggleLabel}
              aria-expanded={listShown}
              aria-controls={listId}
              disabled={disabled}
              onPointerDown={(event) => event.preventDefault()}
              onClick={toggle}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>
          {/* The listbox is always in the page (aria-controls points at it) and hidden while closed. */}
          <ul id={listId} role="listbox" aria-labelledby={`${inputId}-label`} className="combobox__list" hidden={!listShown}>
            {shown.map(({ option, index }) => (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                className="combobox__option"
                aria-selected={option.value === chosen}
                aria-disabled={option.disabled || undefined}
                data-active={index === active || undefined}
                // The press keeps focus in the field; the click chooses.
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(index)}
              >
                <svg className="combobox__check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                  <path d="M5 12.5 10 17.5 19 7" />
                </svg>
                <span>{option.label}</span>
              </li>
            ))}
          </ul>
          {open && typed && shown.length === 0 && (
            <p className="combobox__empty" aria-hidden="true">
              {resultsLabel(0)}
            </p>
          )}
          <span id={statusId} role="status" className="visually-hidden">
            {resultText && status}
          </span>
          {name && <input type="hidden" name={name} value={chosen} />}
        </div>
      )}
    </Field>
  )
}
