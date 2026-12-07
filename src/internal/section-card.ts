// The card a section of a record stands in, on the tinted ground of the page: the role `surface-card` (the card's
// ground, its edge at 12 %, radius 10 and the card shadow). It may end in a `CardSecondary`, which the card then clips. Its head holds the title at 15 px, its body groups with spacing and hairlines only, never
// with boxes of its own. The record page, the form page and the history share it, so every section reads alike.

/** The card itself. */
export const SECTION_CARD = 'surface-card has-[>[data-slot=card-secondary]]:overflow-hidden'

/** The head: the title and, at its end, the section's actions or filter. */
export const SECTION_CARD_HEAD = 'surface-card-head flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 py-3 md:px-4.5'

/** The title of a section. */
export const SECTION_CARD_TITLE = 'body font-semibold text-foreground'

/**
 * The line of the title when actions stand at the end of the head: as tall as their buttons (`md`, 30 px), with the
 * title in its middle, so the title and the button labels share one middle line.
 */
export const SECTION_CARD_TITLE_LINE = 'flex min-h-7.5 items-center'

/**
 * The body under the head. Child rows in it give up the box of their table: hairlines above and below, no border at
 * the sides, no radius.
 */
export const SECTION_CARD_BODY = [
  'px-4 pt-3.5 pb-4 md:px-4.5 md:pb-4.5',
  '[&_[data-slot=record-rows]_[data-slot=data-table]]:rounded-none [&_[data-slot=record-rows]_[data-slot=data-table]]:border-x-0 [&_[data-slot=record-rows]_[data-slot=data-table]]:shadow-none',
].join(' ')
