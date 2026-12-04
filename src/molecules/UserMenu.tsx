'use client'

// User menu — avatar trigger with a popover (name/email + menu).
//
// Identity (name/email/avatarUrl) and menu links come in as props, the
// sign-out action as `footer` slot (auth stays with the consumer — the
// package knows nothing about auth). Initials are derived from the name.
// Links render through the link component of `UiProviders` or the
// `linkComponent` slot (default `<a>`). Items are either links (`href`) or
// actions (`onSelect`, optionally `tone="destructive"`); activating any item
// closes the popover.
//
// `placement` picks the form: `sidebar` fills the sidebar footer and opens to
// the side, `header` is a compact trigger for the end of the top bar that opens
// downward.
//
// The accessible name of the trigger is its content: the user's name (and the
// email where it shows) followed by the `trigger` label. It therefore contains
// the visible text; the avatar is decorative there.

import {useState, type ComponentType, type ReactNode} from 'react'
import {Avatar} from '../atoms/Avatar'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'
import {Separator} from '../ui/separator'
import {useLabels} from '../i18n/context'
import {useLinkComponent} from '../hooks/link-context'
import {cn} from '../lib/cn'
import type {IconComponent} from '../lib/variants'

export type UserMenuItem =
  | {label: string; icon?: IconComponent; href: string; onSelect?: undefined; tone?: undefined}
  | {label: string; icon?: IconComponent; onSelect: () => void; tone?: 'neutral' | 'destructive'; href?: undefined}

export type UserMenuLinkComponent = ComponentType<{
  href: string
  onClick?: () => void
  className?: string
  children: ReactNode
}>

export type UserMenuPlacement = 'sidebar' | 'header'

export interface UserMenuLabels {
  /** Part of the trigger's accessible name, after the user's name. */
  trigger: string
}

const defaultLabels: UserMenuLabels = {
  trigger: 'User menu',
}

export interface UserMenuProps {
  name: string
  email: string
  avatarUrl?: string | null
  /**
   * Where the menu sits. `sidebar` (default): full width, sidebar colours, name
   * and email, menu to the side. `header`: compact, page colours, the name
   * from `md` up, menu downward and aligned to the end.
   */
  placement?: UserMenuPlacement
  /** Avatar only: no name (and email) in the trigger, as in the collapsed sidebar. */
  collapsed?: boolean
  items?: UserMenuItem[]
  /** Link renderer, e.g. `next/link`. Default: the link component of `UiProviders`, else `<a>`. */
  linkComponent?: UserMenuLinkComponent
  onNavigate?: () => void
  /** Footer in the popover (e.g. a sign-out `<form action={signOut}>`). */
  footer?: ReactNode
  /** Extra classes for the trigger button. */
  className?: string
  labels?: Partial<UserMenuLabels>
}

const ITEM_CLS =
  'flex w-full items-center gap-2 rounded-sm px-2 py-2 body text-left cursor-pointer focus-visible:outline-none'
const ITEM_TONE_CLS = {
  neutral: 'hover:bg-surface-hover focus-visible:bg-surface-hover',
  destructive: 'tint-destructive text-destructive-text hover:state-soft focus-visible:state-soft',
} as const

const TRIGGER_CLS: Record<UserMenuPlacement, string> = {
  sidebar: 'flex w-full items-center gap-3 rounded-md px-2 py-2 hover:bg-sidebar-accent',
  header: 'inline-flex h-7.5 shrink-0 items-center gap-2 rounded-md px-1.5 hover:bg-surface-hover data-[state=open]:bg-surface-hover',
}

function initials(name: string, fallback: string): string {
  const source = (name.trim().length > 0 ? name : fallback).trim()
  if (!source) return '·'
  return source
    .split(/\s+/)
    .map(part => part[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function UserMenu({
  name,
  email,
  avatarUrl,
  placement = 'sidebar',
  collapsed = false,
  items = [],
  linkComponent,
  onNavigate,
  footer,
  className,
  labels,
}: UserMenuProps) {
  const Link = useLinkComponent(linkComponent)
  const l = useLabels('userMenu', defaultLabels, labels)
  const [open, setOpen] = useState(false)
  const label = name.trim().length > 0 ? name : email
  const initialsLabel = initials(name, email)

  const inHeader = placement === 'header'

  const avatar = (size: 'sm' | 'md' | 'lg') => (
    <Avatar src={avatarUrl} initials={initialsLabel} label={label} size={size} shape="circle" tone="primary" showTitle={false} />
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        data-placement={placement}
        className={cn(
          'transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          TRIGGER_CLS[placement],
          className,
        )}
      >
        <span aria-hidden className="inline-flex shrink-0">
          {avatar(inHeader ? 'sm' : 'md')}
        </span>
        {collapsed ? (
          <span className="sr-only">{label}</span>
        ) : inHeader ? (
          <span className="body-sm max-w-40 truncate font-medium text-foreground max-md:sr-only">{label}</span>
        ) : (
          <span className="min-w-0 flex-1 text-left">
            <span className="body block truncate font-medium text-sidebar-accent-foreground">{label}</span>{' '}
            <span className="caption block truncate text-muted-foreground">{email}</span>
          </span>
        )}{' '}
        <span className="sr-only">{l.trigger}</span>
      </PopoverTrigger>
      <PopoverContent side={inHeader ? 'bottom' : 'right'} align="end" sideOffset={8} className="w-64 p-0">
        <div className="flex items-center gap-3 p-3">
          {avatar('lg')}
          <div className="min-w-0">
            <p className="body font-semibold truncate">{label}</p>
            <p className="caption text-muted-foreground truncate">{email}</p>
          </div>
        </div>
        {(items.length > 0 || footer) && <Separator />}
        <div className="flex flex-col p-1">
          {items.map((item, i) => {
            const ItemIcon = item.icon
            const content = (
              <>
                {ItemIcon ? <ItemIcon className="size-4 shrink-0" /> : null}
                {item.label}
              </>
            )
            if (item.href !== undefined) {
              return (
                <Link
                  key={`${i}-${item.href}`}
                  href={item.href}
                  onClick={() => {
                    setOpen(false)
                    onNavigate?.()
                  }}
                  className={cn(ITEM_CLS, ITEM_TONE_CLS.neutral)}
                >
                  {content}
                </Link>
              )
            }
            const {onSelect} = item
            return (
              <button
                key={`${i}-${item.label}`}
                type="button"
                onClick={() => {
                  setOpen(false)
                  onSelect()
                }}
                className={cn(ITEM_CLS, ITEM_TONE_CLS[item.tone ?? 'neutral'])}
              >
                {content}
              </button>
            )
          })}
          {items.length > 0 && footer ? <Separator className="my-1" /> : null}
          {footer}
        </div>
      </PopoverContent>
    </Popover>
  )
}
