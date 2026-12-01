'use client'

// The view bar of a list page (R-07, R-08, R-21): the views of the collection
// as tabs in two segment groups (E-12), the shipped views first, then the views
// of the user, each marked by a bookmark. A group is a grey track at 32 px, the
// active tab white with a light shadow, as the grouping beside it. Selecting a
// tab activates the view. While the state deviates from the active view, its
// tab carries a dot; discarding or saving the changes stands at the end of the
// toolbar's card (`ViewActions`). The active tab of a view of the user opens a
// menu with "Rename" and "Delete", and while the state deviates "Save as new
// view"; shipped views are readonly and have neither. While the collection
// takes the user's default view (`onUserDefaultViewChange` of `useCollection`),
// the active tab of every view opens the menu with "Set as default", checked on
// the view that is the default. Deleting asks first: a view cannot be brought
// back. Tabs that do not fit move into a "More" menu.
//
// A tab shows the number of rows of its view when the collection carries the
// numbers (`viewCounts` of `useCollection`); the number is part of the tab's
// accessible name. The bar follows the density of the collection's state.
//
// Resting state: with at most one view the bar renders nothing.

import {useLayoutEffect, useState, type KeyboardEvent} from 'react'
import {useCollectionContext} from '../hooks/collection-context'
import type {Collection} from '../hooks/use-collection'
import {useLabels, useUiLocale} from '../i18n/context'
import {defaultViewTabsLabels, fillLabel, type ViewTabsLabels} from '../internal/collection/labels'
import {SEGMENT_SM, SEGMENT_SM_ON, SEGMENT_TRACK_SM} from '../internal/segment-form'
import {useOverflow} from '../internal/collection/use-overflow'
import {ViewNameForm} from '../internal/collection/ViewNameForm'
import {cn} from '../lib/cn'
import type {IconComponent} from '../lib/variants'
import type {CollectionView} from '../lib/collection'
import {formatNumber} from '../lib/format'
import {Count} from '../particles/Count'
import {Bookmark, ChevronDown} from '../particles/icons'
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
import {Popover, PopoverAnchor, PopoverContent} from '../ui/popover'

export type {ViewTabsLabels}

/** The mark of a view of the user in its tab: the view's own icon, else a bookmark. */
function OwnViewIcon({icon: Icon = Bookmark}: {icon?: IconComponent}) {
  return <Icon aria-hidden data-slot="own-view" className="size-3.5 shrink-0" />
}

export interface ViewTabsProps {
  className?: string
  labels?: Partial<ViewTabsLabels>
  /** Hears how many tabs moved into "More", each time that number changes. */
  onOverflow?: (hidden: number) => void
}

export function ViewTabs({className, labels, onOverflow}: ViewTabsProps) {
  const collection = useCollectionContext()
  if (collection.views.length <= 1) return null
  return <ViewTabsBar collection={collection} className={className} labels={labels} onOverflow={onOverflow} />
}

const TAB_CLASS = cn(
  'relative inline-flex h-8 shrink-0 cursor-pointer items-center border-0 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  SEGMENT_SM,
  SEGMENT_SM_ON,
)

/** What a name form was asked for: renaming the view, or saving the changed state as a new view. */
interface NameRequest {
  view: CollectionView
  mode: 'rename' | 'saveAs'
}

interface ViewTabsBarProps extends ViewTabsProps {
  collection: Collection<unknown>
}

