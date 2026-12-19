'use client'

// The changes to the active view, at the end of the toolbar's card: while the state deviates from the view, two quiet
// icon buttons named by their tooltips, the one that saves as a green disk. "Discard changes" goes back to the view.
// "Save" keeps the changes: in a view of the user it saves them into that view, in a shipped view, which is readonly,
// it asks for the name of a new view. A view of the user is saved as a new one through the menu of its tab. Without
// changes nothing stands, and neither in a list without views and without a place to save one.

import {useState} from 'react'
import {IconButton} from '../../atoms/IconButton'
import {useCollectionContext} from '../../hooks/collection-context'
import {useLabels} from '../../i18n/context'
import {cn} from '../../lib/cn'
import {RotateCcw, SaveViewIcon} from '../../particles/icons'
import {Popover, PopoverContent, PopoverTrigger} from '../../ui/popover'
import {defaultViewTabsLabels} from './labels'
import {ViewNameForm} from './ViewNameForm'

export function ViewActions({className}: {className?: string}) {
  const collection = useCollectionContext()
  const l = useLabels('viewTabs', defaultViewTabsLabels)
  const [savingAs, setSavingAs] = useState(false)
  const {dirty, activeView} = collection
  // A list without views has no view to go back to or save into: its filter row clears the filters, its controls
  // above the list set the display, and a discard here would only repeat "Clear all".
  if (!dirty || (collection.views.length === 0 && collection.saveViewAs === undefined)) return null
  const saveInto = collection.saveView !== undefined && activeView !== null && !activeView.readonly
  return (
    <div role="group" aria-label={l.actions} data-slot="view-actions" className={cn('flex shrink-0 items-center', className)}>
      <IconButton variant="quiet" size="sm" aria-label={l.reset} title={l.reset} onClick={collection.resetToView}>
        <RotateCcw aria-hidden />
      </IconButton>
      {saveInto ? (
        <IconButton variant="quiet" size="sm" aria-label={l.save} title={l.save} onClick={collection.saveView}>
          <SaveViewIcon aria-hidden className="text-success-text" />
        </IconButton>
      ) : (
        collection.saveViewAs && (
          <Popover open={savingAs} onOpenChange={setSavingAs}>
            <PopoverTrigger asChild>
              <IconButton variant="quiet" size="sm" aria-label={l.saveAs} title={l.saveAs}>
                <SaveViewIcon aria-hidden className="text-success-text" />
              </IconButton>
            </PopoverTrigger>
            <PopoverContent align="end" aria-label={l.saveAs} className="w-72 p-3">
              <ViewNameForm
                initial=""
                submitLabel={l.create}
                labels={l}
                onCancel={() => setSavingAs(false)}
                onSubmit={name => {
                  collection.saveViewAs?.(name)
                  setSavingAs(false)
                }}
              />
            </PopoverContent>
          </Popover>
        )
      )}
    </div>
  )
}
