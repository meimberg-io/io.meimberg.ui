// The columns of a field whose label stands beside it, `RecordField` with `layout="inline"`, read-only or
// editable, so read-only rows and fields stand in one line. The label column is up to 40 % wide and at least
// 6rem; label and value each stand in the height of a field. Narrower than 28rem, e.g. on a phone, the label
// stacks above the value (R-26); the container the width is read from is the frame's wrapper.

/** The wrapper whose width decides between beside and above. */
export const INLINE_FIELD_CONTAINER = '@container min-w-0'

/** The two columns, from 28rem of the wrapper's width on. */
export const INLINE_FIELD_COLUMNS = '@min-[28rem]:grid @min-[28rem]:grid-cols-[minmax(6rem,40%)_minmax(0,1fr)] @min-[28rem]:items-start @min-[28rem]:gap-x-3'

/** `FormField` as a frame of two columns: its label in the first, description, control and message in the second. */
export const INLINE_FIELD_FRAME = `${INLINE_FIELD_COLUMNS} @min-[28rem]:[&>*]:col-start-2 @min-[28rem]:[&>label]:col-start-1 @min-[28rem]:[&>label]:row-span-3 @min-[28rem]:[&>label]:mb-0 @min-[28rem]:[&>label]:flex @min-[28rem]:[&>label]:min-h-field @min-[28rem]:[&>label]:items-center`

// The label column of a card (`RecordFields` with `layout="inline"` in one column): one grid for all fields of the
// card, whose first track is as wide as the longest label, at most 40 % of the card, and whose labels are right-aligned
// against the values. Every field is a subgrid of it, so labels and values line up over the whole card; a separator
// or a row that spans both tracks does not widen the label track. Narrower than 28rem of the card, the container the
// width is read from, each label stands above its value. The fields do not name a container of their own then.

import {createContext} from 'react'

/** Set by the grid below: the fields inside take the shared label column instead of their own two columns. */
export const InlineGridContext = createContext(false)

/** The wrapper whose width decides between beside and above for the whole card. */
export const INLINE_GRID_CONTAINER = '@container min-w-0'

/** The grid of the card: stacked fields below 28rem, from there on a label track and a value track. */
export const INLINE_GRID = 'grid grid-cols-1 gap-y-2 @min-[28rem]:grid-cols-[fit-content(40%)_minmax(0,1fr)] @min-[28rem]:gap-x-3'

/** `FormField` as a subgrid of the card's grid: label in the first track, description, control and message in the second. */
export const INLINE_GRID_FRAME = [
  'col-span-full @min-[28rem]:col-span-2 @min-[28rem]:grid @min-[28rem]:grid-cols-subgrid @min-[28rem]:items-start',
  '@min-[28rem]:[&>*]:col-start-2 @min-[28rem]:[&>label]:col-start-1 @min-[28rem]:[&>label]:row-span-3 @min-[28rem]:[&>label]:mb-0',
  '@min-[28rem]:[&>label]:flex @min-[28rem]:[&>label]:min-h-field @min-[28rem]:[&>label]:items-center @min-[28rem]:[&>label]:justify-end @min-[28rem]:[&>label]:text-right',
].join(' ')

/** A row in the card's grid that stands under the values, e.g. the button of a field shown on request. */
export const INLINE_GRID_VALUE_ROW = 'col-span-full @min-[28rem]:col-span-1 @min-[28rem]:col-start-2'

// A row of a property column, `RecordField` with `layout="property"`: a label column of 92 px, the value as text in
// the second. A row that edits (`data-slot="property-edit"` inside) takes the pointer as a whole: it lights up on
// hover, its label opens it as the value does, and the focus ring of the value is drawn around the row.

/** Marks the control of a property row that opens its input. */
export const PROPERTY_EDIT_SLOT = 'property-edit'

/** `FormField` as a property row. */
export const PROPERTY_FIELD_FRAME = [
  'group/property grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-2 rounded-md px-2 transition-colors',
  '[&_[data-slot=field-chip-value]]:h-6 [&_[data-slot=field-chip-value]]:px-2 [&_[data-slot=field-chip]]:h-6 [&_[data-slot=field-chip]]:px-2',
  '[&>*]:col-start-2 [&>label]:col-start-1 [&>label]:row-span-3 [&>label]:mb-0 [&>label]:flex [&>label]:min-h-field [&>label]:items-center [&>label]:break-words',
  'has-[[data-slot=property-edit]]:hover:bg-surface-2 has-[[data-slot=property-edit]]:[&>label]:cursor-pointer',
  'has-[[data-slot=property-edit]:focus-visible]:ring-2 has-[[data-slot=property-edit]:focus-visible]:ring-ring',
].join(' ')

/** What stands at the end of a property row and only shows while the row is hovered or holds the focus. */
export const PROPERTY_REVEAL = 'opacity-0 transition-opacity group-hover/property:opacity-100 group-focus-within/property:opacity-100 pointer-coarse:opacity-100'
