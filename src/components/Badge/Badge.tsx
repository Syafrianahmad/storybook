import type { ComponentPropsWithRef, ReactNode } from 'react'
import './Badge.css'

type BadgeVariant = 'info' | 'success' | 'danger'

// WAI-ARIA 1.2 prohibits aria-label / aria-labelledby on generic (native <span>) and text/structural roles.
const PROHIBITED_LABEL_ROLES = [
  'caption',
  'code',
  'deletion',
  'emphasis',
  'generic',
  'insertion',
  'mark',
  'none',
  'paragraph',
  'presentation',
  'strong',
  'subscript',
  'suggestion',
  'superscript',
  'term',
  'time',
] as const

type ProhibitedLabelRole = (typeof PROHIBITED_LABEL_ROLES)[number]
type SpanRole = NonNullable<ComponentPropsWithRef<'span'>['role']>
type SpanProps = Omit<ComponentPropsWithRef<'span'>, 'aria-label' | 'aria-labelledby' | 'children' | 'role'>

type NamingProps =
  | { role?: SpanRole; 'aria-label'?: never; 'aria-labelledby'?: never }
  | {
      role: Exclude<SpanRole, ProhibitedLabelRole>
      'aria-label'?: string
      'aria-labelledby'?: string
    }

export type BadgeProps = SpanProps & {
  /** The colour, icon and hidden status word. Default `info`. */
  variant?: BadgeVariant
  /** Visually hidden status label read before the badge text. Defaults to 'Info', 'Success', or 'Danger'; pass '' when the text already states the status. */
  variantLabel?: string
  /** The short status text, such as "Published". Keep it to a word or two. */
  children: ReactNode
} & NamingProps

const VARIANT_PATHS: Record<BadgeVariant, string> = {
  info: 'M12 16v-4M12 8h.01',
  success: 'm9 12 2 2 4-4',
  danger: 'M12 8v5M12 16.5v.01',
}

const VARIANT_LABELS: Record<BadgeVariant, string> = {
  info: 'Info',
  success: 'Success',
  danger: 'Danger',
}

const PROHIBITED_ROLE_SET = new Set<string>(PROHIBITED_LABEL_ROLES)

const isVariant = (value: unknown): value is BadgeVariant =>
  typeof value === 'string' && Object.hasOwn(VARIANT_PATHS, value)

export function Badge({
  variant = 'info',
  variantLabel,
  className,
  children,
  role,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...rest
}: BadgeProps) {
  const resolvedVariant: BadgeVariant = isVariant(variant) ? variant : 'info'
  const statusLabel = variantLabel ?? VARIANT_LABELS[resolvedVariant]
  const showStatusLabel = typeof statusLabel === 'string' && statusLabel.trim().length > 0
  const primaryRole = typeof role === 'string' ? role.trim().toLowerCase().split(/\s+/)[0] : ''
  const canName = Boolean(primaryRole) && !PROHIBITED_ROLE_SET.has(primaryRole)
  const classes = ['badge', `badge--${resolvedVariant}`, className].filter(Boolean).join(' ')
  return (
    <span
      className={classes}
      role={role}
      aria-label={canName ? ariaLabel : undefined}
      aria-labelledby={canName ? ariaLabelledBy : undefined}
      {...rest}
    >
      <svg
        className="badge__icon"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d={VARIANT_PATHS[resolvedVariant]} />
      </svg>
      {showStatusLabel && <span className="badge__vh">{`${statusLabel} `}</span>}
      <span className="badge__label">{children}</span>
    </span>
  )
}
