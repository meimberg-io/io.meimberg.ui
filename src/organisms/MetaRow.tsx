'use client'

// MetaRow — the facts of a record in one row (E-08): kind, status, source,
// counts, a date, a person, the mark of an area. It takes descriptions, not
// elements, and gives every entry one height, the 28 px of the chip family,
// one radius and one type, so a badge, a count, a link and a bound field stand
// level. Rows, tiles and flow entries of a list (`meta` of their parts) and the
// heads of pages, records and detail panels render their meta through it.
//
// What an entry says is the app's (R-30); how it stands is the row's.

import type {MouseEvent, ReactNode} from 'react'
import {Avatar} from '../atoms/Avatar'
import {Badge} from '../atoms/Badge'
import {Tag} from '../atoms/Tag'
import {BadgeDot} from '../particles/BadgeDot'
import {useLinkComponent} from '../hooks/link-context'
import {useLabels, useUiLocale, useUiTimeZone} from '../i18n/context'
import {initialsOf} from '../internal/data-table/cell-format'
import {multiSelectInputOf} from '../internal/multi-select-input'
import {optionBadgeOf} from '../internal/role-value'
import {actionLinkTarget} from '../lib/actions'
import {cn} from '../lib/cn'
import {findFieldOption, formatFieldText, isMissingFieldValue} from '../lib/field-format'
import {getFieldTone, getFieldValue, type FieldDefinition, type FieldReference} from '../lib/fields'
import type {IconComponent, Tone} from '../lib/variants'
import type {ContextTint} from '../lib/visual-language'
import type {ActionLinkComponent} from '../atoms/ActionButton'
import {ExternalMark, type ActionMenuLabels} from '../atoms/ActionMenu'
import {RecordField} from '../molecules/RecordField'
import {Count} from '../particles/Count'

/** A fixed width of an entry in a wide row of a list, so the entries of all rows stand in columns. */
export type MetaItemWidth = 'xs' | 'sm' | 'md' | 'lg'

interface MetaItemBase {
  /** Stable key among the entries; default the kind and the position. */
  id?: string
  /**
   * In a wide row of a list: a fixed width (4, 6, 8 or 10 rem), so the entry stands in a column with those of the
   * other rows. Elsewhere, and in a narrow row, the entry is as wide as its content.
   */
  width?: MetaItemWidth
  /** With `width`: the content at the end of its column, e.g. a date. Default `start`. */
  align?: 'start' | 'end'
}

/** Muted text the app formats itself, e.g. a number or a relative date in its own words. */
export interface MetaText extends MetaItemBase {
  kind: 'text'
  text: string
  /** A small icon before the text, at the size of the text. */
  icon?: IconComponent
  /** Colours text and icon, e.g. `destructive` for an overdue date. */
  tone?: Tone
  /** Tooltip, e.g. the full date behind a relative one. */
  title?: string
}

/**
 * The value of a field of the record, formatted and toned as the field says, as a cell of its column reads, e.g. a
 * due date or an amount. A missing value shows `empty`, else nothing. The values of a `multiSelect` with `input: 'tags'`
 * stand as `Tag`s in the tint of their options, as `kind: 'tags'` shows them; the chosen option of a `select` with a
 * `tint` stands after a dot in that tint.
 */
export interface MetaValue extends MetaItemBase {
  kind: 'value'
  /** The definition of any record type; `row` is a record of that type. */
  field: FieldDefinition<never>
  /** The record; the value defaults to the field's value of it, and the field's tone receives it. */
  row?: unknown
  /** The raw value in the notation of the field type. Default: the field's value of `row`. */
  value?: unknown
  icon?: IconComponent
  /** Shown muted while the value is missing, e.g. "Unscheduled". */
  empty?: string
}

/** A badge, e.g. a status, a kind or a tag. */
export interface MetaBadge extends MetaItemBase {
  kind: 'badge'
  label: string
  tone?: Tone
  /** An icon before the label; wins over `dot`. */
  icon?: IconComponent
  /** The dot of the tone before the label, e.g. for a status. */
  dot?: boolean
  /** A border instead of the tinted surface, e.g. for a category beside a status. */
  outline?: boolean
}

