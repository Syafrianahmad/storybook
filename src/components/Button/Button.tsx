import type { ComponentPropsWithRef } from 'react'
import './Button.css'

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  /** The label: a verb and an object, such as "Save changes". It is the accessible name. */
  children?: ComponentPropsWithRef<'button'>['children']
  /** Called on a press by mouse, touch, Enter or Space; not while `loading`. */
  onClick?: ComponentPropsWithRef<'button'>['onClick']
  /** `button` (default), so a Button in a form never submits by accident. Set `submit` for the form's submit button. */
  type?: ComponentPropsWithRef<'button'>['type']
  /** `primary` (default) for the main action, `secondary` for the others, `danger` for an action that destroys. */
  variant?: 'primary' | 'secondary' | 'danger'
  /** `md` (default) or `lg`. Both are at least 44 px tall. */
  size?: 'md' | 'lg'
  /** Shows a spinner and sets aria-busy. Focus stays on the button, but clicks, Enter, Space and submit are ignored. */
  loading?: boolean
}

// type="button" by default so a Button inside a <form> never submits by accident.
// Loading is not `disabled`: focus stays on the button, but activation (click, Enter, Space, submit) is ignored.
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  type = 'button',
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const classes = ['btn', `btn--${variant}`, size === 'lg' && 'btn--lg', loading && 'btn--loading', className]
    .filter(Boolean)
    .join(' ')
  return (
    <button
      type={type}
      className={classes}
      aria-busy={loading || undefined}
      onClick={loading ? (event) => event.preventDefault() : onClick}
      {...rest}
    >
      <span className="btn__label">{children}</span>
      {loading && <span className="btn__spinner" aria-hidden="true" />}
    </button>
  )
}
