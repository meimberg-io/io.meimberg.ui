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

// A row of a property column, `RecordField` with `layout="property"`: a label column of 92 px, the value as text in
// the second. A row that edits (`data-slot="property-edit"` inside) takes the pointer as a whole: it lights up on
// hover, its label opens it as the value does, and the focus ring of the value is drawn around the row.

/** Marks the control of a property row that opens its input. */
export const PROPERTY_EDIT_SLOT = 'property-edit'

/** `FormField` as a property row. */
export const PROPERTY_FIELD_FRAME = [
  'group/property grid grid-cols-[5.75rem_minmax(0,1fr)] items-start gap-x-2 rounded-md px-2.5 transition-colors',
  '[&>*]:col-start-2 [&>label]:col-start-1 [&>label]:row-span-3 [&>label]:mb-0 [&>label]:flex [&>label]:min-h-9 [&>label]:items-center [&>label]:break-words',
  'has-[[data-slot=property-edit]]:hover:bg-surface-2 has-[[data-slot=property-edit]]:[&>label]:cursor-pointer',
  'has-[[data-slot=property-edit]:focus-visible]:ring-2 has-[[data-slot=property-edit]:focus-visible]:ring-ring',
].join(' ')

/** What stands at the end of a property row and only shows while the row is hovered or holds the focus. */
export const PROPERTY_REVEAL = 'opacity-0 transition-opacity group-hover/property:opacity-100 group-focus-within/property:opacity-100 pointer-coarse:opacity-100'
