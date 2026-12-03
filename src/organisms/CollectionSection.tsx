'use client'

// CollectionSection — a collection inside another page (R-20): a section with
// a heading and a reduced list. It has its own collection, no view tabs and no
// intro; a toolbar only when the rows have to be filtered. It is the one place
// for a toolbar outside of a list page.
//
// `children` is one content component (`CollectionTable`, `CollectionList`,
// `CollectionTiles`), or `content` one per view type, as on a list page: the
// section shows the one of the collection's view type and the display menu of
// its toolbar switches. The section shields it from a list page further up:
// row actions come from the props of the content component.
//
// With `bulkActions` the content offers selection and the bulk action bar
// stands under the rows while some are selected (R-11), as on a list page.
//
// `framed` puts header, toolbar, rows and footer into one card, as a section
// of a record page looks; the content gives up its own frame and runs to the
// card's edges. A record page shows such a section in place of its own frame.
// Header actions are data: up to two are controls of their own, an icon
// button with `iconOnly` or a text link with `link`, the rest sits in a menu.
// They stay at the top right; in a narrow section only the title breaks.

import {useCallback, useId, useMemo, useRef, type ReactNode} from 'react'
import {CollectionProvider} from '../hooks/collection-context'
import {ListPageProvider, type ListPageContextValue} from '../hooks/list-page-context'
import type {Collection} from '../hooks/use-collection'
import {useSumsClaim} from '../internal/collection/use-sums-claim'
import {visibleFields} from '../internal/record-list/use-collection-records'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {isNumericField} from '../lib/fields'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {Heading} from '../particles/Heading'
import {Card} from '../ui/card'
import {SECTION_CARD_TITLE} from '../internal/section-card'
import {BulkActionBar} from './BulkActionBar'
import type {DisplayViewType} from './DisplayMenu'
import {ListFooter} from '../molecules/ListFooter'
import {Toolbar, type ToolbarProps} from './Toolbar'

/** Actions shown as controls of their own in the section header; the rest moves into the menu. */
const MAX_HEADER_ACTIONS = 2

const HEADING_ELEMENT = {2: 'h2', 3: 'h3'} as const

/**
 * The content inside a card gives up its own frame: a row list and a table run to the card's edges, below a line
 * under the header; tiles keep the card's padding.
 */
const FRAMED_BODY = cn(
  'min-w-0 flex-1 border-t',
  '[&_[data-slot=row-list]]:rounded-none [&_[data-slot=row-list]]:border-0 [&_[data-slot=row-list]]:bg-transparent [&_[data-slot=row-list]]:shadow-none',
  '[&_[data-slot=data-table]]:rounded-none [&_[data-slot=data-table]]:border-0 [&_[data-slot=data-table]]:shadow-none',
  '[&_[data-slot=tiles]]:p-4 md:[&_[data-slot=tiles]]:p-5 [&_[data-slot=entry]]:shadow-none',
)

export interface CollectionSectionProps<Row> {
  title: ReactNode
  /** One line under the title. */
  description?: ReactNode
  /**
   * Actions of the section, e.g. adding a row. Up to two are controls of their own: a button, an icon button with
   * `iconOnly`, a text link with `link` and `href`. The rest sits in a menu.
   */
  actions?: Action[]
  /** Renders `href` actions; default a plain anchor. */
  linkComponent?: ActionLinkComponent
  /** The collection of this section; its zones and its content read it from context. */
  collection: Collection<Row>
  /** `true` or the props of the toolbar: shows the toolbar, whose card holds the set conditions. The section's heading names its search. Default false. */
  toolbar?: boolean | ToolbarProps
  /**
   * One content component per view type key, as at `ListPage`, e.g. `{tiles: <CollectionTiles … />, list:
   * <CollectionList … />}`. Shown is the one of the collection's view type, else the first; it takes the place of
   * `children`. The view types of the collection (`useCollection({viewTypes})`) are offered in the display menu.
   */
  content?: Record<string, ReactNode>
  /** Labels and icons of the view types in the display menu of the toolbar, by the keys of `content`. */
  viewTypes?: DisplayViewType[]
  /**
   * Actions on the selected rows, as at `ListPage`: the content offers selection and the bulk action bar stands
   * under the rows while some are selected (R-11). In server mode `rows` holds the selected rows that are loaded.
   */
  bulkActions?: (rows: Row[]) => Action[]
  /**
   * Count and sums under the content. Default: shown when a visible field has an aggregate and the content does
   * not show the sums itself, as the table does in its summary row.
   */
  footer?: boolean
  /** Level of the heading. Default 2. */
  headingLevel?: 2 | 3
  /**
   * One card around header, toolbar, rows and footer, the rows running to its edges, as the sections of a record
   * page look. A `RecordPage` section whose content is a framed `CollectionSection` takes it as its frame. Default
   * false.
   */
  framed?: boolean
  /** One content component; `content` takes its place. */
  children?: ReactNode
  className?: string
}

