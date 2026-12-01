'use client'

// CollapsibleSection — a section with a title that opens and closes its
// content, as the disclosure pattern sets it: the title is a button inside the
// heading with `aria-expanded` and `aria-controls`; Enter and Space toggle it.
// It suits the banner place of a page and free pages, e.g. notes that explain
// a page and stay closed once read.
//
// The content stays mounted while closed, so what it holds keeps its state;
// `hidden` removes it from sight, the tab order and assistive technology.
// `open` with `onOpenChange` controls it, `defaultOpen` sets the start without
// control. `description` stands under the title, also while closed. `meta`
// is passive content at the end of the header, e.g. a `Count`; a control does
// not belong there, since the title is already the one button of the header.
// `framed` puts header and content into a card.

import {useId, useState, type HTMLAttributes, type ReactNode} from 'react'
import {cn} from '../lib/cn'
import {ChevronRight} from '../particles/icons'
import {Heading} from '../particles/Heading'

const HEADING_ELEMENT = {2: 'h2', 3: 'h3', 4: 'h4'} as const

export interface CollapsibleSectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  title: ReactNode
  /** One line under the title, shown open and closed. */
  description?: ReactNode
  /** Passive content at the end of the header, e.g. a `Count` or a badge. */
  meta?: ReactNode
  /** Controlled: whether the content is shown. */
  open?: boolean
  /** Without `open`: whether the content is shown at the start. Default true. */
  defaultOpen?: boolean
  /** Reports every toggle, controlled or not. */
  onOpenChange?: (open: boolean) => void
  /** Element of the heading. Default 2; the visual step stays that of a section title. */
  headingLevel?: 2 | 3 | 4
  /** Header and content in one card. Default false. */
  framed?: boolean
  children: ReactNode
}

export function CollapsibleSection({
  title,
  description,
  meta,
  open: givenOpen,
  defaultOpen = true,
  onOpenChange,
  headingLevel = 2,
  framed = false,
  children,
  className,
  ...rest
}: CollapsibleSectionProps) {
  const id = useId()
  const triggerId = `${id}-trigger`
  const contentId = `${id}-content`
  const descriptionId = `${id}-description`
  const [ownOpen, setOwnOpen] = useState(defaultOpen)
  const open = givenOpen ?? ownOpen

  const toggle = () => {
    const next = !open
    if (givenOpen === undefined) setOwnOpen(next)
    onOpenChange?.(next)
  }

  return (
    <section
      data-slot="collapsible-section"
      data-state={open ? 'open' : 'closed'}
      data-framed={framed || undefined}
      aria-labelledby={triggerId}
      className={cn('min-w-0', framed && 'rounded-lg border bg-card text-card-foreground shadow-card', className)}
      {...rest}
    >
      <div className={cn('flex items-start justify-between gap-x-4', framed && 'px-4 py-3 md:px-5')}>
        <div className="min-w-0 flex-1">
          <Heading level={3} as={HEADING_ELEMENT[headingLevel]}>
            <button
              type="button"
              id={triggerId}
              aria-expanded={open}
              aria-controls={contentId}
              aria-describedby={description != null ? descriptionId : undefined}
              onClick={toggle}
              className="-mx-1 inline-flex max-w-full cursor-pointer items-start gap-1.5 rounded-md px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex h-[1lh] shrink-0 items-center">
                <ChevronRight aria-hidden className={cn('size-4 text-muted-foreground motion-move', open && 'rotate-90')} />
              </span>
              <span className="min-w-0 break-words">{title}</span>
            </button>
          </Heading>
          {description != null && (
            <p id={descriptionId} className="body-sm mt-0.5 pl-5.5 text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {meta != null && (
          <div data-slot="meta" className="flex shrink-0 items-center gap-2">
            {meta}
          </div>
        )}
      </div>
      <div id={contentId} data-slot="collapsible-content" hidden={!open} className={cn(framed ? 'border-t px-4 py-4 md:px-5' : 'pt-3')}>
        {children}
      </div>
    </section>
  )
}
