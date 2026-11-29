'use client'

// SelectableTile — a small horizontal card: a glyph slab on the left, label
// and an optional second line on the right. Active: primary border, a 3 px
// glow and a check mark.
//
// Generic over the `glyph` slot: the caller fills the slab with an icon, a
// logo or initials. `description` is the second line, muted and cut off with
// an ellipsis, e.g. what is open in an area; it is part of the tile's name.
//
// With `href` the tile is a link instead of a toggle, e.g. a switcher between
// areas that are pages of their own: `active` marks the current one with
// `aria-current="page"`. The link comes from the providers.

import type {AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode} from 'react'
import {useLinkComponent} from '../hooks/link-context'
import {Check} from '../particles/icons'
import {cn} from '../lib/cn'
import type {ActionLinkComponent} from './ActionButton'

interface SelectableTileBaseProps {
  /** Label right of the glyph. */
  label: ReactNode
  /** A second line under the label, muted, e.g. "3 undertakings · 12 open". */
  description?: ReactNode
  /** Content of the glyph slab (50 px wide, full height, without border). */
  glyph: ReactNode
  /** Background of the glyph slab, e.g. a brand colour; any CSS colour. Default transparent. */
  glyphBackground?: string
  /** Text colour inside the glyph slab. Default: inherited. */
  glyphColor?: string
  active: boolean
  disabled?: boolean
  className?: string
}

/** A toggle: `active` is pressed, a click calls `onClick`. */
export interface SelectableTileButtonProps
  extends SelectableTileBaseProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'disabled' | 'className'> {
  onClick: () => void
  href?: undefined
  linkComponent?: undefined
}

/** A link: `active` marks the current page. */
export interface SelectableTileLinkProps
  extends SelectableTileBaseProps,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'href' | 'className'> {
  href: string
  /** Renders the link; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  onClick?: AnchorHTMLAttributes<HTMLAnchorElement>['onClick']
}

export type SelectableTileProps = SelectableTileButtonProps | SelectableTileLinkProps

// `group` with `group-data-[on=true]:` styles label and check mark from the active state of the tile.
const ROOT_CLASS =
  'group relative flex min-h-[52px] cursor-pointer items-stretch overflow-hidden rounded-[calc(var(--radius)+2px)] border-[1.5px] border-border bg-card text-left text-inherit no-underline outline-none transition-[border-color,box-shadow,background-color] hover:border-muted-foreground/40 hover:shadow-[0_4px_12px_-6px_color-mix(in_srgb,var(--foreground)_10%,transparent)] focus-visible:ring-2 focus-visible:ring-ring data-[on=true]:border-primary data-[on=true]:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_10%,transparent),0_4px_12px_-6px_color-mix(in_srgb,var(--primary)_20%,transparent)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-55'

export function SelectableTile({linkComponent, ...props}: SelectableTileProps) {
  return <SelectableTileView {...props} Link={useLinkComponent(linkComponent)} />
}

type SelectableTileViewProps = Omit<SelectableTileButtonProps, 'linkComponent'> | Omit<SelectableTileLinkProps, 'linkComponent'>

function SelectableTileView(props: SelectableTileViewProps & {Link: ActionLinkComponent}) {
  const {label, description, glyph, glyphBackground, glyphColor, active, disabled, className, href, onClick, Link, ...rest} = props
  const content = (
    <>
      <span
        className="flex w-[50px] shrink-0 items-center justify-center border-r border-[color-mix(in_srgb,var(--foreground)_6%,transparent)]"
        style={{
          background: glyphBackground,
          color: glyphColor,
        }}
      >
        {glyph}
      </span>
      {description == null ? (
        <span className="flex min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap px-3 text-[13.5px] font-medium text-foreground [text-overflow:ellipsis] group-data-[on=true]:font-semibold">
          {label}
        </span>
      ) : (
        <span className="flex min-w-0 flex-1 flex-col justify-center px-3 py-1.5">
          <span data-slot="selectable-tile-label" className="truncate text-[13.5px] font-medium text-foreground group-data-[on=true]:font-semibold">
            {label}
          </span>{' '}
          <span data-slot="selectable-tile-description" className="caption truncate text-muted-foreground">
            {description}
          </span>
        </span>
      )}
      <span
        className="-ml-1 mr-2.5 flex size-4 shrink-0 scale-50 items-center justify-center self-center rounded-full bg-primary text-primary-foreground opacity-0 motion-move group-data-[on=true]:scale-100 group-data-[on=true]:opacity-100"
        aria-hidden="true"
      >
        <Check className="size-2.5" strokeWidth={3.5} />
      </span>
    </>
  )
  if (href !== undefined) {
    const anchor = rest as Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>
    const onLinkClick = onClick as AnchorHTMLAttributes<HTMLAnchorElement>['onClick']
    return (
      <Link
        {...anchor}
        href={href}
        aria-current={active ? 'page' : undefined}
        aria-disabled={disabled || undefined}
        data-on={active}
        data-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : anchor.tabIndex}
        onClick={event => {
          if (disabled) event.preventDefault()
          else onLinkClick?.(event)
        }}
        className={cn(ROOT_CLASS, className)}
      >
        {content}
      </Link>
    )
  }
  return (
    <button
      type="button"
      {...(rest as Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>)}
      aria-pressed={active}
      data-on={active}
      data-disabled={disabled || undefined}
      disabled={disabled}
      onClick={onClick as () => void}
      className={cn(ROOT_CLASS, className)}
    >
      {content}
    </button>
  )
}
