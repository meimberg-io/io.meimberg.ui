'use client'

// The view types above a list (E-12), a segment group of the form of the grouping beside it: one segment per view type
// the collection offers, each an icon named by its label, which is also its tooltip. It shows only where the page asks
// for it (`ListPage viewTypeControl`) and the collection offers more than one view type; the display menu keeps the choice
// as well.

import type {KeyboardEvent} from 'react'
import {useCollectionContext} from '../../hooks/collection-context'
import {SEGMENT_MD, SEGMENT_TRACK_MD} from '../segment-form'
import {useLabels} from '../../i18n/context'
import {cn} from '../../lib/cn'
import {LayoutGrid} from '../../particles/icons'
import type {DisplayViewType} from './DisplayPanel'
import {defaultToolbarLabels} from './labels'

export function ViewTypeControl<Row>({viewTypes = [], className}: {viewTypes?: DisplayViewType[]; className?: string}) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('toolbar', defaultToolbarLabels)
  if (collection.viewTypes.length < 2) return null
  const options = collection.viewTypes.map(key => {
    const entry = viewTypes.find(candidate => candidate.key === key)
    return {value: key, label: entry?.label ?? key, icon: entry?.icon ?? LayoutGrid}
  })
  const value = collection.state.viewType
  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const next = (index + step + options.length) % options.length
    collection.setViewType(options[next]!.value)
    const radios = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="radio"]')
    radios?.[next]?.focus()
  }
  return (
    <div data-slot="view-type" className={cn('flex items-center', className)}>
      <div role="radiogroup" aria-label={l.viewType} className={cn('flex items-center gap-0.5', SEGMENT_TRACK_MD)}>
        {options.map((option, index) => {
          const Icon = option.icon
          const on = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={option.label}
              title={option.label}
              tabIndex={on ? 0 : -1}
              data-value={option.value}
              className={cn(SEGMENT_CLASS, 'px-2 md:px-3')}
              onClick={() => collection.setViewType(option.value)}
              onKeyDown={event => move(event, index)}
            >
              <Icon aria-hidden className="size-3.5" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

const SEGMENT_CLASS = cn(
  'inline-flex h-7 shrink-0 cursor-pointer items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  SEGMENT_MD,
  'aria-checked:font-semibold aria-checked:text-foreground aria-checked:edge-chosen',
)
