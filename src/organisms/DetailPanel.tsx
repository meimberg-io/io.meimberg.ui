'use client'

// DetailPanel — one record in the detail area of a list with detail (ST-02).
// From top to bottom: header with identifier, title and status, "open fully"
// and close; the record's actions; the fields and the app's content; in
// explicit mode the error overview above the fields and the save bar at the
// bottom, which stays in view while the body scrolls.
//
// With `form` the fields edit and save as the record page of the same record
// does (R-17): what the definitions mark `editable`, quiet in field mode, open
// with a save bar in explicit mode. With `fields` and `record` they only show.
//
// Inside a `ListDetailPage` the panel reads the page: close and "open fully"
// default to the page's, and in the work-through variant every action moves to
// the next entry once it is done. An action with `shortcut` runs on its key
// while the focus is not in an input or in another dialog; a button for it
// runs through the button, so its busy state shows.

import {useMemo, useRef, type ReactNode} from 'react'
import type {FieldValues} from 'react-hook-form'
import {IconButton} from '../atoms/IconButton'
import {RecordFormProvider} from '../hooks/form-context'
import {Kbd} from '../particles/Kbd'
import {useListDetail} from '../hooks/list-detail-context'
import {useActionShortcuts} from '../hooks/use-shortcuts'
import {useRecordForm} from '../hooks/use-record-form'
import {useLabels} from '../i18n/context'
import {defaultLabels as tableLabels} from '../internal/data-table/labels'
import {ErrorBlock} from '../internal/data-table/StateBlocks'
import {visibleActions, type Action} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import type {DetailPanelLabels, DetailPanelProps, RecordForm, RecordSave} from '../lib/record-components'
import type {RecordFieldsLayout} from '../lib/record'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {Form} from './Form'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {MetaItems, shownMetaItems} from './MetaRow'
import {RecordFields} from './RecordFields'
import {SaveBar} from '../molecules/SaveBar'
import {CloseIcon, Maximize2} from '../particles/icons'
import {Skeleton} from '../ui/skeleton'

export type {DetailPanelLabels, DetailPanelProps} from '../lib/record-components'

export const DEFAULT_DETAIL_PANEL_LABELS: DetailPanelLabels = {
  openFull: 'Open fully',
  close: 'Close',
  region: 'Detail',
}

/** Actions shown as buttons beside the primary one; the rest moves into the menu. */
const MAX_SECONDARY_ACTIONS = 2

export function DetailPanel<Row, Values extends FieldValues, Output>(props: DetailPanelProps<Row, Values, Output>) {
  const {title, identifier, status, entries, layout = 'property', actions, actionsAlign = 'start', content, loading = false, error = null, linkComponent, labels} = props
  const l = useLabels('detailPanel', DEFAULT_DETAIL_PANEL_LABELS, labels)
  const errorLabels = useLabels('dataTable', tableLabels)
  const page = useListDetail()
  const regionRef = useRef<HTMLElement>(null)

  const fullHref = props.fullHref ?? page?.fullHref
  // A link the panel names wins over the page's callback, as the panel's own props win everywhere.
  const onOpenFull = props.onOpenFull ?? (props.fullHref === undefined ? page?.onOpenFull : undefined)
  const onClose = props.onClose ?? page?.close
  const onDone = page?.workThrough ? page.advance : undefined
  const shown = useMemo(() => visibleActions(actions), [actions])
  useActionShortcuts(shown, {ref: regionRef, id: 'detail', label: l.region, onDone})

  const openFull: Action | null = onOpenFull
    ? {id: 'open-full', label: l.openFull, icon: Maximize2, run: onOpenFull}
    : fullHref !== undefined
      ? {id: 'open-full', label: l.openFull, icon: Maximize2, href: fullHref}
      : null

  let body: ReactNode
  if (error) body = <ErrorBlock error={error} labels={errorLabels} />
  else if (loading) body = <BodySkeleton />
  else if (props.form) body = null
  else body = <ReadOnlyFields fields={props.fields} record={props.record} entries={entries} layout={layout} />

  const header = (
    <header data-slot="detail-header" className="surface-card-head flex items-start gap-2 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {identifier != null && identifier !== false && <p className="caption text-muted-foreground">{identifier}</p>}
        <h2 className="heading-3 break-words text-foreground">{title}</h2>
        {shownMetaItems(status).length > 0 && (
          <div data-slot="detail-status" className="caption flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <MetaItems items={status} linkComponent={linkComponent} />
          </div>
        )}
      </div>
      <div className="-mr-1 flex shrink-0 items-center gap-1">
        {openFull && <ActionButton action={openFull} iconOnly linkComponent={linkComponent} />}
        {onClose && (
          <IconButton aria-label={l.close} title={l.close} onClick={onClose}>
            <CloseIcon aria-hidden />
          </IconButton>
        )}
      </div>
    </header>
  )
  const actionBar = shown.length > 0 && !error && <PanelActions actions={shown} align={actionsAlign} onDone={onDone} linkComponent={linkComponent} />
  return (
    <section ref={regionRef} aria-label={l.region} data-slot="detail-panel" className="flex min-h-0 flex-1 flex-col">
      {header}
      {actionBar}
      {props.form && !error && !loading ? (
        <FormBody form={props.form} entries={entries} layout={layout} content={content} />
      ) : (
        <div data-slot="detail-body" className="min-h-0 flex-1 overflow-y-auto p-4">
          {body}
          {!error && !loading && content != null && content !== false && <div data-slot="detail-content" className="mt-4">{content}</div>}
        </div>
      )}
    </section>
  )
}