/** A number with its icon, e.g. open tasks or members. `label` names it for assistive technology and as a tooltip. */
export interface MetaCount extends MetaItemBase {
  kind: 'count'
  count: number
  label: string
  icon?: IconComponent
  /** Colours the count, e.g. the tone of a priority while it has entries. */
  tone?: Tone
  /** A filled surface in the tone instead of the tinted one, e.g. to set counts with entries off from empty ones. */
  solid?: boolean
}

/** The default number of tags of a `tags` entry shown before "+n". */
export const META_TAGS_MAX = 3

/**
 * Keywords as `Tag`s, for data without a field, e.g. the labels of a record from an interface. The tags stand in one
 * line at the height of the row; those beyond `max` are counted as "+n", named in its tooltip.
 */
export interface MetaTags extends MetaItemBase {
  kind: 'tags'
  tags: readonly {label: string; tint?: ContextTint}[]
  /** The most tags shown; the rest read "+n". Default `META_TAGS_MAX`. */
  max?: number
}

/** A link to another place, e.g. the source of a record; through the link component of the providers. */
export interface MetaLink extends MetaItemBase {
  kind: 'link'
  label: string
  href: string
  icon?: IconComponent
  /** The target lies outside the app and opens in a new tab; a mark and the words "opens in a new tab" say so. */
  external?: boolean
}

/** A person or another record with its picture, the initials without one. */
export interface MetaPerson extends MetaItemBase {
  kind: 'person'
  person: FieldReference
  /** Only the picture; the name is its tooltip and accessible name. Default false. */
  pictureOnly?: boolean
}

/** The mark of an area or kind: its icon on a square in its tone; `label` names it. */
export interface MetaMark extends MetaItemBase {
  kind: 'mark'
  label: string
  icon: IconComponent
  tone?: Tone
}

/**
 * Where a record comes from, e.g. the ticket or the mail it was created from: the glyph of its kind, its name and,
 * in monospace, the number it has there. A chip of the quiet surface of the read-only chips.
 */
export interface MetaOrigin extends MetaItemBase {
  kind: 'origin'
  /** The kind of source, e.g. "Tickets" or "Mail". */
  label: string
  icon: IconComponent
  /** The number of the source, e.g. `T-1042`. */
  reference?: string
}

/**
 * A field of the surrounding form as a chip of the chip family, editable where its definition allows, e.g. the status
 * of a row of a list with `rowForm` or of a record page. Outside a form it throws, as `RecordField` does.
 */
export interface MetaField extends MetaItemBase {
  kind: 'field'
  /** Id of the field in the form's definitions. */
  name: string
  /** Reads even where the definition makes it editable. */
  readOnly?: boolean
  /**
   * `chip` (default): a chip that opens the field's input. `control`: the input stands open without its visible
   * label, which stays its accessible name, e.g. a slider or the dots of a rating; it fits the height of the row and
   * is as wide as `width` says (default `lg`) wherever it stands.
   */
  presentation?: 'chip' | 'control'
}

/** One entry of a meta row. */
export type MetaItem = MetaText | MetaValue | MetaTags | MetaBadge | MetaCount | MetaLink | MetaPerson | MetaMark | MetaOrigin | MetaField

export interface MetaRowProps {
  items: readonly (MetaItem | false | null | undefined)[] | undefined
  /** Renders `link` entries; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  className?: string
}

const WIDTH: Record<MetaItemWidth, string> = {
  xs: '@md/entry:w-16 @md/entry:shrink-0',
  sm: '@md/entry:w-24 @md/entry:shrink-0',
  md: '@md/entry:w-32 @md/entry:shrink-0',
  lg: '@md/entry:w-40 @md/entry:shrink-0',
}

/** The width of an open input, wherever the row stands. */
const CONTROL_WIDTH: Record<MetaItemWidth, string> = {xs: 'w-16', sm: 'w-24', md: 'w-32', lg: 'w-40'}

const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-muted-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
}

/** The box every entry stands in, the content centred. */
const ITEM = 'inline-flex min-w-0 max-w-full items-center gap-1 [&_svg]:size-3 [&_svg]:shrink-0'

/** The height of every entry: that of the chip family, or that of the line of text around it. */
const HEIGHT = {chip: 'h-7', line: ''} as const

/** A badge of the row: the radius and padding of a chip, at the height of the row. */
const BADGE = {chip: 'h-7 rounded-md px-2', line: 'rounded-md'} as const

export type MetaHeight = keyof typeof HEIGHT

