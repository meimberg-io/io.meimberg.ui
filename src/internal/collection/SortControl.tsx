'use client'

// The sorting above a list (E-12): one menu of named sortings, such as "Newest first" or "Title A–Z", field and
// direction together, beside the view types. Its trigger names the sorting in force; a sorting no option matches
// shows as "Custom sorting". A sorting is a setting of the display, not a filter, so the filter row sets no chip for it
// while this control shows it.

import type {CollectionSort} from '../../lib/collection'
import {useCollectionContext} from '../../hooks/collection-context'
import {useLabels} from '../../i18n/context'
import {cn} from '../../lib/cn'
import {ArrowUpDown, ChevronDown} from '../../particles/icons'
import {DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger} from '../../ui/dropdown-menu'
import {defaultToolbarLabels} from './labels'

/** A named sorting the list offers: field and direction together, e.g. "Newest first". */
export interface SortOption {
  id: string
  label: string
  sort: CollectionSort[]
}

const sameSort = (a: readonly CollectionSort[], b: readonly CollectionSort[]) =>
  a.length === b.length && a.every((entry, index) => entry.field === b[index]!.field && entry.direction === b[index]!.direction)

export function SortControl<Row>({options, className}: {options: SortOption[]; className?: string}) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('toolbar', defaultToolbarLabels)
  const current = options.find(option => sameSort(option.sort, collection.state.sort))
  const label = current?.label ?? l.sortCustom
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot="sort-control"
        aria-label={`${l.sort}: ${label}`}
        className={cn(
          'inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full px-3 body-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-surface-2 data-[state=open]:text-foreground',
          className,
        )}
      >
        <ArrowUpDown aria-hidden className="size-3.5" />
        <span>{label}</span>
        <ChevronDown aria-hidden className="size-3.5 text-faint" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={current?.id ?? ''}
          onValueChange={id => {
            const option = options.find(candidate => candidate.id === id)
            if (option) collection.setSort(option.sort)
          }}
        >
          {options.map(option => (
            <DropdownMenuRadioItem key={option.id} value={option.id} className="cursor-pointer">
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
