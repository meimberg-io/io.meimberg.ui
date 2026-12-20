// ContextTile — the mark of a context: a square in the context's tint with its
// initials in white, or the context's logo (`imageUrl`) in the same square. A context has this one form in four sizes, and every place
// takes the size its role asks for: 16 in running text, chip and property, 24 in
// a row, a menu and a group head (the row height less 8), 28 in a card and a page head, 40 for a page.
// `flush` fills the height of the control it leads, with square corners, e.g.
// at the start of a filter trigger.
//
// The initials are drawn rather than written, so they are no text of a control
// the tile sits in (WCAG 2.5.3, label in name).

import {cn} from '../lib/cn'
import {CONTEXT_TINT_FILL, type ContextTint} from '../lib/visual-language'

export type ContextTileSize = 16 | 24 | 28 | 40

const SIZE_CLASS: Record<ContextTileSize, string> = {
  16: 'size-4 rounded-sm',
  24: 'size-6 rounded-sm',
  28: 'size-7 rounded-md',
  40: 'size-10 rounded-md',
}

const FLUSH_CLASS: Record<ContextTileSize, string> = {
  16: 'w-4',
  24: 'w-6',
  28: 'w-7',
  40: 'w-10',
}

const TEXT_CLASS: Record<ContextTileSize, string> = {
  16: 'nano',
  24: 'micro',
  28: 'caption',
  40: 'body',
}

/** Two letters of a name: the first of its first and last word, or the first two of a single word. */
function tileInitialsOf(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase()
  return `${words[0]!.charAt(0)}${words[words.length - 1]!.charAt(0)}`.toUpperCase()
}

export interface ContextTileProps {
  tint: ContextTint
  /** The name of the context: the tile's accessible name and tooltip. */
  label: string
  /** The letters on the tile. Default: derived from `label`, e.g. "KN" for "Kunde Nord", "AG" for "Agentur". */
  initials?: string
  /** The context's logo: drawn instead of tint and initials, cropped to the square. */
  imageUrl?: string
  /** Default 22. */
  size?: ContextTileSize
  /** Fills the height of the control it leads, at the width of `size`, with square corners. */
  flush?: boolean
  /** The tile stands beside the name it stands for: hidden from assistive technology, no tooltip. */
  decorative?: boolean
  className?: string
}

export function ContextTile({tint, label, initials, imageUrl, size = 24, flush = false, decorative = false, className}: ContextTileProps) {
  const letters = (initials ?? tileInitialsOf(label)).slice(0, 2)
  return (
    <span
      data-slot="context-tile"
      data-tint={tint}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden leading-none font-semibold tracking-[-0.02em] text-white select-none',
        imageUrl === undefined && CONTEXT_TINT_FILL[tint],
        TEXT_CLASS[size],
        flush ? cn('self-stretch rounded-none', FLUSH_CLASS[size]) : SIZE_CLASS[size],
        className,
      )}
    >
      {imageUrl === undefined ? (
        <span data-initials={letters} aria-hidden className="before:content-[attr(data-initials)]" />
      ) : (
        <img src={imageUrl} alt="" draggable={false} className="size-full object-cover" />
      )}
    </span>
  )
}
