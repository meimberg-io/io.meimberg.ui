// The look of a segment group at 28 px (E-12): a grey pill of a track with 2 px of inset, the chosen segment a white
// pill with a light shadow. `SegmentedControl` draws its chosen segment as a sliding thumb behind the segments; the tabs of `ViewTabs`
// have no thumb and mark the chosen tab itself with `SEGMENT_XS_ON`. Both share the geometry, so the views and the
// grouping above a list stand at one height and look alike.
//
// Every class is a full literal, so Tailwind finds it in the source.

/** The track: 28 px high including the 2 px inset. */
export const SEGMENT_TRACK_XS = 'h-7 rounded-full bg-surface-2 p-0.5'

/** A segment inside the track: 24 px high, caption type, 500 weight. */
export const SEGMENT_XS = 'gap-1 rounded-full px-2.5 caption font-medium'

/** The sliding thumb of the chosen segment. */
export const SEGMENT_THUMB = 'bg-card shadow-[var(--elev-card)]'

/** The track of the views and the grouping above a list: 36 px high including the 2 px inset. */
export const SEGMENT_TRACK_SM = 'h-9 rounded-full surface-track p-0.5'

/** A segment inside that track: 32 px high, 13 px type, 500 weight. */
export const SEGMENT_SM = 'gap-1.5 rounded-full px-3 body-sm font-medium'

/** The chosen segment of that track: white, light shadow, semibold. */
export const SEGMENT_SM_ON = 'aria-selected:bg-card aria-selected:font-semibold aria-selected:text-foreground aria-selected:shadow-[var(--elev-card)]'

/** The chosen segment of a track without a thumb. */
export const SEGMENT_XS_ON = 'aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-[var(--elev-card)]'
