// How a tile reads that leads somewhere or toggles: a tile of `CollectionTiles`
// with `rowHref`, a `KpiTile` with `href` or `filter` and a `SelectableTile`
// with `href` take the same pointer, hover and focus ring.

/** The border darkens under the pointer, as on a tile of a list. */
export const TILE_HOVER = 'transition-colors hover:border-muted-foreground/40'

/** Pointer, hover and focus ring of a tile that is a link or a button as a whole. */
export const TILE_INTERACTIVE = `cursor-pointer ${TILE_HOVER} outline-none focus-visible:ring-2 focus-visible:ring-ring`
