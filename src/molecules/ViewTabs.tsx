'use client'

// The view bar of a list page (R-07, R-08, R-21): the views of the collection
// as tabs in a segment group (E-12): a grey track at 28 px, the active tab
// white with a light shadow, as the grouping beside it. Selecting a tab
// activates the view. While the state deviates from
// the active view, its tab is marked and a group of quiet icon buttons, named
// by their tooltips, offers "Discard changes", "Save to this view" (a view of
// the user) and "Save as new view". The active tab of a view of the
// user opens a menu with "Rename" and "Delete"; shipped views are readonly and
// have neither. While the collection takes the user's default view
// (`onUserDefaultViewChange` of `useCollection`), the active tab of every view
// opens the menu with "Set as default", checked on the view that is the
// default. Deleting asks first: a view cannot be brought back. Tabs that do
// not fit move into a "More" menu.
//
// A tab shows the number of rows of its view when the collection carries the
// numbers (`viewCounts` of `useCollection`); the number is part of the tab's
// accessible name. The bar follows the density of the collection's state.
//
// Resting state: with at most one view and an unchanged state the bar renders
// nothing.

import {useId, useState, type FormEvent, type KeyboardEvent} from 'react'
import {Button} from '../atoms/Button'
import {IconButton} from '../atoms/IconButton'
import {TextField} from '../atoms/TextField'
import {useCollectionContext} from '../hooks/collection-context'
import type {Collection} from '../hooks/use-collection'
import {useLabels, useUiLocale} from '../i18n/context'
import {defaultViewTabsLabels, fillLabel, type ViewTabsLabels} from '../internal/collection/labels'
import {SEGMENT_TRACK_XS, SEGMENT_XS, SEGMENT_XS_ON} from '../internal/segment-form'
import {useOverflow} from '../internal/collection/use-overflow'
import {cn} from '../lib/cn'
import type {CollectionView} from '../lib/collection'
import {formatNumber} from '../lib/format'
import {Count} from '../particles/Count'
import {BookmarkPlus, ChevronDown, RotateCcw, SaveIcon} from '../particles/icons'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import {Popover, PopoverAnchor, PopoverContent, PopoverTrigger} from '../ui/popover'

export type {ViewTabsLabels}

export interface ViewTabsProps {
  className?: string
  labels?: Partial<ViewTabsLabels>
}

export function ViewTabs({className, labels}: ViewTabsProps) {
  const collection = useCollectionContext()
  if (collection.views.length <= 1 && !collection.dirty) return null
  return <ViewTabsBar collection={collection} className={className} labels={labels} />
}

const TAB_CLASS = cn(
  'relative inline-flex h-6 shrink-0 cursor-pointer items-center border-0 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  SEGMENT_XS,
  SEGMENT_XS_ON,
)

interface ViewTabsBarProps extends ViewTabsProps {
  collection: Collection<unknown>
}

