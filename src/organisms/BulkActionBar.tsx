'use client'

// The selection bar of a list page (R-11): appears as soon as rows are
// selected and shows their number, the bulk actions for them and "Clear
// selection". It sticks to the bottom of the list area. Actions that do not
// fit move into a menu. In the compact density of the collection's state the
// bar is lower and its buttons one step smaller.
//
// Resting state: without a selection only an empty live region is rendered,
// so a screen reader hears the count when the first row is selected.

import {useLayoutEffect, useRef} from 'react'
import {useCollectionContext} from '../hooks/collection-context'
import type {Collection} from '../hooks/use-collection'
import {Button} from '../atoms/Button'
import {useLabels} from '../i18n/context'
import {defaultBulkActionBarLabels, fillLabel, type BulkActionBarLabels} from '../internal/collection/labels'
import {useOverflow} from '../internal/collection/use-overflow'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {ActionButton, type ActionLinkComponent} from '../molecules/ActionButton'
import {ActionMenu} from '../molecules/ActionMenu'

export type {BulkActionBarLabels}

export interface BulkActionBarProps<Row> {
  /** The actions for the selected rows. In server mode `rows` holds the selected rows that are loaded. */
  actions: (rows: Row[]) => Action[]
  /**
   * Where the focus goes when the bar disappears with the focus in it, after "Clear selection" or an action that
   * empties the selection; e.g. the active row of the list. Without it the focus is left to the browser.
   */
  returnFocus?: () => HTMLElement | null
  /** Renders `href` actions; default a plain anchor. */
  linkComponent?: ActionLinkComponent
  className?: string
  labels?: Partial<BulkActionBarLabels>
}

export function BulkActionBar<Row>(props: BulkActionBarProps<Row>) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('bulkActionBar', defaultBulkActionBarLabels, props.labels)
  const count = collection.selection.length
  const countText = count === 0 ? '' : fillLabel(l.selected, {count})
  const {returnFocus} = props
  const previousCount = useRef(count)
  useLayoutEffect(() => {
    const disappeared = previousCount.current > 0 && count === 0
    previousCount.current = count
    if (!disappeared || returnFocus === undefined) return
    // The focus was in the bar when nothing holds it any more; a menu of the bar may give it back a moment later.
    const settle = () => {
      const active = document.activeElement
      if (active === null || active === document.body) returnFocus()?.focus()
    }
    settle()
    const frame = requestAnimationFrame(settle)
    return () => cancelAnimationFrame(frame)
  }, [count, returnFocus])
  return (
    <>
      <div aria-live="polite" role="status" className="sr-only">
        {countText}
      </div>
      {count > 0 && <Bar {...props} collection={collection} countText={countText} labels={l} />}
    </>
  )
}

interface BarProps<Row> extends Omit<BulkActionBarProps<Row>, 'labels'> {
  collection: Collection<Row>
  countText: string
  labels: BulkActionBarLabels
}

function Bar<Row>({actions, linkComponent, className, collection, countText, labels: l}: BarProps<Row>) {
  const shown = visibleActions(actions(collection.selectedRows))
  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({
    count: shown.length,
    signature: shown.map(action => `${action.id}\n${action.label}`).join('\n'),
  })
  const rest = hidden.map(index => shown[index])
  const {density} = collection.state
  const compact = density === 'compact'
  const size = compact ? 'xs' : 'sm'
  return (
    <div
      role="group"
      aria-label={l.region}
      data-slot="bulk-action-bar"
      data-density={density}
      className={cn(
        'sticky z-10 flex items-center rounded-lg border border-border bg-card shadow-floating',
        compact ? 'bottom-3 gap-2 px-2 py-1.5' : 'bottom-4 gap-3 px-3 py-2',
        className,
      )}
    >
      {/* The live region above announces the count; here it is read as part of the bar. */}
      <span data-slot="count" className="shrink-0 body-sm font-medium tabular-nums text-foreground">
        {countText}
      </span>
      <div ref={containerRef} data-slot="actions" className="flex min-w-0 flex-1 items-center gap-2">
        {shown.map((action, index) =>
          visible === null || visible.includes(index) ? (
            <span key={action.id} data-overflow-item={index} className="inline-flex shrink-0">
              <ActionButton action={action} size={size} linkComponent={linkComponent} />
            </span>
          ) : null,
        )}
        {rest.length > 0 && (
          <span data-overflow-more className="inline-flex shrink-0">
            <ActionMenu actions={rest} size={size} label={l.moreActions} linkComponent={linkComponent} />
          </span>
        )}
      </div>
      <Button variant="ghost" size={size} className="shrink-0" onClick={collection.clearSelection}>
        {l.clear}
      </Button>
    </div>
  )
}
