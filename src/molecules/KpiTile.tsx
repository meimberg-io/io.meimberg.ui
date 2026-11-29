'use client'

// KpiTile — a single KPI with optional sparkline, delta and icon chip.
//
// API notes:
//   • `value: string | number` — strings for pre-formatted values
//     (e.g. `'12h'`, `'87 %'`). With `field` the value is raw and the field
//     gives label, format and tone, as a column of the list does; a
//     `percent` field with `display: 'bar'` adds its bar under the value.
//   • `sparklineValues` and `delta` are optional and independent.
//   • `icon` (component reference, rendered at 12 px) sits in a 20px tone chip
//     top-left; `accent` is a free ReactNode slot in the same chip and wins
//     over `icon`.
//   • No test ids are wired: `data-*`/`aria-*` pass through to the root; the
//     delta row carries `data-slot="delta"`.
//   • `tone` colours the value, sparkline, delta and chip semantically; with
//     `accentBar` it also colours a thin bar on the leading edge.
//   • `children` is the app's own passive content under value and delta, e.g.
//     a segmented bar. A bound tile is one button: no controls in there.
//   • `variant` replaces separate emphasis/muted booleans (mutually exclusive).
//   • The delta's comparison text (`labels.comparison`) names the reference
//     period; the component itself has no notion of which period that is.
//   • `filter` binds the tile to the collection of the surrounding
//     `CollectionProvider` (R-06): the tile is a toggle for that filter value
//     and shows whether it is set. Without `value` the tile means "all": it is
//     pressed while the field carries no filter, and a click clears the
//     field's filter. It keeps no state of its own; outside of a provider the
//     prop has no effect.
//   • `href` makes the whole tile a link instead, through the link component
//     of the providers, with the hover and focus of a tile of a list. A tile
//     either filters or leads somewhere, never both.

import type {AnchorHTMLAttributes, HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode} from 'react'
import {useOptionalCollectionContext} from '../hooks/collection-context'
import {useLinkComponent} from '../hooks/link-context'
import {filterWriter} from '../internal/collection/filters'
import {TILE_INTERACTIVE} from '../internal/tile-link'
import {PercentBar} from '../particles/PercentBar'
import {Sparkline} from '../particles/Sparkline'
import {ArrowDown, ArrowRight, ArrowUp} from '../particles/icons'
import {cn} from '../lib/cn'
import {formatFieldText} from '../lib/field-format'
import {getFieldTone, getFieldValue, percentDisplayOf, type FieldDefinition} from '../lib/fields'
import type {IconComponent, Tone} from '../lib/variants'
import {useLabels, useUiLocale} from '../i18n/context'
import type {ActionLinkComponent} from '../atoms/ActionButton'

export type KpiTone = Tone
export type KpiVariant = 'default' | 'emphasis' | 'muted'

export interface KpiDelta {
  /** Signed delta (positive/negative/0). */
  value: number
  direction: 'up' | 'down' | 'flat'
  /**
   * True if the change is an improvement — drives the colour.
   * Default: `direction === 'up'`. Set explicitly when "less" is good
   * (`isPositive: true` with `direction: 'down'`).
   */
  isPositive?: boolean
}

/** A filter value of the surrounding collection the tile toggles, or with no value every value of the field. */
export interface KpiTileFilter {
  /** Id of the field. */
  field: string
  /**
   * The value in the notation of the field type: an option value, a reference id, `true` or `false`. Without it the
   * tile stands for all: pressed while the field carries no filter, a click clears the field's filter.
   */
  value?: string
}

export interface KpiTileLabels {
  /** Reference text after the delta, e.g. "vs. previous period". */
  comparison: string
}

const defaultLabels: KpiTileLabels = {
  comparison: 'vs. previous period',
}

interface KpiTileBaseProps extends HTMLAttributes<HTMLDivElement> {
  sublabel?: string
  /** Sparkline values, ideally ≤14. Fewer than 2 values or `undefined` → no sparkline. */
  sparklineValues?: number[]
  delta?: KpiDelta
  /** Colours the value, sparkline, delta and chip. With `field` the default is the field's tone of the value. */
  tone?: KpiTone
  /** Icon — rendered at 12 px in a 20px tone chip top-left. */
  icon?: IconComponent
  /** Free-form ReactNode slot in the tone chip top-left — overrides `icon`. */
  accent?: ReactNode
  variant?: KpiVariant
  /** Thin bar in the tone colour on the leading edge. Default `false`. */
  accentBar?: boolean
  /** The app's own passive content under value and delta, e.g. a segmented bar. */
  children?: ReactNode
  labels?: Partial<KpiTileLabels>
}

