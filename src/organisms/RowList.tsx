'use client'

// RowList — a collection as a list of rows (AA-02): one row per record, a
// title and a few properties. What a row shows is the app's, given as parts
// (`renderRow` returns title, leading, description and meta, E-08); how they
// stand is the row's, by its own width. The frame around it is the list's: checkbox, the direct action and the menu
// (R-12), the same actions as a context menu, grouping with count and sums
// (R-10), keyboard, and the states for loading, empty and error (R-25). A
// group header takes its own label (`groupLabel`) and actions (`groupActions`).
// With `rowForm` every rendered row has a form of its own, so `RecordField`
// inside `renderRow` edits and saves that row's field.
//
// The rows are `listitem`s in a `list`, not options in a `listbox`: a row
// holds controls of its own, which an option must not, and a click or Enter
// opens a row while its checkbox selects it. The selection state is the state
// of that checkbox.
//
// One tab stop: ArrowUp, ArrowDown, Home, End, PageUp and PageDown move the
// focus, Enter opens the row, Space selects it (with Shift the range from the
// row toggled before), the context menu key or Shift+F10 opens the menu. On a
// group header Enter collapses or expands and Space selects the group.
//
// `CollectionList` is this list bound to a collection.

import {useLinkComponent} from '../hooks/link-context'
import {useLabels} from '../i18n/context'
import {defaultRowListLabels, type RowListLabels} from '../internal/record-list/labels'
import {RecordList} from '../internal/record-list/RecordList'
import type {RecordListBaseProps, RowListItemContext, RowParts} from '../internal/record-list/types'

export type {RowListLabels} from '../internal/record-list/labels'
export type {GroupMark, RowFormSpec, RowListError, RowListGroup, RowListGroupLabelContext, RowListItemContext, RowParts} from '../internal/record-list/types'

export interface RowListProps<Row> extends RecordListBaseProps<Row> {
  /**
   * The parts of one row: `title` (required), `leading`, `description`, `meta`. What they show is the app's (R-30);
   * the row lays them out by its own width and adds checkbox and row actions.
   */
  renderRow: (row: Row, context: RowListItemContext<Row>) => RowParts
  /**
   * Height of the scroll area; with it only the rows in view are in the DOM. `fill` takes the height of the
   * parent, which needs a definite one. Without it the list grows with its content.
   */
  maxHeight?: number | string
  labels?: Partial<RowListLabels>
}

export function RowList<Row>({renderRow, labels, linkComponent, ...rest}: RowListProps<Row>) {
  const l = useLabels('rowList', defaultRowListLabels, labels)
  // Row links render with the app's link component: the prop, else the one the providers set.
  const link = useLinkComponent(linkComponent)
  return <RecordList {...rest} layout="rows" slot="row-list" labels={l} renderRow={renderRow} linkComponent={link} />
}