const DEFAULT_EXTERNAL_LABELS: Pick<ActionMenuLabels, 'opensInNewTab'> = {opensInNewTab: 'opens in a new tab'}

/** The entries that are shown: `false`, `null` and `undefined` leave a place out, as a condition in the list does. */
export function shownMetaItems(items: MetaRowProps['items']): MetaItem[] {
  return (items ?? []).filter((item): item is MetaItem => item !== false && item !== null && item !== undefined)
}

/** A row of meta entries, wrapping as a whole entry at a time. */
export function MetaRow({items, linkComponent, className}: MetaRowProps) {
  const shown = shownMetaItems(items)
  if (shown.length === 0) return null
  return (
    <div data-slot="meta-row" className={cn('caption flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground', className)}>
      <MetaItems items={shown} linkComponent={linkComponent} />
    </div>
  )
}

export interface MetaItemsProps extends Omit<MetaRowProps, 'className'> {
  /** The entries stand in a row of a list, whose wide form gives `width` its columns. */
  columns?: boolean
  /** `chip` (default): every entry 28 px high. `line`: the height of the text around, e.g. in a pill of a flow. */
  height?: MetaHeight
}

/** The entries without a frame, for a container that lays them out itself, e.g. the meta of a row or a tile. */
export function MetaItems({items, linkComponent, columns = false, height = 'chip'}: MetaItemsProps) {
  return (
    <>
      {shownMetaItems(items).map((item, index) => (
        <span
          key={item.id ?? `${item.kind}-${index}`}
          data-slot="meta-item"
          data-kind={item.kind}
          className={cn(
            ITEM,
            HEIGHT[height],
            isOpenControl(item) ? cn('shrink-0', CONTROL_WIDTH[item.width ?? 'lg']) : columns && item.width !== undefined && WIDTH[item.width],
            columns && item.align === 'end' && '@md/entry:justify-end',
          )}
        >
          <MetaEntry item={item} linkComponent={linkComponent} height={height} />
        </span>
      ))}
    </>
  )
}

function MetaEntry({item, linkComponent, height}: {item: MetaItem; linkComponent?: ActionLinkComponent; height: MetaHeight}): ReactNode {
  switch (item.kind) {
    case 'text':
      return <MetaTextView icon={item.icon} tone={item.tone} title={item.title} text={item.text} />
    case 'value':
      return <MetaValueView item={item} />
    case 'tags':
      return <MetaTagsView tags={item.tags} max={item.max} />
    case 'badge': {
      const Icon = item.icon
      return (
        <Badge
          tone={item.tone}
          variant={item.outline === true ? 'outline' : 'soft'}
          shape="rounded"
          leading={Icon !== undefined ? <Icon aria-hidden /> : item.dot === true ? <BadgeDot /> : undefined}
          className={cn(BADGE[height], 'font-medium')}
        >
          {item.label}
        </Badge>
      )
    }
    case 'count': {
      const Icon = item.icon
      return (
        <Badge
          tone={item.tone}
          variant={item.solid === true ? 'solid' : 'plain'}
          shape="rounded"
          title={item.label}
          leading={Icon === undefined ? undefined : <Icon aria-hidden />}
          className={cn('gap-1 rounded-md', height === 'chip' && 'h-7', item.solid === true && 'px-1.5')}
        >
          <span className="sr-only">{`${item.label}: `}</span>
          <Count value={item.count} tone="inherit" />
        </Badge>
      )
    }
    case 'link':
      return <MetaLinkView item={item} linkComponent={linkComponent} />
    case 'person':
      return (
        <span className="inline-flex min-w-0 items-center gap-1.5 text-foreground" title={item.pictureOnly === true ? item.person.label : undefined}>
          <Avatar size="xs" shape="circle" src={item.person.imageUrl} initials={initialsOf(item.person.label)} colorSeed={item.person.id} decorative />
          <span className={item.pictureOnly === true ? 'sr-only' : 'truncate'}>{item.person.label}</span>
        </span>
      )
    case 'mark': {
      const Icon = item.icon
      return (
        <Badge tone={item.tone} shape="rounded" iconOnly leading={<Icon aria-hidden className="size-3.5!" />} className={cn('justify-center p-0', height === 'chip' ? 'size-7' : 'size-5')}>
          {item.label}
        </Badge>
      )
    }
    case 'origin': {
      const Icon = item.icon
      return (
        <span className={cn('inline-flex min-w-0 items-center gap-1.5 rounded-md bg-muted px-2 font-medium text-secondary-foreground', BADGE[height])}>
          <Icon aria-hidden />
          <span className="truncate">{item.label}</span>
          {item.reference !== undefined && (
            <>
              <span aria-hidden className="text-muted-foreground">
                ·
              </span>
              <span className="font-mono text-[11px] font-normal">{item.reference}</span>
            </>
          )}
        </span>
      )
    }
    case 'field':
      return item.presentation === 'control' ? (
        <RecordField name={item.name} presentation="control" labelHidden readOnly={item.readOnly} className="w-full" />
      ) : (
        <RecordField name={item.name} appearance="chip" readOnly={item.readOnly} />
      )
  }
}