export function CollectionSection<Row>({
  title,
  description,
  actions,
  linkComponent,
  collection,
  toolbar = false,
  content,
  viewTypes,
  bulkActions,
  footer,
  headingLevel = 2,
  framed = false,
  children,
  className,
}: CollectionSectionProps<Row>) {
  const headingId = useId()
  const {fields, state} = collection
  const hasAggregate = useMemo(
    () => visibleFields(fields, state.columns).some(field => isNumericField(field) && field.aggregate !== undefined),
    [fields, state.columns],
  )
  const {sumsInContent, claimSums} = useSumsClaim()
  const showFooter = footer ?? (hasAggregate && !sumsInContent)
  const context = useMemo<ListPageContextValue<Row>>(() => ({sumsInContent, claimSums, bulkActions, headingLevel}), [sumsInContent, claimSums, bulkActions, headingLevel])
  const activeKey = content === undefined ? undefined : Object.hasOwn(content, state.viewType) ? state.viewType : Object.keys(content)[0]
  const body = content === undefined ? children : activeKey === undefined ? null : content[activeKey]
  const sectionRef = useRef<HTMLElement>(null)
  // When the bulk action bar goes with the focus in it: the active entry of the content.
  const returnFocus = useCallback(() => sectionRef.current?.querySelector<HTMLElement>('[data-key][tabindex="0"], [data-key] [tabindex="0"]') ?? null, [])
  const bulkBar = bulkActions && <BulkActionBar actions={bulkActions} linkComponent={linkComponent} returnFocus={returnFocus} />
  const shown = visibleActions(actions)
  const HeadingTag = HEADING_ELEMENT[headingLevel]
  const buttons = shown.slice(0, MAX_HEADER_ACTIONS)
  const overflow = shown.slice(MAX_HEADER_ACTIONS)

  const header = (
    // The actions stay at the top right however narrow the section is; title and description break beside them.
    <header className={cn('flex items-start justify-between gap-x-4', framed && 'surface-card-head px-4 py-3 md:px-4.5')}>
      <div data-slot="heading" className="min-w-0 flex-1 break-words">
        {framed ? (
          // A card titles itself as every section card of a record does.
          <HeadingTag id={headingId} className={SECTION_CARD_TITLE}>
            {title}
          </HeadingTag>
        ) : (
          <Heading level={headingLevel} id={headingId}>
            {title}
          </Heading>
        )}
        {description != null && <p className={cn('body-sm text-muted-foreground', framed ? 'mt-0.5' : 'mt-1')}>{description}</p>}
      </div>
      {shown.length > 0 && (
        <div data-slot="actions" className="flex shrink-0 items-center gap-2">
          {buttons.map(action => (
            <ActionButton key={action.id} action={action} size="sm" variant={action.iconOnly ? undefined : 'outline'} linkComponent={linkComponent} />
          ))}
          <ActionMenu actions={overflow} linkComponent={linkComponent} />
        </div>
      )}
    </header>
  )
  const toolbarProps = typeof toolbar === 'object' ? toolbar : {}
  const toolbarZone = toolbar !== false && (
    <div data-slot="toolbar-zone" className={cn('flex flex-col gap-2', framed && 'px-4 pb-3 md:px-5 [&_[data-slot=toolbar]]:shadow-none')}>
      <Toolbar
        linkComponent={linkComponent}
        viewTypes={viewTypes}
        aria-labelledby={toolbarProps['aria-label'] === undefined ? headingId : undefined}
        {...toolbarProps}
      />
    </div>
  )

  return (
    <CollectionProvider collection={collection}>
      <ListPageProvider value={context}>
        {framed ? (
          <section ref={sectionRef} data-slot="collection-section" data-framed="" aria-labelledby={headingId} className={cn('min-w-0', className)}>
            <Card className="flex h-full flex-col overflow-hidden">
              {header}
              {toolbarZone}
              <div data-slot="section-body" data-view-type={activeKey} className={FRAMED_BODY}>
                {body}
              </div>
              {bulkBar && <div className="px-4 has-[[data-slot=bulk-action-bar]]:pb-3 md:px-5">{bulkBar}</div>}
              {showFooter && <ListFooter className="border-t px-4 py-2.5 md:px-5" />}
            </Card>
          </section>
        ) : (
          <section ref={sectionRef} data-slot="collection-section" aria-labelledby={headingId} className={cn('flex flex-col gap-3', className)}>
            {header}
            {toolbarZone}
            {body}
            {bulkBar}
            {showFooter && <ListFooter />}
          </section>
        )}
      </ListPageProvider>
    </CollectionProvider>
  )
}
