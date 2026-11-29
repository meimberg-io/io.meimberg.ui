// The columns of a field whose label stands beside it: `RecordField` with `layout="inline"` and `DetailField`
// share them, so read-only rows and fields stand in one line. The label column is up to 40 % wide and at least
// 6rem; label and value each stand in the height of a field. Narrower than 28rem, e.g. on a phone, the label
// stacks above the value (R-26); the container the width is read from is the frame's wrapper.

/** The wrapper whose width decides between beside and above. */
export const INLINE_FIELD_CONTAINER = '@container min-w-0'

/** The two columns, from 28rem of the wrapper's width on. */
export const INLINE_FIELD_COLUMNS = '@min-[28rem]:grid @min-[28rem]:grid-cols-[minmax(6rem,40%)_minmax(0,1fr)] @min-[28rem]:items-start @min-[28rem]:gap-x-3'

/** `FormField` as a frame of two columns: its label in the first, description, control and message in the second. */
export const INLINE_FIELD_FRAME = `${INLINE_FIELD_COLUMNS} @min-[28rem]:[&>*]:col-start-2 @min-[28rem]:[&>label]:col-start-1 @min-[28rem]:[&>label]:row-span-3 @min-[28rem]:[&>label]:mb-0 @min-[28rem]:[&>label]:flex @min-[28rem]:[&>label]:min-h-field @min-[28rem]:[&>label]:items-center`
