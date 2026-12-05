import type { ComponentPropsWithRef, ReactNode } from 'react'
import { VisuallyHidden } from '../VisuallyHidden/VisuallyHidden'
import './Alert.css'

type AlertVariant = 'info' | 'success' | 'warning' | 'error'

export type AlertProps = Omit<ComponentPropsWithRef<'div'>, 'role' | 'title' | 'children'> & {
  /**
   * `status` (default) is polite: a screen reader says it when it is done speaking. `alert` interrupts: use it only for
   * something the person must act on now, such as an error that stopped their work.
   */
  role?: 'status' | 'alert'
  /** The colour, icon and hidden variant word. Default `info`. The colour never carries the meaning alone. */
  variant?: AlertVariant
  /** Bold first line, shown before the message. */
  title?: ReactNode
  /** Read before the message, visually hidden. Defaults to 'Info', 'Success', 'Warning' or 'Error'; pass '' when the text says it. */
  variantLabel?: string
  /**
   * The message. Leave it empty until there is something to say: the live region is always in the page, and a screen
   * reader announces what is put into it later. A region added together with its text is often not announced.
   */
  children?: ReactNode
}

// Each variant has its own icon shape, so it does not rest on colour (the circle is shared; the warning is a triangle).
const VARIANT_PATHS: Record<AlertVariant, string> = {
  info: 'M12 16v-4M12 8h.01',
  success: 'm8.5 12 2.5 2.5 4.5-5',
  warning: 'M12 9.5v4M12 17h.01',
  error: 'm9 9 6 6M15 9l-6 6',
}

const VARIANT_LABELS: Record<AlertVariant, string> = {
  info: 'Info',
  success: 'Success',
  warning: 'Warning',
  error: 'Error',
}

const isVariant = (value: unknown): value is AlertVariant => typeof value === 'string' && Object.hasOwn(VARIANT_PATHS, value)

// Nothing to show: no node at all, or only false, null, undefined or ''. (0 is a message.)
const isEmpty = (node: ReactNode): boolean =>
  node === null || node === undefined || node === false || node === true || node === '' || (Array.isArray(node) && node.every(isEmpty))

export function Alert({ role = 'status', variant = 'info', title, variantLabel, className, children, ...rest }: AlertProps) {
  const resolved: AlertVariant = isVariant(variant) ? variant : 'info'
  const label = variantLabel ?? VARIANT_LABELS[resolved]
  const live = role === 'alert' ? 'alert' : 'status'
  const hasTitle = !isEmpty(title)
  const hasMessage = !isEmpty(children)
  const empty = !hasTitle && !hasMessage
  const icon = (
    <svg
      className="alert__icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {resolved === 'warning' ? <path d="M12 3 2 20h20L12 3Z" /> : <circle cx="12" cy="12" r="10" />}
      <path d={VARIANT_PATHS[resolved]} />
    </svg>
  )
  return (
    // The region itself has no box, so an empty one takes no space. aria-atomic: a change is read with the whole message.
    <div role={live} aria-atomic="true" className={['alert-region', className].filter(Boolean).join(' ')} {...rest}>
      {!empty && (
        <div className={`alert alert--${resolved}`}>
          {/* The icon sits inside the first line of text (the title, or the message without one), so the text flows
              around it and the box is measured with both: see Alert.css. The read-out word is out of the flow. */}
          {label.trim() && <VisuallyHidden>{`${label}: `}</VisuallyHidden>}
          {hasTitle && (
            <p className="alert__title">
              {icon}
              {title}
            </p>
          )}
          {hasMessage && (
            <div className="alert__message">
              {!hasTitle && icon}
              {children}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
