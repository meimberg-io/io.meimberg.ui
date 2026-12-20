// The card a section of a record stands in, on the tinted ground of the page: the role `surface-card` (the card's
// ground, its edge at 12 %, radius 12 and the card shadow). It may end in a `CardSecondary`, which the card then clips. Its head is the one tinted zone of the card and holds the title at heading-3, one rank above the body, its body groups with spacing and hairlines only, never
// with boxes of its own. The record page, the form page and the history share it, so every section reads alike.

/** The card itself. */
export const SECTION_CARD = 'surface-card has-[>[data-slot=card-secondary]]:overflow-hidden'

/** The head: the title and, at its end, the section's actions or filter. */
export const SECTION_CARD_HEAD = 'surface-card-head flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 py-3'

/** The title of a section. */
export const SECTION_CARD_TITLE = 'heading-3 text-foreground'

/**
 * The line of the title when actions stand at the end of the head: as tall as their buttons (`md`, 32 px), with the
 * title in its middle, so the title and the button labels share one middle line.
 */
export const SECTION_CARD_TITLE_LINE = 'flex min-h-8 items-center'

/**
 * The body under the head. Child rows in it give up the box of their table: hairlines above and below, no border at
 * the sides, no radius, and it runs from edge to edge of the card, so its first cell starts at the card's inset.
 */
export const SECTION_CARD_BODY = [
  'px-4 pt-4 pb-4',
  '[&_[data-slot=record-rows]_[data-slot=data-table]]:rounded-none [&_[data-slot=record-rows]_[data-slot=data-table]]:border-x-0 [&_[data-slot=record-rows]_[data-slot=data-table]]:shadow-none [&_[data-slot=record-rows]_[data-slot=data-table]]:-mx-4 [&_[data-slot=record-rows]_[data-slot=data-table]]:border-t-0 [&_[data-slot=record-rows]_th]:bg-card',
  // The card's head is its one tinted zone; a table inside it keeps its head on the card's ground.
  // A table that opens the body follows the head directly: the head's hairline is the table's upper edge.
  'has-[>[data-slot=record-rows]:first-child]:pt-0',
].join(' ')
