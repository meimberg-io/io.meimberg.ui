// The look of a segment group at 26 px (E-12): a grey pill of a track with 2 px of inset, the chosen segment a white
// pill with a light shadow; `SegmentedControl` draws its chosen segment as a sliding thumb behind the segments.
// The views and the grouping above a list are a row of tabs without a track instead: text on the page, the chosen tab
// semibold with a line in the primary colour at its foot. Both share one height, so they stand on one line.
//
// Every class is a full literal, so Tailwind finds it in the source.

/** The track: 26 px high including the 2 px inset. */
export const SEGMENT_TRACK_SM = 'h-6.5 rounded-full bg-surface-2 p-0.5'

/** A segment inside the track: 22 px high, caption type, 500 weight. */
export const SEGMENT_SM = 'gap-1 rounded-full px-2.5 caption font-medium'

/** The sliding thumb of the chosen segment. */
export const SEGMENT_THUMB = 'bg-card shadow-[var(--elev-card)]'

/** The row of the views and the grouping above a list: 30 px high, no track. */
export const SEGMENT_TRACK_MD = 'h-7.5 p-0.5'

/** A tab in that row: 26 px high, 13 px type, 500 weight. */
export const SEGMENT_MD = 'gap-1.5 px-3 body-sm font-medium'

/** The chosen tab of that row: semibold, a line in the primary colour at its foot. */
export const SEGMENT_MD_ON = 'aria-selected:font-semibold aria-selected:text-foreground aria-selected:edge-chosen'

/** The chosen segment of a track without a thumb. */
export const SEGMENT_SM_ON = 'aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-[var(--elev-card)]'