function ViewTabsBar({collection, className, labels}: ViewTabsBarProps) {
  const l = useLabels('viewTabs', defaultViewTabsLabels, labels)
  const locale = useUiLocale()
  const {views, activeView, dirty, viewCounts} = collection
  const compact = collection.state.density === 'compact'
  const countOf = (view: CollectionView) => {
    const count = viewCounts?.[view.id]
    if (count === undefined) return null
    return {value: count, text: fillLabel(count === 1 ? l.rowCountOne : l.rowCount, {count: formatNumber(count, {locale})})}
  }
  const activeIndex = activeView === null ? -1 : views.findIndex(view => view.id === activeView.id)

  const [menuView, setMenuView] = useState<string | null>(null)
  // The view "Rename" was chosen for. Its form opens once the menu has closed, so the two do not compete for the focus.
  const [renameRequest, setRenameRequest] = useState<CollectionView | null>(null)
  // The rename form is anchored to the tab of its view and hands the focus back to it.
  const [renaming, setRenaming] = useState<{view: CollectionView; tab: HTMLElement | null} | null>(null)
  const [renamedTab, setRenamedTab] = useState<HTMLElement | null>(null)
  const [savingAs, setSavingAs] = useState(false)
  // The view "Delete" was chosen for. The question opens once the menu has closed, like the rename form.
  const [deleteRequest, setDeleteRequest] = useState<CollectionView | null>(null)
  const [deleting, setDeleting] = useState<CollectionView | null>(null)

  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({
    count: views.length,
    signature: `${views.map(view => `${view.label}\t${viewCounts?.[view.id] ?? ''}`).join('\n')}\n${activeView?.id ?? ''}\n${dirty}\n${compact}`,
    pinned: activeIndex < 0 ? undefined : activeIndex,
  })
  const hiddenViews = hidden.map(index => views[index])

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (step === 0 && event.key !== 'Home' && event.key !== 'End') return
    const tabs = [...(event.currentTarget.closest('[role="tablist"]')?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])]
    if (tabs.length === 0) return
    event.preventDefault()
    const current = tabs.indexOf(event.currentTarget)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + step + tabs.length) % tabs.length
    tabs[next]?.focus()
  }

  const canEdit = (view: CollectionView) => !view.readonly && (collection.renameView !== undefined || collection.deleteView !== undefined)
  const hasMenu = (view: CollectionView) => canEdit(view) || collection.setUserDefaultView !== undefined

  return (
    <div data-slot="view-tabs" data-density={collection.state.density} className={cn('flex min-w-0 items-center', compact ? 'gap-2' : 'gap-3', className)}>
      <div ref={containerRef} className="flex min-w-0 flex-1 items-center gap-1">
        {views.length > 0 && (
          <div role="tablist" aria-label={l.tabs} data-overflow-list className={cn('flex min-w-0 items-center gap-0.5 overflow-hidden', SEGMENT_TRACK_XS)}>
            {views.map((view, index) => {
              if (visible !== null && !visible.includes(index)) return null
              const active = index === activeIndex
              const tabProps = {
                role: 'tab' as const,
                type: 'button' as const,
                'aria-selected': active,
                tabIndex: active || (activeIndex < 0 && index === 0) ? 0 : -1,
                'data-overflow-item': index,
                'data-view': view.id,
                'data-readonly': view.readonly ? true : undefined,
                className: TAB_CLASS,
              }
              const count = countOf(view)
              const content = (
                <>
                  <span className="max-w-48 truncate">{view.label}</span>
                  {count !== null && (
                    <>
                      <Count value={count.value} aria-hidden />
                      <span className="sr-only">, {count.text}</span>
                    </>
                  )}
                  {active && dirty && (
                    <>
                      <span aria-hidden data-slot="changed" className="size-1.5 rounded-full bg-warning" />
                      <span className="sr-only">, {l.changed}</span>
                    </>
                  )}
                </>
              )
              if (!hasMenu(view)) {
                return (
                  <button
                    key={view.id}
                    {...tabProps}
                    onKeyDown={moveFocus}
                    onClick={() => {
                      if (!active) collection.setView(view.id)
                    }}
                  >
                    {content}
                  </button>
                )
              }
              // A tab with a menu selects its view; once it is active, the same tab opens the menu.
              return (
                <DropdownMenu
                  key={view.id}
                  modal={false}
                  open={menuView === view.id}
                  onOpenChange={open => {
                    if (!open) setMenuView(null)
                    else if (active) setMenuView(view.id)
                    else collection.setView(view.id)
                  }}
                >
                  <DropdownMenuTrigger
                    asChild
                    aria-haspopup={active ? 'menu' : undefined}
                    onKeyDown={event => {
                      moveFocus(event)
                      // Arrow down opens the menu of the active tab and does nothing on another one.
                      if (event.key === 'ArrowDown' && !active) event.preventDefault()
                    }}
                  >
                    <button {...tabProps}>
                      {content}
                      {active && <ChevronDown aria-hidden className="size-3 shrink-0" />}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    onCloseAutoFocus={event => {
                      if (deleteRequest !== null) {
                        // The question takes the focus instead of the tab.
                        event.preventDefault()
                        setDeleting(deleteRequest)
                        setDeleteRequest(null)
                        return
                      }
                      if (renameRequest === null) return
                      // The rename form takes the focus instead of the tab.
                      event.preventDefault()
                      const tab = [...(containerRef.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])].find(
                        element => element.dataset.view === renameRequest.id,
                      )
                      setRenamedTab(tab ?? null)
                      setRenaming({view: renameRequest, tab: tab ?? null})
                      setRenameRequest(null)
                    }}
                  >
                    {collection.setUserDefaultView && (
                      <DropdownMenuCheckboxItem
                        checked={collection.defaultView === view.id}
                        disabled={collection.defaultView === view.id}
                        onSelect={() => collection.setUserDefaultView?.(view.id)}
                      >
                        {l.setDefault}
                      </DropdownMenuCheckboxItem>
                    )}
                    {canEdit(view) && collection.renameView && (
                      <DropdownMenuItem
                        onSelect={() => setRenameRequest(view)}
                      >
                        {l.rename}
                      </DropdownMenuItem>
                    )}
                    {canEdit(view) && collection.deleteView && (
                      <DropdownMenuItem
                        className="tint-destructive text-destructive-text focus:state-soft"
                        onSelect={() => setDeleteRequest(view)}
                      >
                        {l.delete}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )
            })}
          </div>
        )}
        {hiddenViews.length > 0 && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="xs" data-overflow-more className="shrink-0">
                {l.more}
                <ChevronDown aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={activeView?.id ?? ''} onValueChange={collection.setView}>
                {hiddenViews.map(view => {
                  const count = countOf(view)
                  return (
                    <DropdownMenuRadioItem key={view.id} value={view.id}>
                      <span className="min-w-0 flex-1 truncate">{view.label}</span>
                      {count !== null && (
                        <>
                          <Count value={count.value} aria-hidden className="ml-3" />
                          <span className="sr-only">, {count.text}</span>
                        </>
                      )}
                    </DropdownMenuRadioItem>
                  )
                })}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {dirty && (
          <div role="group" aria-label={l.actions} data-slot="view-actions" data-overflow-keep className="ml-1 flex shrink-0 items-center">
            <IconButton variant="quiet" size="xs" aria-label={l.reset} title={l.reset} onClick={collection.resetToView}>
              <RotateCcw aria-hidden />
            </IconButton>
            {collection.saveView && activeView !== null && !activeView.readonly && (
              <IconButton variant="quiet" size="xs" aria-label={l.save} title={l.save} onClick={collection.saveView}>
                <SaveIcon aria-hidden />
              </IconButton>
            )}
            {collection.saveViewAs && (
              <Popover open={savingAs} onOpenChange={setSavingAs}>
                <PopoverTrigger asChild>
                  <IconButton variant="quiet" size="xs" aria-label={l.saveAs} title={l.saveAs}>
                    <BookmarkPlus aria-hidden />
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
            )}
          </div>
        )}
      </div>

      <Popover
        open={renaming !== null}
        onOpenChange={open => {
          if (!open) setRenaming(null)
        }}
      >
        {renaming !== null && <PopoverAnchor virtualRef={{current: renaming.tab ?? document.body}} />}
        <PopoverContent
          align="start"
          aria-label={l.rename}
          className="w-72 p-3"
          onCloseAutoFocus={event => {
            event.preventDefault()
            renamedTab?.focus()
          }}
        >
          {renaming !== null && (
            <ViewNameForm
              initial={renaming.view.label}
              submitLabel={l.applyRename}
              labels={l}
              onCancel={() => setRenaming(null)}
              onSubmit={name => {
                collection.renameView?.(renaming.view.id, name)
                setRenaming(null)
              }}
            />
          )}
        </PopoverContent>
      </Popover>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={open => {
          if (!open) setDeleting(null)
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={event => {
            // No trigger to return to: the focus goes to the tab that is active now.
            event.preventDefault()
            containerRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus()
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{fillLabel(l.deleteTitle, {view: deleting?.label ?? ''})}</AlertDialogTitle>
            <AlertDialogDescription>{l.deleteDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{l.cancel}</AlertDialogCancel>
            <AlertDialogAction
              tone="destructive"
              onClick={() => {
                if (deleting !== null) collection.deleteView?.(deleting.id)
              }}
            >
              {l.deleteConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface ViewNameFormProps {
  initial: string
  submitLabel: string
  labels: ViewTabsLabels
  onSubmit: (name: string) => void
  onCancel: () => void
}

function ViewNameForm({initial, submitLabel, labels, onSubmit, onCancel}: ViewNameFormProps) {
  const [name, setName] = useState(initial)
  const id = useId()
  const trimmed = name.trim()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (trimmed !== '') onSubmit(trimmed)
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="caption font-medium text-muted-foreground">
          {labels.viewName}
        </label>
        <TextField id={id} className="h-8 body-sm" value={name} onChange={event => setName(event.target.value)} autoComplete="off" />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="xs" onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button type="submit" size="xs" disabled={trimmed === ''}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
