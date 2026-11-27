import {forwardRef, type HTMLAttributes, type ReactNode} from 'react'
import {cn} from '../lib/cn'

export type LogoSize = 'sm' | 'md' | 'lg'

/** Mark box: sm 24 · md 32 · lg 40 px. */
export const LOGO_MARK: Record<LogoSize, string> = {
  sm: 'size-6',
  md: 'size-8',
  lg: 'size-10',
}

export const LOGO_WORDMARK: Record<LogoSize, string> = {
  sm: 'body-sm font-semibold',
  md: 'body font-semibold',
  lg: 'heading-3',
}

export interface LogoProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The app's glyph or image. The library ships no brand of its own. */
  mark: ReactNode
  /** The name next to the mark. */
  wordmark?: ReactNode
  /** Shows the mark only. A string wordmark stays available to screen readers. */
  collapsed?: boolean
  /** Size of the mark box. Default: `md`. */
  size?: LogoSize
  /** Accessible name when there is no textual wordmark. */
  label?: string
}

/**
 * Brand mark of the consuming app, with an optional wordmark. No link logic;
 * an app wraps it in its own link.
 *
 * @example
 *   <Logo mark={<AcmeGlyph />} wordmark="Acme" />
 *   <Logo mark={<AcmeGlyph />} wordmark="Acme" collapsed />
 */
export const Logo = forwardRef<HTMLDivElement, LogoProps>(function Logo(
  {mark, wordmark, collapsed, size = 'md', label, className, ...rest},
  ref,
) {
  const hasWordmark = wordmark !== undefined && wordmark !== null && wordmark !== false
  const named = label !== undefined
  const markProps = named
    ? ({role: 'img', 'aria-label': label} as const)
    : hasWordmark && typeof wordmark === 'string'
      ? ({'aria-hidden': true} as const)
      : {}
  return (
    <div
      ref={ref}
      data-slot="logo"
      className={cn('inline-flex items-center gap-2 text-foreground', className)}
      {...rest}
    >
      <span
        className={cn('inline-flex shrink-0 items-center justify-center [&>svg]:size-full', LOGO_MARK[size])}
        {...markProps}
      >
        {mark}
      </span>
      {hasWordmark && (!collapsed || typeof wordmark === 'string') && (
        <span className={cn('truncate', LOGO_WORDMARK[size], collapsed && 'sr-only')}>{wordmark}</span>
      )}
    </div>
  )
})