interface FormBodyProps<Row, Values extends FieldValues, Output> {
  form: RecordForm<Row, Values, Output>
  entries: readonly FieldEntry[] | undefined
  layout: Exclude<RecordFieldsLayout, 'chips'>
  content: ReactNode
}

function FormBody<Row, Values extends FieldValues, Output>({form, entries, layout, content}: FormBodyProps<Row, Values, Output>) {
  const explicit = form.saveMode === 'explicit'
  const placed = entries ?? form.fields.map(field => field.id)
  return (
    <Form form={form} className="flex min-h-0 flex-1 flex-col">
      <div data-slot="detail-body" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {explicit && <FormErrorSummary />}
        <RecordFields fields={placed} layout={layout} />
        {content != null && content !== false && <div data-slot="detail-content">{content}</div>}
      </div>
      {explicit && <SaveBar position="static" />}
    </Form>
  )
}

/** The read view saves nothing; the form only carries the values to the fields. */
const NO_SAVE: RecordSave<FieldValues, FieldValues> = {mode: 'field', saveField: () => ({ok: true})}

interface ReadOnlyFieldsProps<Row> {
  fields: readonly FieldDefinition<Row>[]
  record: Row
  entries: readonly FieldEntry[] | undefined
  layout: Exclude<RecordFieldsLayout, 'chips'>
}

/** The fields of a record shown as a record page shows read-only fields: through a form that never saves. */
function ReadOnlyFields<Row>({fields, record, entries, layout}: ReadOnlyFieldsProps<Row>) {
  const form = useRecordForm<Row, FieldValues>({fields, record, save: NO_SAVE, leaveGuard: false})
  return (
    <RecordFormProvider form={form}>
      <RecordFields fields={entries ?? fields.map(field => field.id)} layout={layout} mode="read" />
    </RecordFormProvider>
  )
}

function BodySkeleton() {
  return (
    <div aria-hidden data-slot="detail-skeleton" className="flex flex-col gap-3">
      {[0, 1, 2, 3].map(index => (
        <div key={index} className="grid grid-cols-[140px_minmax(0,1fr)] gap-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  )
}

interface PanelActionsProps {
  actions: Action[]
  align: 'start' | 'split'
  onDone: (() => void) | undefined
  linkComponent: ActionLinkComponent | undefined
}

/**
 * The first action is the primary button, up to two more are grey filled buttons, the rest sits in a menu; split,
 * the actions marked `primary` lead at the left and the others stand at the right. The bar
 * gives the buttons as much room above and below as the rhythm of the panel (12 px), not only the gap between them.
 */
function PanelActions({actions, align, onDone, linkComponent}: PanelActionsProps) {
  const marked = align === 'split' ? actions.filter(action => action.primary === true) : []
  const leading = marked.length > 0 ? marked : actions.slice(0, 1)
  const others = actions.filter(action => !leading.includes(action))
  const secondary = others.slice(0, MAX_SECONDARY_ACTIONS)
  const overflow = others.slice(MAX_SECONDARY_ACTIONS)
  const slot = (action: Action, primaryAction: boolean) => (
    <span key={action.id} data-action-id={action.id} className="inline-flex items-center gap-1">
      <ActionButton action={action} variant="solid" tone={primaryAction ? undefined : 'neutral'} size="md" linkComponent={linkComponent} onDone={onDone} />
      {action.shortcut && <Kbd shortcut={action.shortcut} aria-hidden />}
    </span>
  )
  return (
    <div data-slot="detail-actions" className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
      {leading.map(action => slot(action, true))}
      {align === 'split' ? (
        <div data-slot="detail-actions-end" className="ml-auto flex flex-wrap items-center gap-2">
          {secondary.map(action => slot(action, false))}
          <ActionMenu actions={overflow} linkComponent={linkComponent} onDone={onDone} />
        </div>
      ) : (
        <>
          {secondary.map(action => slot(action, false))}
          <ActionMenu actions={overflow} linkComponent={linkComponent} onDone={onDone} />
        </>
      )}
    </div>
  )
}
