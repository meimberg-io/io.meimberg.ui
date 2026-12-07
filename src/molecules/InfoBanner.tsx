'use client'

import type {HTMLAttributes, ReactNode} from 'react'
import {IconButton} from '../atoms/IconButton'
import {visibleActions, type Action} from '../lib/actions'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {CircleAlert, CircleCheck, CloseIcon, Info, Sparkles, TriangleAlert} from '../particles/icons'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import type {IconComponent, Tone} from '../lib/variants'

const VARIANT_CLASSES = {
  /** Set off from page and card surfaces (bodies of detail dialogs). */
  muted: 'surface-sunken',
  /** On neutral surfaces: the slightly raised card surface. */
  subtle: 'bg-card',
} as const

export type InfoBannerVariant = keyof typeof VARIANT_CLASSES
export type InfoBannerTone = Exclude<Tone, 'primary'>
type SemanticTone = Exclude<InfoBannerTone, 'neutral'>

// The text is the foreground colour on a tinted surface; the tone shows in
// surface, border and icon.
const TONE_SURFACE: Record<SemanticTone, string> = {
  info: 'callout tint-info',
  success: 'callout tint-success',
  warning: 'callout tint-warning',
  destructive: 'callout tint-destructive',
  ai: 'callout tint-ai',
}

const TONE_ICON_CLASS: Record<SemanticTone, string> = {
  info: 'text-info-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  destructive: 'text-destructive-text',
  ai: 'text-ai-text',
}

const TONE_ICON: Record<SemanticTone, IconComponent> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  destructive: CircleAlert,
  ai: Sparkles,
}

/** Actions shown as buttons of their own; the rest moves into the menu. */
const MAX_BANNER_ACTIONS = 2

export interface InfoBannerLabels {
  /** Accessible name of the close button. */
  dismiss: string
}

const defaultLabels: InfoBannerLabels = {
  dismiss: 'Dismiss',
}

export interface InfoBannerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  /**
   * Semantic colour. `neutral` (default) is the grey hint; the other tones tint
   * the surface and bring an icon.
   */
  tone?: InfoBannerTone
  /** Surface of the neutral tone. `muted` (default) = `surface-sunken`, `subtle` = `bg-card`. */
  variant?: InfoBannerVariant
  /** Italic text. Default `true` for the neutral tone (hint character), `false` for the others. */
  italic?: boolean
  /** Icon at the start. Default: the icon of the tone, none for `neutral`. `null` shows none. */
  icon?: IconComponent | null
  /** Short heading above the text. */
  title?: ReactNode
  /**
   * Actions at the end, as data (E-08), e.g. "Reload" or "Retry": the banner gives them their size, up to two as
   * small outline buttons and the rest in a menu.
   */
  actions?: Action[]
  /** Renders `href` actions; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  /** Shows a close button that calls this. The caller removes the banner. */
  onDismiss?: () => void
  /**
   * Default `status`: the content is announced politely when it changes. Set
   * `alert` only for a warning or an error that appears while the user works.
   */
  role?: HTMLAttributes<HTMLDivElement>['role']
  labels?: Partial<InfoBannerLabels>
  children?: ReactNode
}

/**
 * InfoBanner — a state of the page or a small inline hint ("No content", an
 * empty hint) in one line of text, optionally with tone, icon, title, actions
 * and a close button.
 *
 * It is not the result of an action (that is a toast) and not the large,
 * centred empty state (`<EmptyState>`).
 *
 * @example
 *   <InfoBanner>No content.</InfoBanner>
 *   <InfoBanner variant="subtle" italic={false}>No more tags available.</InfoBanner>
 *   <InfoBanner tone="warning" title="Period closed" actions={[{id: 'reopen', label: 'Reopen', run: reopen}]}>
 *     Times can only be booked from 1 May on.
 *   </InfoBanner>
 */
export function InfoBanner({
  tone = 'neutral',
  variant = 'muted',
  italic,
  icon,
  title,
  actions,
  linkComponent,
  onDismiss,
  role = 'status',
  labels,
  className,
  children,
  ...rest
}: InfoBannerProps) {
  const l = useLabels('infoBanner', defaultLabels, labels)
  const semantic = tone === 'neutral' ? null : tone
  const IconCmp = icon === undefined ? (semantic ? TONE_ICON[semantic] : null) : icon
  const isItalic = italic ?? semantic === null
  const shown = visibleActions(actions)
  const rootClass = cn(
    'rounded-md border px-4 py-3 text-sm',
    semantic ? cn('text-foreground', TONE_SURFACE[semantic]) : cn('line-subtle text-muted-foreground', VARIANT_CLASSES[variant]),
    isItalic && 'italic',
  )

  if (!IconCmp && title == null && shown.length === 0 && !onDismiss) {
    return (
      <div role={role} data-tone={tone} className={cn(rootClass, className)} {...rest}>
        {children}
      </div>
    )
  }

  return (
    <div role={role} data-tone={tone} className={cn(rootClass, 'flex items-start gap-3', className)} {...rest}>
      {/* `mt-0.5` centres the 16 px icon on the 20 px first line of `text-sm`. */}
      {IconCmp && (
        <IconCmp
          aria-hidden
          data-slot="icon"
          className={cn('mt-0.5 size-4 shrink-0', semantic ? TONE_ICON_CLASS[semantic] : 'text-muted-foreground')}
        />
      )}
      <div data-slot="content" className="min-w-0 flex-1">
        {title != null && (
          <p data-slot="title" className={cn('font-medium not-italic', semantic === null && 'text-foreground')}>
            {title}
          </p>
        )}
        {children}
      </div>
      {shown.length > 0 && (
        <div data-slot="actions" className="-my-1 flex shrink-0 items-center gap-2 self-center not-italic">
          {shown.slice(0, MAX_BANNER_ACTIONS).map(action => (
            <ActionButton key={action.id} action={action} size="sm" variant="outline" linkComponent={linkComponent} />
          ))}
          <ActionMenu actions={shown.slice(MAX_BANNER_ACTIONS)} size="sm" linkComponent={linkComponent} />
        </div>
      )}
      {onDismiss && (
        <IconButton size="sm" className="-my-1 -mr-1.5 shrink-0" aria-label={l.dismiss} onClick={onDismiss}>
          <CloseIcon />
        </IconButton>
      )}
    </div>
  )
}