/** What the whole tile does: toggle a filter of the surrounding collection, lead to another page, or nothing. */
export type KpiTileTarget =
  | {
      /** Makes the tile a toggle for this filter value of the surrounding collection. */
      filter?: KpiTileFilter
      href?: undefined
      linkComponent?: undefined
    }
  | {
      /**
       * Makes the whole tile a link to this address, e.g. from an overview to the list the figure counts. The value
       * and the label name the link.
       */
      href: string
      /** Renders the link; default the link component of `UiProviders`, else a plain anchor. */
      linkComponent?: ActionLinkComponent
      filter?: undefined
    }

/** A tile whose value the app formats itself. */
export interface KpiTileValueProps extends KpiTileBaseProps {
  label: string
  value: string | number
  field?: undefined
  row?: never
}

/**
 * A tile of one figure with its field definition: the label, the format (`duration`, `currency`, `percent`,
 * `number` and every other type, as `formatFieldText` writes it) and the tone (`getFieldTone`) come from `field`.
 */
export interface KpiTileFieldProps<Row> extends KpiTileBaseProps {
  field: FieldDefinition<Row>
  /** The record the figure belongs to; `value` defaults to the field's value of it, and a `tone` function receives it. */
  row?: Row
  /** The raw value in the unit of the field, e.g. minutes for `duration`. Default: the field's value of `row`. */
  value?: unknown
  /** Default: the field's label. */
  label?: string
}

export type KpiTileProps<Row = unknown> = (KpiTileValueProps | KpiTileFieldProps<Row>) & KpiTileTarget

const TONE_TEXT: Record<KpiTone, string> = {
  neutral: 'text-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
}

const TONE_SPARK: Record<KpiTone, string> = {
  neutral: 'text-muted-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
}

const TONE_CHIP: Record<KpiTone, string> = {
  neutral: 'bg-muted text-foreground',
  primary: 'bg-primary/15 text-primary-text',
  success: 'bg-success/15 text-success-text',
  warning: 'bg-warning/15 text-warning-text',
  info: 'bg-info/15 text-info-text',
  destructive: 'bg-destructive/15 text-destructive-text',
}

const TONE_BAR: Record<KpiTone, string> = {
  neutral: 'bg-muted-foreground/40',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  destructive: 'bg-destructive',
}

export function KpiTile<Row = unknown>(props: KpiTileProps<Row>) {
  const locale = useUiLocale()
  const {field, row, value, label, tone, linkComponent, ...rest} = props
  const Link = useLinkComponent(linkComponent)
  if (field === undefined) return <KpiTileView {...rest} Link={Link} label={label} text={value} tone={tone ?? 'neutral'} />
  const raw = value !== undefined || row === undefined ? value : getFieldValue(field, row)
  const shown = tone ?? getFieldTone(field, raw, row)
  const share =
    field.type === 'percent' && percentDisplayOf(field) === 'bar' && typeof raw === 'number' && !Number.isNaN(raw)
      ? (field.basis ?? 'fraction') === 'fraction'
        ? raw
        : raw / 100
      : null
  return (
    <KpiTileView
      {...rest}
      Link={Link}
      label={label ?? field.label}
      text={formatFieldText(field, raw, {locale})}
      tone={shown ?? 'neutral'}
      bar={share === null ? undefined : <PercentBar data-slot="bar" share={share} tone={shown} />}
    />
  )
}

interface KpiTileViewProps extends Omit<KpiTileBaseProps, 'tone'> {
  filter?: KpiTileFilter
  href?: string
  /** The link component `href` renders through, resolved from the props and the providers. */
  Link: ActionLinkComponent
  label: string
  text: string | number
  tone: KpiTone
  /** The bar of a percent field shown as a bar; passive, the value above names it. */
  bar?: ReactNode
}

