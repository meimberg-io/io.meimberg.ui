// Section-Header für Dashboard-Cards: Title + optional Subtitle + optional
// Aktionen rechts, als Daten wie im Seitenkopf (E-08).
//
// Title-Größen-Variants:
//   - `heading-3` (default) — sections in a card (`ui/card`).
//   - `base` — eingebettete Sections ohne eigene Card.
//
// Page-Title (heading-1) gehört in <PageHeader>, nicht hier.

import type {HTMLAttributes, ReactNode} from 'react'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'

const TITLE_CLASSES = {
  'heading-3': 'heading-3 text-foreground',
  base: 'text-base font-semibold text-foreground',
} as const

export interface SectionCardHeaderProps
  extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /**
   * Section-Title. ReactNode statt nur string — Konsumenten können
   * Inline-Count, Highlight-Spans o. ä. mitgeben (z. B. `<>Projects
   * <span className="caption text-muted-foreground tabular-nums">(
   * {count})</span></>`).
   */
  title: ReactNode
  /**
   * Title-Größen-Variante.
   * - `heading-3` (Default): `heading-3 text-foreground` — Standard für
   *   section headers in a card.
   * - `base`: `text-base font-semibold text-foreground` — kompakter, für
   *   eingebettete Sections ohne eigene Card.
   */
  titleSize?: keyof typeof TITLE_CLASSES
  /**
   * Subtitle/Beschreibung unterhalb des Titels. Optional, ReactNode für
   * Highlight-Spans (analog `<PageHeader description>`).
   */
  subtitle?: ReactNode
  /**
   * The actions of the section as data (E-08), at the end of the title line: up to two as small quiet buttons, the
   * rest in a menu. An action with `link` and `href` reads as a text link, e.g. "Show all"; `iconOnly` shows its icon.
   */
  actions?: Action[]
  /** Renders `href` actions; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
}

/** Actions of a section shown as controls; the rest moves into the menu. */
const MAX_SECTION_ACTIONS = 2

export function SectionCardHeader({
  title,
  titleSize = 'heading-3',
  subtitle,
  actions,
  linkComponent,
  className,
  ...rest
}: SectionCardHeaderProps) {
  const shown = visibleActions(actions)
  const hasAction = shown.length > 0
  return (
    <header
      className={cn(
        'mb-3',
        hasAction && 'flex items-baseline justify-between gap-3',
        className,
      )}
      {...rest}
    >
      {hasAction ? (
        <div>
          <h2 className={TITLE_CLASSES[titleSize]}>{title}</h2>
          {subtitle && (
            <p className="caption text-muted-foreground">{subtitle}</p>
          )}
        </div>
      ) : (
        <>
          <h2 className={TITLE_CLASSES[titleSize]}>{title}</h2>
          {subtitle && (
            <p className="caption text-muted-foreground">{subtitle}</p>
          )}
        </>
      )}
      {hasAction && (
        <div data-slot="section-actions" className="flex shrink-0 items-center gap-1 self-center">
          {shown.slice(0, MAX_SECTION_ACTIONS).map(action => (
            <ActionButton key={action.id} action={action} variant="ghost" size="sm" linkComponent={linkComponent} />
          ))}
          <ActionMenu actions={shown.slice(MAX_SECTION_ACTIONS)} size="sm" linkComponent={linkComponent} />
        </div>
      )}
    </header>
  )
}