function isOpenControl(item: MetaItem): item is MetaField {
  return item.kind === 'field' && item.presentation === 'control'
}

function MetaTextView({icon: Icon, leading, tone, title, text}: {icon?: IconComponent; leading?: ReactNode; tone?: Tone; title?: string; text: string}) {
  return (
    <span title={title} className={cn('inline-flex min-w-0 items-center gap-1 tabular-nums', tone !== undefined && TONE_TEXT[tone])}>
      {Icon !== undefined ? <Icon aria-hidden /> : leading}
      <span className="truncate">{text}</span>
    </span>
  )
}

function MetaTagsView({tags, max = META_TAGS_MAX}: {tags: MetaTags['tags']; max?: number}) {
  if (tags.length === 0) return null
  const shown = tags.slice(0, Math.max(max, 0))
  const rest = tags.slice(shown.length)
  return (
    <span data-slot="meta-tags" className="inline-flex min-w-0 items-center gap-1">
      {shown.map((tag, index) => (
        <Tag key={`${tag.label}-${index}`} label={tag.label} tint={tag.tint} className="min-w-0 shrink" />
      ))}
      {rest.length > 0 && <Count sign value={rest.length} title={rest.map(tag => tag.label).join(', ')} />}
    </span>
  )
}

function MetaValueView({item}: {item: MetaValue}) {
  const locale = useUiLocale()
  const timeZone = useUiTimeZone()
  // The definition and the record are of one type the entry does not name.
  const field = item.field as FieldDefinition<unknown>
  const {row} = item
  const raw = item.value !== undefined || row === undefined ? item.value : getFieldValue(field, row)
  if (isMissingFieldValue(raw)) return item.empty === undefined ? null : <MetaTextView icon={item.icon} text={item.empty} />
  if (field.type === 'multiSelect' && multiSelectInputOf(field) === 'tags' && Array.isArray(raw)) {
    const tags = raw.map(entry => {
      const option = findFieldOption(field, entry)
      return {label: option?.label ?? String(entry), tint: option?.tint}
    })
    return <MetaTagsView tags={tags} />
  }
  if (field.type === 'select' && item.icon === undefined) {
    const option = findFieldOption(field, raw)
    if (option?.tint !== undefined) {
      return (
        <MetaTextView
          icon={undefined}
          leading={optionBadgeOf(option).leading}
          tone={getFieldTone(field, raw, row)}
          text={formatFieldText(field, raw, {locale, timeZone})}
        />
      )
    }
  }
  return <MetaTextView icon={item.icon} tone={getFieldTone(field, raw, row)} text={formatFieldText(field, raw, {locale, timeZone})} />
}

function MetaLinkView({item, linkComponent}: {item: MetaLink; linkComponent?: ActionLinkComponent}) {
  return <MetaLinkAnchor item={item} Link={useLinkComponent(linkComponent)} />
}

function MetaLinkAnchor({item, Link}: {item: MetaLink; Link: ActionLinkComponent}) {
  const external = useLabels('actionMenu', DEFAULT_EXTERNAL_LABELS)
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      {...actionLinkTarget(item)}
      // A link in a row that opens as a whole stays a link of its own: above the row's link, without opening the row.
      onClick={(event: MouseEvent<HTMLAnchorElement>) => event.stopPropagation()}
      className="relative z-1 inline-flex min-w-0 items-center gap-1 rounded-sm text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      {Icon !== undefined && <Icon aria-hidden />}
      <span className="truncate">{item.label}</span>
      {item.external === true && <ExternalMark label={external.opensInNewTab} />}
    </Link>
  )
}
