import type { ComponentPropsWithoutRef } from 'react'
import './Button.css'

export type ButtonProps = ComponentPropsWithoutRef<'button'> & {
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'md' | 'lg'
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
