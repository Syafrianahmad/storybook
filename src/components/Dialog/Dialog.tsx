import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import './Dialog.css'

export type DialogProps = {
  open: boolean
  /** Called when the person asks to close (Escape). The app sets `open` to false. */
  onClose: () => void
  title: string
  description?: string
  /** Buttons for the footer. Put the safest action first: it receives focus on open. */
  actions?: ReactNode
  children?: ReactNode
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// A native <dialog> opened with showModal(): the browser dims and inerts the page, focuses the first
// control, and returns focus to the opener on close. Escape and the Tab cycle are handled here so they
// behave the same everywhere. A click on the dimmed page does nothing: a stray click must not decide
// a destructive question.
export function Dialog({ open, onClose, title, description, actions, children }: DialogProps) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key !== 'Tab') return
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)]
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
      {/* Last in the DOM so focus on open still lands on the first action; CSS puts it in the top corner. */}
      <button type="button" className="dialog__close" aria-label="Close" onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </dialog>
  )
}