function ViewTabsBar({collection, className, labels, onOverflow}: ViewTabsBarProps) {
  const l = useLabels('viewTabs', defaultViewTabsLabels, labels)
  const locale = useUiLocale()
  const {activeView, dirty, viewCounts} = collection
  // The shipped views first, then those of the user: the two groups of tabs.
  const views = [...collection.views.filter(view => view.readonly), ...collection.views.filter(view => !view.readonly)]
  const firstOwn = views.findIndex(view => !view.readonly)
  const groups = [
    {key: 'shipped', from: 0, to: firstOwn < 0 ? views.length : firstOwn},
    {key: 'own', from: firstOwn < 0 ? views.length : firstOwn, to: views.length},
  ].filter(group => group.from < group.to)
  const compact = collection.state.density === 'compact'
  const countOf = (view: CollectionView) => {
    const count = viewCounts?.[view.id]
    if (count === undefined) return null
    return {value: count, text: fillLabel(count === 1 ? l.rowCountOne : l.rowCount, {count: formatNumber(count, {locale})})}
  }
  const activeIndex = activeView === null ? -1 : views.findIndex(view => view.id === activeView.id)

  const [menuView, setMenuView] = useState<string | null>(null)
  // The view "Rename" or "Save as new view" was chosen for. Its form opens once the menu has closed, so the two do not
  // compete for the focus.
  const [renameRequest, setRenameRequest] = useState<NameRequest | null>(null)
  // The form is anchored to the tab of its view and hands the focus back to it.
  const [renaming, setRenaming] = useState<(NameRequest & {tab: HTMLElement | null}) | null>(null)
  const [renamedTab, setRenamedTab] = useState<HTMLElement | null>(null)
  // The view "Delete" was chosen for. The question opens once the menu has closed, like the rename form.
  const [deleteRequest, setDeleteRequest] = useState<CollectionView | null>(null)
  const [deleting, setDeleting] = useState<CollectionView | null>(null)

  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({
    count: views.length,
    signature: `${views.map(view => `${view.label}\t${viewCounts?.[view.id] ?? ''}`).join('\n')}\n${activeView?.id ?? ''}\n${dirty}\n${compact}`,
    pinned: activeIndex < 0 ? undefined : activeIndex,
  })
  const hiddenViews = hidden.map(index => views[index])
  useLayoutEffect(() => onOverflow?.(hidden.length), [onOverflow, hidden.length])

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
  const hasMenu = (view: CollectionView) =>
    canEdit(view) || collection.setUserDefaultView !== undefined || (!view.readonly && dirty && collection.saveViewAs !== undefined)

  const renderTab = (view: CollectionView, index: number) => {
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
        {!view.readonly && <OwnViewIcon icon={view.icon} />}
        <span className="max-w-48 truncate">{view.label}</span>
        {count !== null && (
          <>
            <Count form="plain" value={count.value} aria-hidden className="font-normal" />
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
              element => element.dataset.view === renameRequest.view.id,
            )
            setRenamedTab(tab ?? null)
            setRenaming({...renameRequest, tab: tab ?? null})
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
          {!view.readonly && dirty && collection.saveViewAs && (
            <DropdownMenuItem onSelect={() => setRenameRequest({view, mode: 'saveAs'})}>{l.saveAs}</DropdownMenuItem>
          )}
          {canEdit(view) && collection.renameView && (
            <DropdownMenuItem
              onSelect={() => setRenameRequest({view, mode: 'rename'})}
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
  }

  return (
    <div data-slot="view-tabs" data-density={collection.state.density} className={cn('flex min-w-0 items-center', compact ? 'gap-2' : 'gap-3', className)}>
      <div ref={containerRef} className="flex min-w-0 flex-1 items-center gap-1">
        {views.length > 0 && (
          <div role="tablist" aria-label={l.tabs} data-overflow-list className="flex min-w-0 items-center gap-1.5 overflow-hidden">
            {groups.map(group => {
              const indexes = views.map((_, index) => index).filter(index => index >= group.from && index < group.to && (visible === null || visible.includes(index)))
              if (indexes.length === 0) return null
              return (
                <div key={group.key} role="none" data-slot="view-group" data-group={group.key} className={cn('flex min-w-0 items-center gap-0.5', SEGMENT_TRACK_SM)}>
                  {indexes.map(index => renderTab(views[index]!, index))}
                </div>
              )
            })}
          </div>
        )}
        {hiddenViews.length > 0 && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              {/* "More" in the form of the groups beside it: a grey track of 32 px with the label of a segment. */}
              <button type="button" data-overflow-more className={cn('inline-flex shrink-0 cursor-pointer items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', SEGMENT_TRACK_SM, SEGMENT_SM)}>
                {l.more}
                <ChevronDown aria-hidden className="size-3.5" />
              </button>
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
          aria-label={renaming?.mode === 'saveAs' ? l.saveAs : l.rename}
          className="w-72 p-3"
          onCloseAutoFocus={event => {
            event.preventDefault()
            renamedTab?.focus()
          }}
        >
          {renaming !== null && (
            <ViewNameForm
              initial={renaming.mode === 'rename' ? renaming.view.label : ''}
              submitLabel={renaming.mode === 'rename' ? l.applyRename : l.create}
              labels={l}
              onCancel={() => setRenaming(null)}
              onSubmit={name => {
                if (renaming.mode === 'rename') collection.renameView?.(renaming.view.id, name)
                else collection.saveViewAs?.(name)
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
