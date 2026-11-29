// SingleCardPage — a page that is one card in the middle of the window, outside
// the app frame: signing in, no access, a confirmation, a route that does not
// exist. Above the title stands the app's logo or the icon of a state; under
// the description a notice (`InfoBanner`), the page's own content, e.g. a form,
// and its actions, one under the other at the width of the card. The page gives
// every part its size and place; the app gives text, data and actions (E-08).
//
// It uses no hook and holds no state: a server component renders it, e.g. the
// `page.tsx` of a sign-in route or a `not-found.tsx`. Actions pass to client
// components, so from a server component only those whose fields cross that
// boundary work: `href` and texts, no `run` and no `icon`. Actions with `run`
// come from a client component.
//
// An action marked `primary` is the solid button; the others are outlined.

import type {HTMLAttributes, ReactNode} from 'react'
import {InfoBanner, type InfoBannerTone} from '../molecules/InfoBanner'
import {RouteStateIcon, type RouteStateTone} from '../internal/route-state'
import type {Action} from '../lib/actions'
import {cn} from '../lib/cn'
import type {IconComponent} from '../lib/variants'
import {ActionButton} from '../atoms/ActionButton'
import {Logo, type LogoProps} from '../particles/Logo'

/** A notice on the card, e.g. why signing in failed. */
export interface SingleCardNotice {
  /** Default `destructive`. */
  tone?: InfoBannerTone
  title?: string
  text: string
}

export interface SingleCardPageProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  /** The app's logo above the title, at the size the card sets. */
  logo?: Omit<LogoProps, 'size' | 'collapsed'>
  /** The icon of a state above the title, in a tinted tile, e.g. a lock for "no access"; `logo` wins. */
  icon?: IconComponent
  /** Tone of the icon's tile. Default `neutral`. */
  tone?: RouteStateTone
  title: ReactNode
  description?: ReactNode
  /** A notice under the description; an error announces itself. */
  notice?: SingleCardNotice
  /** The card's own content between notice and actions, e.g. a sign-in form. */
  children?: ReactNode
  /** The actions, one under the other at the width of the card. */
  actions?: readonly Action[]
  /** A muted line under the card, e.g. the name and version of the app. */
  footnote?: ReactNode
  /** Width of the card: `sm` (default) 24rem for signing in and states, `md` 28rem for a form with more fields. */
  size?: 'sm' | 'md'
}

const WIDTH = {sm: 'max-w-sm', md: 'max-w-md'} as const

function present(node: ReactNode): boolean {
  return node !== undefined && node !== null && node !== false && node !== ''
}

export function SingleCardPage({logo, icon, tone, title, description, notice, children, actions, footnote, size = 'sm', className, ...rest}: SingleCardPageProps) {
  const visible = actions?.filter(action => !action.hidden) ?? []
  return (
    <main data-slot="single-card-page" className={cn('flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-4 py-10', className)} {...rest}>
      <div data-slot="single-card" className={cn('flex w-full flex-col gap-6 rounded-lg border bg-card p-6 text-card-foreground shadow-card sm:p-8', WIDTH[size])}>
        <div className="flex flex-col items-center gap-3 text-center">
          {logo !== undefined ? <Logo {...logo} size="lg" /> : icon !== undefined ? <RouteStateIcon icon={icon} tone={tone} /> : null}
          <h1 className="heading-2 font-semibold">{title}</h1>
          {present(description) && <p className="body-sm text-muted-foreground">{description}</p>}
        </div>
        {notice !== undefined && (
          <InfoBanner tone={notice.tone ?? 'destructive'} title={notice.title} role={(notice.tone ?? 'destructive') === 'destructive' ? 'alert' : 'status'}>
            {notice.text}
          </InfoBanner>
        )}
        {present(children) && <div data-slot="single-card-content">{children}</div>}
        {visible.length > 0 && (
          <div data-slot="single-card-actions" className="flex flex-col gap-2">
            {visible.map(action => (
              <ActionButton key={action.id} action={action} size="lg" variant={action.primary === true ? 'solid' : 'outline'} className="w-full" />
            ))}
          </div>
        )}
      </div>
      {present(footnote) && <p className="caption text-center text-muted-foreground">{footnote}</p>}
    </main>
  )
}