function KpiTileView({
  label,
  text,
  sublabel,
  sparklineValues,
  delta,
  tone,
  icon: IconCmp,
  accent,
  variant = 'default',
  accentBar = false,
  children,
  bar,
  filter,
  href,
  Link,
  className,
  labels,
  onClick,
  onKeyDown,
  ...rest
}: KpiTileViewProps) {
  const l = useLabels('kpiTile', defaultLabels, labels)
  const collection = useOptionalCollectionContext()
  const filterField = filter === undefined ? undefined : collection?.fields.find(field => field.id === filter.field)
  const bound = href === undefined && collection !== null && filter !== undefined && filterField !== undefined
  // A boolean field carries one value under `is`; every other field a set of values under `in`.
  const operator = filterField?.type === 'boolean' ? 'is' : 'in'
  const condition = bound ? collection.state.filters.find(entry => entry.field === filter.field && entry.operator === operator) : undefined
  const value = filter?.value
  const pressed =
    bound &&
    (value === undefined
      ? !collection.state.filters.some(entry => entry.field === filter.field)
      : condition !== undefined && condition.values.includes(value))

  const toggle = () => {
    if (!bound) return
    const writer = filterWriter(collection)
    if (value === undefined) writer.setField(filter.field, [])
    else if (operator === 'in') writer.toggle(filter.field, value, 'in')
    else if (pressed && condition !== undefined) writer.remove(condition)
    else writer.put({field: filter.field, operator, values: [value]})
  }
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event)
    if (!event.defaultPrevented) toggle()
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggle()
    }
  }
  const chip = accent ?? (IconCmp ? <IconCmp className="size-3" /> : null)
  const isMuted = variant === 'muted'
  const isEmphasis = variant === 'emphasis'
  const showSpark =
    !isMuted && sparklineValues !== undefined && sparklineValues.length >= 2
  const rootClass = cn(
    '@container/kpi rounded-lg border border-border bg-card p-4 flex flex-col gap-2',
    isEmphasis && 'ring-1 ring-success/30',
    accentBar && 'relative overflow-hidden',
    (bound || href !== undefined) && TILE_INTERACTIVE,
    bound && 'text-left aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary',
    href !== undefined && 'text-inherit no-underline',
    className,
  )
  const content = (
    <>
      {accentBar && <span aria-hidden data-slot="accent-bar" className={cn('absolute inset-y-0 left-0 w-1', TONE_BAR[tone])} />}
      <div className="flex items-start justify-between gap-2">
        {/* The label takes the width it needs first; the sparkline takes what is left, down to its least width. */}
        <div className="flex items-start gap-2 min-w-0">
          {chip && (
            <span
              aria-hidden
              className={cn(
                'inline-flex items-center justify-center rounded-md shrink-0 size-5',
                TONE_CHIP[tone],
              )}
            >
              {chip}
            </span>
          )}
          <div
            className="text-xs font-medium uppercase tracking-wide text-muted-foreground line-clamp-2 break-words"
            title={label}
          >
            {label}
          </div>
        </div>
        {showSpark && (
          // Shrinks to 40 px before the label wraps; a tile too narrow for both drops it.
          <div data-slot="sparkline" className="flex min-w-10 max-w-[70px] flex-1 basis-0 justify-end @max-[8rem]/kpi:hidden">
            <Sparkline
              values={sparklineValues!}
              width={70}
              height={28}
              className={cn('h-7 w-full', TONE_SPARK[tone])}
            />
          </div>
        )}
      </div>
      {/* A sublabel that does not fit beside the value wraps below it and keeps its whole text. */}
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span
          data-slot="value"
          className={cn(
            'text-3xl font-semibold tabular-nums leading-none',
            isMuted ? 'text-muted-foreground' : TONE_TEXT[tone],
          )}
        >
          {text}
        </span>
        {sublabel && (
          <span data-slot="sublabel" className="min-w-0 text-sm text-muted-foreground break-words">{sublabel}</span>
        )}
      </div>
      {bar}
      {delta && <DeltaRow delta={delta} tone={tone} comparison={l.comparison} />}
      {children != null && <div data-slot="content">{children}</div>}
    </>
  )
  if (href !== undefined) {
    return (
      <Link
        href={href}
        data-tone={tone}
        data-variant={variant}
        className={rootClass}
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
        onClick={onClick as AnchorHTMLAttributes<HTMLAnchorElement>['onClick']}
        onKeyDown={onKeyDown as AnchorHTMLAttributes<HTMLAnchorElement>['onKeyDown']}
      >
        {content}
      </Link>
    )
  }
  return (
    <div
      data-tone={tone}
      data-variant={variant}
      className={rootClass}
      {...rest}
      {...(bound
        ? {role: 'button', tabIndex: 0, 'aria-pressed': pressed, onClick: handleClick, onKeyDown: handleKeyDown}
        : {onClick, onKeyDown})}
    >
      {content}
    </div>
  )
}

function DeltaRow({
  delta,
  tone,
  comparison,
}: {
  delta: KpiDelta
  tone: KpiTone
  comparison: string
}) {
  if (delta.direction === 'flat' && delta.value === 0) {
    return (
      <div
        className="text-xs text-muted-foreground tabular-nums"
        data-slot="delta"
      >
        — {comparison}
      </div>
    )
  }
  const Arrow =
    delta.direction === 'up' ? ArrowUp : delta.direction === 'down' ? ArrowDown : ArrowRight
  const isPositive = delta.isPositive ?? delta.direction === 'up'
  const colorClass = isPositive
    ? 'text-success-text'
    : delta.direction === 'flat'
    ? 'text-muted-foreground'
    : 'text-destructive-text'
  // A tile with a tone keeps that tone instead of the delta heuristic — the
  // arrow still communicates up/down.
  const visualClass = tone === 'neutral' ? colorClass : TONE_TEXT[tone]
  const sign = delta.value > 0 ? '+' : ''
  return (
    <div
      className={cn('flex items-center gap-1 text-xs tabular-nums', visualClass)}
      data-slot="delta"
    >
      <Arrow className="size-3" />
      <span>
        {sign}
        {delta.value}
      </span>
      <span className="text-muted-foreground">{comparison}</span>
    </div>
  )
}
