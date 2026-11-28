'use client'

// The display group of the toolbar (R-09, R-13, R-22): the "Display" button
// and its popover with view type, grouping, sorting, columns, density and the
// display options an app adds. Everything it sets is part of the collection's
// state and is saved with the view.

import {Button} from '../atoms/Button'
import {useLabels} from '../i18n/context'
import {DisplayPanel, type DisplayOption, type DisplayViewType} from '../internal/collection/DisplayPanel'
import {defaultDisplayMenuLabels, type DisplayMenuLabels} from '../internal/collection/labels'
import {SlidersHorizontal} from '../particles/icons'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'

export type {DisplayMenuLabels, DisplayOption, DisplayViewType}

export interface DisplayMenuProps {
  /** Labels and icons of the collection's view types. A view type without an entry shows its key. */
  viewTypes?: DisplayViewType[]
  /** Display options of the app, stored through `setDisplay`. */
  options?: DisplayOption[]
  /** Opens the popover on mount. */
  defaultOpen?: boolean
  className?: string
  labels?: Partial<DisplayMenuLabels>
}

export function DisplayMenu({viewTypes, options, defaultOpen = false, className, labels}: DisplayMenuProps) {
  const l = useLabels('displayMenu', defaultDisplayMenuLabels, labels)
  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="xs" icon={SlidersHorizontal} data-slot="display-menu" className={className}>
          {l.trigger}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={l.trigger} className="max-h-(--radix-popover-content-available-height) w-80 overflow-y-auto p-3">
        <DisplayPanel viewTypes={viewTypes} options={options} labels={labels} />
      </PopoverContent>
    </Popover>
  )
}
