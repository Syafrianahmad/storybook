import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import './Dialog.css'

export type DialogProps = {
  /** Shows the dialog as modal. The app owns it: set it to false in `onClose`. */
  open: boolean
  /** Called when the person asks to close (Escape or the close button). The app sets `open` to false. */
  onClose: () => void
  /** The heading, and the dialog's accessible name. */
  title: string
  /** A sentence under the title, and the dialog's accessible description. */
  description?: string
  /** Buttons for the footer. Put the safest action first: the first control that can take focus gets it on open. */
  actions?: ReactNode
  /** Accessible name of the close button. Defaults to "Close"; translate it when the app is not in English. */
  closeLabel?: string
  /** The body, between the description and the actions. It scrolls when it is too tall for the screen. */
  children?: ReactNode
}

// summary: an Accordion heading is focusable, and it can be the first control in the dialog.
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'

// Left out of the cycle, so never the first or last control: disabled controls (also inside a disabled fieldset,
// which `:not([disabled])` cannot see), hidden inputs, tabindex below 0 (unselected Tabs tabs), controls the person
// cannot see (`hidden`, `display: none`, `visibility: hidden`, a hidden Tabs panel, a closed `details`), and an unchecked
// radio whose group has a checked radio (the browser's Tab skips it).
// ponytail: `[tabindex]` above 0 follows DOM order, not the browser's order. Same-name radios in two forms count as one group.
// ponytail: a browser without `checkVisibility` (before Chrome 121, Firefox 125, Safari 17.4) keeps hidden controls in the list.
const visible = (el: HTMLElement) => !el.checkVisibility || el.checkVisibility({ visibilityProperty: true })
const focusable = (dialog: HTMLElement) => {
  const all = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)]
  const checkedRadios = new Set(
    all.flatMap((el) => (el instanceof HTMLInputElement && el.type === 'radio' && el.checked && el.name ? [el.name] : [])),
  )
  return all.filter((el) => {
    if (el.matches(':disabled, input[type="hidden"]') || el.tabIndex < 0 || !visible(el)) return false
    return !(el instanceof HTMLInputElement && el.type === 'radio' && !el.checked && checkedRadios.has(el.name))
  })
}

// A native <dialog> opened with showModal(): the browser dims and inerts the page, focuses the first
// control, and returns focus to the opener on close. Escape and the Tab cycle are handled here so they
// behave the same everywhere. A click on the dimmed page does nothing: a stray click must not decide
// a destructive question.
export function Dialog({ open, onClose, title, description, actions, closeLabel = 'Close', children }: DialogProps) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // showModal scrolls the dialog to its first control, so a long body would open at the actions: start at the top.
      dialog.scrollTop = 0
      focusable(dialog)[0]?.focus({ preventScroll: true })
    } else if (!open && dialog.open) dialog.close()
  }, [open])

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key !== 'Tab') return
    const controls = focusable(event.currentTarget)
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (!first) {
      event.preventDefault()
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      {/* A block wrapper: inside a flex dialog the margins of these children would stop collapsing. */}
      <div className="dialog__content">
        <h2 id={`${id}-title`} className="dialog__title">
          {title}
        </h2>
        {description && (
          <p id={`${id}-description`} className="dialog__description">
            {description}
          </p>
        )}
        {children}
        {actions && <div className="dialog__actions">{actions}</div>}
      </div>
      {/* Last in the DOM so focus on open still lands on the first action; CSS puts it in the top corner. */}
      <button type="button" className="dialog__close" aria-label={closeLabel} onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </dialog>
  )
}
