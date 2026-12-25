'use client'

// Dashlet — one card of an overview page (ST-06), e.g. "Due today", "Inbox"
// or "Activity" on the dashboard of an area. The card sets every dashlet the
// same (E-08): a head with title, count, description, meta and actions as data,
// "Show all" as a link of its own, then the body, its loading and its empty
// state. What the body shows is the app's (R-30), e.g. a `RowList`, a chart
// or a few figures; a list in a `flush` body runs to the card's edges.

import {useId, type ReactNode} from 'react'
import {useLabels} from '../i18n/context'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import type {IconComponent} from '../lib/variants'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {EmptyState} from '../molecules/EmptyState'
import {MetaRow, type MetaRowProps} from './MetaRow'
import {Count} from '../particles/Count'
import {Card} from '../ui/card'
import {SECTION_CARD_BODY, SECTION_CARD_HEAD, SECTION_CARD_TITLE, SECTION_CARD_TITLE_LINE} from '../internal/section-card'
import {Skeleton} from '../ui/skeleton'

export interface DashletLabels {
  /** The link to the whole list, e.g. "Show all". */
  showAll: string
  /** Announced while the body loads. */
  loading: string
}

const defaultLabels: DashletLabels = {
  showAll: 'Show all',
  loading: 'Loading',
}

/** What a dashlet shows in place of its body while there is nothing to show. */
export interface DashletEmpty {
  title: string
  description: string
  icon?: IconComponent
  /** One way out, e.g. "New task"; it stands as a button under the text. */
  action?: Action
}

export interface DashletProps {
  /** The name of the dashlet; it names its region. */
  title: string
  /** One muted line under the title, e.g. what the dashlet counts. */
  description?: string
  /** How many entries the dashlet stands for, as a count beside the title, e.g. the open tasks of the area. */
  count?: number
  /** Facts under the title as entries of a `MetaRow`, e.g. the time of the last synchronisation. */
  meta?: MetaRowProps['items']
  /**
   * The actions of the dashlet as data, at the end of its head: up to two as small quiet buttons, an icon button with
   * `iconOnly`; the rest in a menu.
   */
  actions?: Action[]
  /** The address of the whole list the dashlet shows a part of; "Show all" stands as a link at the end of the head. */
  allHref?: string
  /** The words of that link, e.g. "All 12 tasks". Default `labels.showAll`. */
  allLabel?: string
  /** The body is loading: it shows placeholder lines, and the region is busy. */
  loading?: boolean
  /** Shown in place of the body while there is nothing to show; pass it only then. */
  empty?: DashletEmpty | false | null
  /** The body runs to the card's edges under a line, e.g. for a list of rows; without it the body keeps the padding. */
  flush?: boolean
  /** Level of the heading. Default 2. */
  headingLevel?: 2 | 3
  /** Renders `href` actions and "Show all"; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  labels?: Partial<DashletLabels>
  /** Placement in the grid of the page, e.g. `lg:col-span-2`. */
  className?: string
  children?: ReactNode
}

/** Actions shown as controls of their own in the head; the rest moves into the menu. */
const MAX_HEAD_ACTIONS = 2

/**
 * The title block fills the head, yet asks for 160 px beside the actions; with less room the actions take the line
 * under it, at the start of the head.
 */
const HEAD_TEXT = 'min-w-0 shrink grow basis-40'

const HEADING_ELEMENT = {2: 'h2', 3: 'h3'} as const

/** A list in a flush body gives up its own frame and runs to the card's edges, under the hairline of the head. */
const FLUSH_BODY = cn(
  '[&_[data-slot=row-list]]:rounded-none [&_[data-slot=row-list]]:border-0 [&_[data-slot=row-list]]:bg-transparent [&_[data-slot=row-list]]:shadow-none',
  '[&_[data-slot=data-table]]:rounded-none [&_[data-slot=data-table]]:border-0 [&_[data-slot=data-table]]:shadow-none',
)

export function Dashlet({
  title,
  description,
  count,
  meta,
  actions,
  allHref,
  allLabel,
  loading = false,
  empty,
  flush = false,
  headingLevel = 2,
  linkComponent,
  labels,
  className,
  children,
}: DashletProps) {
  const l = useLabels('dashlet', defaultLabels, labels)
  const headingId = useId()
  const HeadingTag = HEADING_ELEMENT[headingLevel]
  const shown = visibleActions(actions)
  const showAll: Action | undefined = allHref === undefined ? undefined : {id: 'show-all', label: allLabel ?? l.showAll, href: allHref, link: true}
  const isEmpty = !loading && empty !== undefined && empty !== null && empty !== false

  let body: ReactNode
  if (loading) {
    body = (
      <div data-slot="dashlet-loading" className={cn('flex flex-col gap-3', flush && 'p-4 md:p-4')}>
        <span className="sr-only">{l.loading}</span>
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    )
  } else if (isEmpty) {
    body = (
      <EmptyState
        data-slot="dashlet-empty"
        className={cn('py-6', flush && 'px-4 md:px-4')}
        icon={empty.icon}
        title={empty.title}
        description={empty.description}
        action={empty.action}
        linkComponent={linkComponent}
        titleAs="p"
      />
    )
  } else {
    body = children
  }

  const hasHeadActions = shown.length > 0 || showAll !== undefined

  return (
    <Card
      role="region"
      aria-labelledby={headingId}
      aria-busy={loading || undefined}
      data-slot="dashlet"
      className={cn('flex min-w-0 flex-col overflow-hidden', className)}
    >
      <div data-slot="dashlet-head" className={SECTION_CARD_HEAD}>
        <div className={HEAD_TEXT}>
          <div className={cn('flex min-w-0 items-center gap-2', hasHeadActions && SECTION_CARD_TITLE_LINE)}>
            <HeadingTag id={headingId} data-slot="heading" className={cn(SECTION_CARD_TITLE, 'min-w-0 break-words')}>
              {title}
            </HeadingTag>
            {count !== undefined && (
              <Count value={count} data-slot="dashlet-count" />
            )}
          </div>
          {description !== undefined && <p className="caption mt-0.5 text-muted-foreground">{description}</p>}
          <MetaRow items={meta} linkComponent={linkComponent} className="mt-1" />
        </div>
        {hasHeadActions && (
          <div data-slot="dashlet-actions" className="flex max-w-full shrink-0 flex-wrap items-center gap-1">
            {shown.slice(0, MAX_HEAD_ACTIONS).map(action => (
              <ActionButton key={action.id} action={action} variant="ghost" size="md" linkComponent={linkComponent} />
            ))}
            <ActionMenu actions={shown.slice(MAX_HEAD_ACTIONS)} size="md" linkComponent={linkComponent} />
            {showAll !== undefined && <ActionButton action={showAll} size="md" linkComponent={linkComponent} />}
          </div>
        )}
      </div>
      <div data-slot="dashlet-body" className={cn('min-w-0 flex-1', flush ? FLUSH_BODY : SECTION_CARD_BODY)}>
        {body}
      </div>
    </Card>
  )
}
