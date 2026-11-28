'use client'

// CollectionSection — a collection inside another page (R-20): a section with
// a heading and a reduced list. It has its own collection, no view tabs and no
// intro; a toolbar only when the rows have to be filtered. It is the one place
// for a toolbar outside of a list page.
//
// `children` is one content component (`CollectionTable`, `CollectionList`,
// `CollectionTiles`). The section shields it from a list page further up: row
// actions come from the props of the content component.

import {useId, useMemo, type ReactNode} from 'react'
import {CollectionProvider} from '../hooks/collection-context'
import {ListPageProvider, type ListPageContextValue} from '../hooks/list-page-context'
import type {Collection} from '../hooks/use-collection'
import {useSumsClaim} from '../internal/collection/use-sums-claim'
import {visibleFields} from '../internal/record-list/use-collection-records'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {isNumericField} from '../lib/fields'
import {ActionButton, type ActionLinkComponent} from '../molecules/ActionButton'
import {ActionMenu} from '../molecules/ActionMenu'
import {Heading} from '../particles/Heading'
import {FilterRow} from './FilterRow'
import {ListFooter} from './ListFooter'
import {Toolbar, type ToolbarProps} from './Toolbar'

/** Actions shown as buttons in the section header; the rest moves into the menu. */
const MAX_HEADER_ACTIONS = 2

export interface CollectionSectionProps<Row> {
  title: ReactNode
  description?: ReactNode
  /** Actions of the section, e.g. adding a row. Up to two are buttons, the rest sits in a menu. */
  actions?: Action[]
  /** Renders `href` actions; default a plain anchor. */
  linkComponent?: ActionLinkComponent
  /** The collection of this section; its zones and its content read it from context. */
  collection: Collection<Row>
  /** `true` or the props of the toolbar: shows toolbar and filter row. Default false. */
  toolbar?: boolean | ToolbarProps
  /**
   * Count and sums under the content. Default: shown when a visible field has an aggregate and the content does
   * not show the sums itself, as the table does in its summary row.
   */
  footer?: boolean
  /** Level of the heading. Default 2. */
  headingLevel?: 2 | 3
  /** One content component. */
  children: ReactNode
  className?: string
}

export function CollectionSection<Row>({
  title,
  description,
  actions,
  linkComponent,
  collection,
  toolbar = false,
  footer,
  headingLevel = 2,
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
  const context = useMemo<ListPageContextValue<Row>>(() => ({sumsInContent, claimSums}), [sumsInContent, claimSums])
  const shown = visibleActions(actions)
  const buttons = shown.slice(0, MAX_HEADER_ACTIONS)
  const overflow = shown.slice(MAX_HEADER_ACTIONS)

  return (
    <CollectionProvider collection={collection}>
      <ListPageProvider value={context}>
        <section data-slot="collection-section" aria-labelledby={headingId} className={cn('flex flex-col gap-3', className)}>
          <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <Heading level={headingLevel} id={headingId}>
                {title}
              </Heading>
              {description != null && <p className="body-sm mt-1 text-muted-foreground">{description}</p>}
            </div>
            {shown.length > 0 && (
              <div data-slot="actions" className="flex shrink-0 items-center gap-2">
                {buttons.map(action => (
                  <ActionButton key={action.id} action={action} size="sm" variant="outline" linkComponent={linkComponent} />
                ))}
                <ActionMenu actions={overflow} linkComponent={linkComponent} />
              </div>
            )}
          </header>
          {toolbar !== false && (
            <div data-slot="toolbar-zone" className="flex flex-col gap-2">
              <Toolbar linkComponent={linkComponent} {...(toolbar === true ? {} : toolbar)} />
              <FilterRow />
            </div>
          )}
          {children}
          {showFooter && <ListFooter />}
        </section>
      </ListPageProvider>
    </CollectionProvider>
  )
}
