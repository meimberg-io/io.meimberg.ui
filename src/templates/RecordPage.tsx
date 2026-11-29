'use client'

// RecordPage — the page type ST-03: one record in full. Zones from top to
// bottom: back link and paging in the list context (R-15), the record header
// (identifier, title, status, meta, actions), banner, KPI tiles, then the main
// area in sections beside the property column, the sections placed `below`
// across the width of the page, then the history. Below `lg` the property
// column stands under the main area and above the history (R-26). Slots only.
//
// Sections (R-16) stand one below the other up to seven; from the eighth they
// are grouped into tabs, sections with the same `tab` in one. Panels of
// inactive tabs stay mounted and hidden, so a field in a closed tab keeps its
// element: the error overview finds the tab through the field's section or,
// for content such as child rows, through the panel that holds its element,
// and opens it before the focus moves there.
//
// Saving follows the form (R-17). Per field: no save bar. Explicitly: the
// error overview above the sections and the save bar at the bottom of the
// scrolling area. Leaving with unsaved changes asks, by link, by the
// shortcuts and through `onClick`/`onNavigate` targets. Without a form the
// page reads: its fields come from `fields` and `record` through a form that
// never saves and edits nothing, and no `<form>` element stands around them.
//
// Shortcuts: J next and K previous record, Escape back to the list. They act
// only while the focus is not in an input, a grid or an open layer, and go
// through the same link or button a click would.

import {
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import {useController, type FieldValues} from 'react-hook-form'
import {Button} from '../atoms/Button'
import {IconButton} from '../atoms/IconButton'
import {TextField} from '../atoms/TextField'
import {RecordFormProvider, recordFormShared, useRecordFormSections, type AnyRecordForm} from '../hooks/form-context'
import {useLinkComponent} from '../hooks/link-context'
import {useRecordForm} from '../hooks/use-record-form'
import {useLabels, useUiLocale} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {isFieldEditable, type FieldDefinition} from '../lib/fields'
import {formatNumber} from '../lib/format'
import {requestLeave} from '../lib/leave-guard'
import {
  recordSectionLayout,
  sectionOfField,
  tabOfSection,
  type RecordBack,
  type RecordPaging,
  type RecordPagingTarget,
  type RecordSection,
  type RecordSectionLayout,
  type RecordSectionWidth,
  type RecordTab,
} from '../lib/record'
import type {RecordFieldLabels, RecordPageBaseProps, RecordPageLabels, RecordPageProps, RecordProperties, RecordSave} from '../lib/record-components'
import {formatShortcut} from '../lib/shortcut'
import {ActionButton, type ActionLinkComponent} from '../molecules/ActionButton'
import {ActionMenu} from '../molecules/ActionMenu'
import {EmptyState} from '../molecules/EmptyState'
import {Form} from '../molecules/Form'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {DEFAULT_RECORD_FIELD_LABELS, RecordFieldScope} from '../molecules/RecordField'
import {RecordFields} from '../molecules/RecordFields'
import {SaveBar} from '../molecules/SaveBar'
import {ActionInputForm} from '../organisms/ActionInputForm'
import {CollectionSection} from '../organisms/CollectionSection'
import {RecordHistory} from '../organisms/RecordHistory'
import {PageContainer} from '../particles/PageContainer'
import {AlertTriangle, ArrowLeft, ChevronDown, ChevronUp, FileQuestion} from '../particles/icons'
import {useOverflow} from '../internal/collection/use-overflow'
import {Card} from '../ui/card'
import {DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger} from '../ui/dropdown-menu'
import {Skeleton} from '../ui/skeleton'
import {Page} from './Page'

export type {RecordPageBaseProps, RecordPageLabels, RecordPageProps, RecordProperties} from '../lib/record-components'

export const DEFAULT_RECORD_PAGE_LABELS: RecordPageLabels = {
  back: 'Back',
  previous: 'Previous',
  next: 'Next',
  position: '{position} / {total}',
  properties: 'Properties',
  sections: 'Sections',
  loading: 'Loading',
  notFoundTitle: 'This entry was not found',
  notFoundDescription: 'It was deleted or the address is wrong.',
  errorTitle: 'The entry could not be loaded',
  errorDescription: 'Try again in a moment.',
  retry: 'Try again',
  more: 'More',
  tabErrors: 'has errors',
}

/** Actions shown as buttons in a section header; the rest moves into the menu. */
const MAX_SECTION_ACTIONS = 2

const SECTION_WIDTH: Record<RecordSectionWidth, string> = {
  full: 'lg:col-span-12',
  threeQuarters: 'lg:col-span-9',
  twoThirds: 'lg:col-span-8',
  half: 'lg:col-span-6',
  third: 'lg:col-span-4',
  quarter: 'lg:col-span-3',
}

const SHORTCUTS = {next: 'j', previous: 'k', back: 'Escape'} as const

type NavigationTarget = keyof typeof SHORTCUTS

/** Where a key belongs to the control holding the focus rather than to the page. */
const OWN_KEYS =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="combobox"], [role="grid"], [role="treegrid"], [role="listbox"], [role="menu"], [role="spinbutton"], [role="slider"]'

/** An open layer takes its keys itself: dialogs, menus, lists and popovers. */
const OPEN_LAYER = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]'

const TAB_CLASS =
  'relative -mb-px inline-flex h-9 shrink-0 cursor-pointer items-center border-b-2 border-transparent px-3 body-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-selected:border-primary aria-selected:text-foreground'

type PageState = 'error' | 'not-found' | 'loading' | null

export function RecordPage<Row, Values extends FieldValues, Output>(props: RecordPageProps<Row, Values, Output>) {
  const {form, fields, record, ...rest} = props
  if (form !== undefined) return <RecordPageView {...rest} form={form as unknown as AnyRecordForm} readOnly={false} />
  return <ReadOnlyRecordPage<Row> {...rest} fields={fields} record={record} />
}

/** The read view saves nothing; the form only carries the record's values to the fields. */
const NO_SAVE: RecordSave<FieldValues, FieldValues> = {mode: 'field', saveField: () => ({ok: true})}

const NO_FIELDS: readonly FieldDefinition<never>[] = []

interface ReadOnlyRecordPageProps<Row> extends RecordPageBaseProps<Row> {
  fields: readonly FieldDefinition<Row>[] | undefined
  record: Row | undefined
}

/** A page without a form: its fields read through a form that never saves and in which no field is editable. */
function ReadOnlyRecordPage<Row>({fields = NO_FIELDS as readonly FieldDefinition<Row>[], record, ...rest}: ReadOnlyRecordPageProps<Row>) {
  const readFields = useMemo(() => fields.map(field => ({...field, editable: false})), [fields])
  const form = useRecordForm<Row, FieldValues>({fields: readFields, record, save: NO_SAVE, leaveGuard: false})
  return <RecordPageView<Row> {...rest} form={form as unknown as AnyRecordForm} readOnly />
}

interface RecordPageViewProps<Row> extends RecordPageBaseProps<Row> {
  form: AnyRecordForm
  /** No form was given: no `<form>`, no leave guard, no error overview and no save bar. */
  readOnly: boolean
}

function RecordPageView<Row>({
  form,
  readOnly,
  title,
  titleField,
  identifier,
  status,
  actions,
  paging = null,
  back,
  kpis,
  sections,
  properties,
  history,
  tab,
  onTabChange,
  loading = false,
  notFound = false,
  error = null,
  labels,
  description,
  leading,
  meta,
  linkComponent,
  aboveHeader,
  framedHeader,
  banner,
  contained = true,
  className,
  ...rest
}: RecordPageViewProps<Row>) {
  const l = useLabels('recordPage', DEFAULT_RECORD_PAGE_LABELS, labels)
  const fieldLabels = useLabels('recordField', DEFAULT_RECORD_FIELD_LABELS)
  const layout = useMemo(() => recordSectionLayout(sections), [sections])
  useRecordFormSections(form, sections, layout)
  const state: PageState = error !== null ? 'error' : notFound ? 'not-found' : loading ? 'loading' : null

  const tabs = layout.kind === 'tabs' ? layout.tabs : null
  const [ownTab, setOwnTab] = useState<string | null>(null)
  const requestedTab = tab ?? ownTab
  const activeTab = tabs === null ? null : (tabs.find(candidate => candidate.id === requestedTab) ?? tabs[0]).id
  const selectTab = useCallback(
    (id: string) => {
      setOwnTab(id)
      onTabChange?.(id)
    },
    [onTabChange],
  )
  useReveal(form, sections, layout, activeTab, selectTab)
  // `form` changes with its errors; the tabs read the elements the last render registered.
  const errorTabs = useMemo(() => {
    const marked = new Set<string>()
    if (layout.kind === 'stack') return marked
    for (const entry of form.errors) {
      const tabId = entry.name === null ? null : tabOfField(form, sections, layout, entry.name)
      if (tabId !== null) marked.add(tabId)
    }
    return marked
  }, [form, sections, layout])

  const navigation = useRef<HTMLDivElement>(null)
  useNavigationShortcuts(navigation)

  const titleError = titleField === undefined || state !== null ? undefined : form.errors.find(entry => entry.name === titleField)?.message
  const titleErrorId = useId()
  const hasTitle = title != null && title !== false && title !== ''
  const titleNode = (
    <>
      {identifier != null && identifier !== false && (
        <>
          <span data-slot="identifier" className="mr-1.5 font-normal tabular-nums text-muted-foreground">
            {identifier}
          </span>{' '}
        </>
      )}
      {state === 'loading' && !hasTitle ? (
        <Skeleton data-slot="title-placeholder" className="inline-block h-7 w-64 max-w-full align-middle" />
      ) : titleField !== undefined && state === null ? (
        <RecordTitle form={form} name={titleField} fallback={title} errorId={titleError === undefined ? undefined : titleErrorId} labels={fieldLabels} />
      ) : (
        title
      )}
    </>
  )
  const headerDescription =
    titleError === undefined ? (
      description
    ) : (
      <>
        <span id={titleErrorId} data-slot="title-error" className="block text-destructive-text">
          {titleError}
        </span>
        {description}
      </>
    )
  const hasMeta = (status != null && status !== false) || (meta != null && meta !== false)

  const recordBody = (
    <RecordBody
      sections={sections}
      tabs={tabs}
      activeTab={activeTab}
      errorTabs={errorTabs}
      onSelectTab={selectTab}
      properties={properties}
      history={history === undefined ? null : <RecordHistory {...history} />}
      linkComponent={linkComponent}
      labels={l}
    />
  )
  const hasNavigation = back !== undefined || paging !== null
  const body = (
    <>
      {hasNavigation && (
        <RecordNavigation ref={navigation} back={back} paging={paging} linkComponent={linkComponent} labels={l} />
      )}
      <Page
        contained={false}
        title={titleNode}
        description={headerDescription}
        leading={leading}
        meta={state === null && hasMeta ? <>{status}{meta}</> : undefined}
        actions={state === null ? actions : undefined}
        linkComponent={linkComponent}
        aboveHeader={aboveHeader}
        framedHeader={framedHeader}
        banner={banner}
      >
        {state === null ? (
          <div data-slot="record-content" className="flex flex-col gap-6">
            {kpis != null && kpis !== false && (
              <div data-slot="kpis" className="empty:hidden">
                {kpis}
              </div>
            )}
            {readOnly ? (
              <RecordFormProvider form={form}>
                <RecordFieldScope edits="editable">{recordBody}</RecordFieldScope>
              </RecordFormProvider>
            ) : (
              <Form form={form} className="flex flex-col gap-6">
                <RecordFieldScope edits="editable">
                  {form.saveMode === 'explicit' && <FormErrorSummary />}
                  {recordBody}
                  {form.saveMode === 'explicit' && <SaveBar />}
                </RecordFieldScope>
              </Form>
            )}
          </div>
        ) : (
          <RecordState state={state} error={error} hasProperties={properties !== undefined} labels={l} />
        )}
      </Page>
    </>
  )

  return contained ? (
    <PageContainer data-slot="record-page" data-state={state ?? undefined} className={className} {...rest}>
      {body}
    </PageContainer>
  ) : (
    <div data-slot="record-page" data-state={state ?? undefined} className={className} {...rest}>
      {body}
    </div>
  )
}

// --- Reveal a field in a closed tab -------------------------------------------

/**
 * Opens the tab that holds a field before `focusField` moves the focus there: the tab of the field's section, else
 * the tab whose panel holds the field's element or the element of the field it lies inside, e.g. a cell of rows.
 */
function useReveal(
  form: AnyRecordForm,
  sections: readonly RecordSection[],
  layout: RecordSectionLayout,
  activeTab: string | null,
  selectTab: (id: string) => void,
) {
  const latest = useRef({form, sections, layout, activeTab, selectTab})
  useLayoutEffect(() => {
    latest.current = {form, sections, layout, activeTab, selectTab}
  })
  const {registerReveal} = form
  useEffect(
    () =>
      registerReveal(name => {
        const current = latest.current
        const tabId = tabOfField(current.form, current.sections, current.layout, name)
        if (tabId !== null && tabId !== current.activeTab) current.selectTab(tabId)
      }),
    [registerReveal],
  )
}

/** The tab that holds a field; `null` without tabs or for a field outside the sections, e.g. in the property column. */
function tabOfField(form: AnyRecordForm, sections: readonly RecordSection[], layout: RecordSectionLayout, name: string): string | null {
  if (layout.kind === 'stack') return null
  const sectionId = sectionOfField(sections, name)
  return sectionId === null ? tabOfElement(form, name) : tabOfSection(layout, sectionId)
}

function tabOfElement(form: AnyRecordForm, name: string): string | null {
  const elements = recordFormShared(form).elements
  let candidate: string | null = name
  while (candidate !== null) {
    const element = elements.get(candidate)
    if (element !== undefined && element.isConnected) {
      return element.closest<HTMLElement>('[data-record-tab]')?.dataset.recordTab ?? null
    }
    const dot = candidate.lastIndexOf('.')
    candidate = dot < 0 ? null : candidate.slice(0, dot)
  }
  return null
}

// --- Shortcuts ----------------------------------------------------------------

function navigationTargetOf(event: KeyboardEvent): NavigationTarget | null {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return null
  const key = event.key === 'Escape' ? 'Escape' : event.shiftKey ? null : event.key.toLowerCase()
  const target = (Object.keys(SHORTCUTS) as NavigationTarget[]).find(candidate => SHORTCUTS[candidate] === key)
  if (target === undefined) return null
  if (event.target instanceof Element && event.target.closest(OWN_KEYS) !== null) return null
  if (document.querySelector(OPEN_LAYER) !== null) return null
  return target
}

/** J, K and Escape click the navigation's next, previous and back control while the page holds the keys. */
function useNavigationShortcuts(navigation: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = navigationTargetOf(event)
      if (target === null) return
      const control = navigation.current?.querySelector<HTMLElement>(`[data-record-nav="${target}"]`)
      if (control === null || control === undefined || control.matches(':disabled, [aria-disabled="true"]')) return
      event.preventDefault()
      control.click()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigation])
}

// --- Back link and paging (R-15) ----------------------------------------------

interface RecordNavigationProps {
  ref: RefObject<HTMLDivElement | null>
  back: RecordBack | undefined
  paging: RecordPaging | null
  linkComponent: ActionLinkComponent | undefined
  labels: RecordPageLabels
}

function RecordNavigation({ref, back, paging, linkComponent, labels: l}: RecordNavigationProps) {
  const locale = useUiLocale()
  const Link = useLinkComponent(linkComponent)
  return (
    <div ref={ref} data-slot="record-navigation" className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {back !== undefined ? <BackControl back={back} Link={Link} label={back.label ?? l.back} /> : <span />}
      {paging !== null && (
        <div data-slot="paging" className="flex items-center gap-1">
          <span className="caption mr-1 tabular-nums text-muted-foreground">
            {fillLabel(l.position, {
              position: formatNumber(paging.position, {locale}),
              total: formatNumber(paging.total, {locale}),
            })}
          </span>
          <PagingControl kind="previous" target={paging.previous} paging={paging} Link={Link} label={l.previous} />
          <PagingControl kind="next" target={paging.next} paging={paging} Link={Link} label={l.next} />
        </div>
      )}
    </div>
  )
}

function BackControl({back, Link, label}: {back: RecordBack; Link: ActionLinkComponent; label: string}) {
  const shared = {
    'data-record-nav': 'back',
    'aria-keyshortcuts': 'Escape',
    title: `${label} (${formatShortcut('esc')})`,
  }
  const content = (
    <>
      <ArrowLeft aria-hidden />
      {label}
    </>
  )
  if (back.href !== undefined) {
    return (
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={back.href} onClick={back.onClick} {...shared}>
          {content}
        </Link>
      </Button>
    )
  }
  const onClick = back.onClick
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2"
      disabled={onClick === undefined}
      onClick={() => {
        void requestLeave().then(leave => {
          if (leave) onClick?.()
        })
      }}
      {...shared}
    >
      {content}
    </Button>
  )
}

interface PagingControlProps {
  kind: 'previous' | 'next'
  target: RecordPagingTarget | null
  paging: RecordPaging
  Link: ActionLinkComponent
  label: string
}

function PagingControl({kind, target, paging, Link, label}: PagingControlProps) {
  const shortcut = SHORTCUTS[kind]
  const shared = {
    'data-record-nav': kind,
    'aria-label': label,
    'aria-keyshortcuts': shortcut.toUpperCase(),
    title: `${label} (${formatShortcut(shortcut)})`,
  }
  const icon = kind === 'previous' ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />
  if (target?.href !== undefined) {
    return (
      <IconButton asChild variant="outline">
        <Link href={target.href} {...shared}>
          {icon}
        </Link>
      </IconButton>
    )
  }
  const navigate = paging.onNavigate
  return (
    <IconButton
      variant="outline"
      disabled={target === null || navigate === undefined}
      onClick={() => {
        if (target === null) return
        void requestLeave().then(leave => {
          if (leave) navigate?.(target.id)
        })
      }}
      {...shared}
    >
      {icon}
    </IconButton>
  )
}

// --- Title edited in place ----------------------------------------------------

interface RecordTitleProps {
  form: AnyRecordForm
  name: string
  fallback: ReactNode
  errorId: string | undefined
  labels: RecordFieldLabels
}

function editsTitle(field: FieldDefinition<unknown>, record: unknown): boolean {
  return record === undefined ? field.editable !== undefined && field.editable !== false : isFieldEditable(field, record)
}

/**
 * The title as the field `name`: it reads as the heading and becomes an input on click, Enter or F2. Enter and
 * leaving it commit, which saves the field in field mode; Escape restores the value it opened with.
 */
function RecordTitle({form, name, fallback, errorId, labels: l}: RecordTitleProps) {
  const definition = form.fields.find(candidate => candidate.id === name)
  if (definition === undefined) throw new Error(`No field "${name}" among the fields of the form.`)
  const {field, fieldState} = useController({name, control: form.methods.control})
  const [editing, setEditing] = useState(false)
  // Set before the input unmounts, so a blur while it leaves the document does not finish a second time.
  const editingRef = useRef(false)
  const openedWith = useRef<unknown>(undefined)
  const refocus = useRef(false)
  const textRef = useRef<HTMLButtonElement | null>(null)
  const fieldRef = field.ref

  const register = useCallback(
    (element: HTMLElement | null) => {
      fieldRef(element)
      const elements = recordFormShared(form).elements
      if (element === null) {
        if (elements.get(name)?.isConnected === false) elements.delete(name)
      } else elements.set(name, element)
    },
    [fieldRef, form, name],
  )
  const registerText = useCallback(
    (element: HTMLButtonElement | null) => {
      textRef.current = element
      register(element)
    },
    [register],
  )

  useEffect(() => {
    if (editing || !refocus.current) return
    refocus.current = false
    textRef.current?.focus()
  }, [editing])

  const value = typeof field.value === 'string' ? field.value : ''
  const invalid = fieldState.error !== undefined
  const editable = editsTitle(definition, form.record)

  if (!editable) {
    return (
      <span ref={register} tabIndex={-1} data-slot="record-title" className="min-w-0 break-words outline-none">
        {value === '' ? fallback : value}
      </span>
    )
  }

  const finish = (commit: boolean, focusText: boolean) => {
    if (!editingRef.current) return
    editingRef.current = false
    refocus.current = focusText
    setEditing(false)
    if (commit && form.saveMode === 'field') void form.commitField(name)
  }

  if (editing) {
    return (
      <TextField
        ref={register}
        autoFocus
        data-slot="record-title"
        aria-label={definition.label}
        aria-invalid={invalid || undefined}
        aria-describedby={errorId}
        value={value}
        // As wide as its text, so the input does not shrink the title to a few words while it is edited.
        style={{width: `${Math.max(value.length, 12) + 2}ch`}}
        className="heading-1 h-auto min-w-0 max-w-full py-0.5"
        onChange={event => form.setFieldValue(name, event.target.value)}
        onBlur={() => finish(true, false)}
        onKeyDown={(event: ReactKeyboardEvent<HTMLInputElement>) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            finish(true, true)
          } else if (event.key === 'Escape') {
            event.preventDefault()
            form.setFieldValue(name, openedWith.current)
            finish(false, true)
          }
        }}
      />
    )
  }

  const start = () => {
    openedWith.current = field.value
    editingRef.current = true
    setEditing(true)
  }
  return (
    <button
      ref={registerText}
      type="button"
      data-slot="record-title"
      title={fillLabel(l.edit, {field: definition.label})}
      aria-invalid={invalid || undefined}
      aria-describedby={errorId}
      className={cn(
        '-mx-1 min-w-0 cursor-text rounded-md px-1 text-left break-words outline-none',
        'hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring',
        'aria-invalid:ring-1 aria-invalid:ring-destructive',
      )}
      onClick={start}
      onKeyDown={event => {
        if (event.key !== 'F2') return
        event.preventDefault()
        start()
      }}
    >
      {value === '' ? <span className="text-muted-foreground">{definition.label}</span> : value}
    </button>
  )
}

// --- Main area, property column, history ---------------------------------------

interface RecordBodyProps {
  sections: readonly RecordSection[]
  tabs: RecordTab[] | null
  activeTab: string | null
  /** Tabs whose sections hold a field with an error. */
  errorTabs: ReadonlySet<string>
  onSelectTab: (id: string) => void
  properties: RecordProperties | undefined
  history: ReactNode
  linkComponent: ActionLinkComponent | undefined
  labels: RecordPageLabels
}

function RecordBody({sections, tabs, activeTab, errorTabs, onSelectTab, properties, history, linkComponent, labels: l}: RecordBodyProps) {
  const propertiesId = useId()
  const aside = properties !== undefined
  const byId = new Map(sections.map(section => [section.id, section]))
  const isBelow = (id: string) => byId.get(id)?.placement === 'below'
  const below = sections.some(section => section.placement === 'below')
  const grid = (ids: readonly string[]) => (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {ids.map(id => {
        const section = byId.get(id) as RecordSection
        return <SectionView key={id} section={section} linkComponent={linkComponent} />
      })}
    </div>
  )
  const mainOf = (ids: readonly string[]) => ids.filter(id => !isBelow(id))
  const belowOf = (ids: readonly string[]) => ids.filter(isBelow)

  return (
    <div
      data-slot="record-body"
      data-properties={aside || undefined}
      className={cn(
        'grid grid-cols-1 gap-6',
        aside && 'lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]',
        aside && (below ? 'lg:grid-rows-[auto_auto_1fr]' : 'lg:grid-rows-[auto_1fr]'),
      )}
    >
      <div data-slot="record-main" className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-1">
        {tabs === null ? (
          grid(mainOf(sections.map(section => section.id)))
        ) : (
          <SectionTabs tabs={tabs} activeTab={activeTab as string} errorTabs={errorTabs} onSelect={onSelectTab} labels={l}>
            {current => grid(mainOf(current.sectionIds))}
          </SectionTabs>
        )}
      </div>
      {aside && (
        <aside
          data-slot="record-properties"
          aria-labelledby={propertiesId}
          className={cn('min-w-0 lg:col-start-2 lg:row-start-1 lg:self-start', !below && 'lg:row-span-2')}
        >
          <Card className="flex flex-col gap-4 p-4 md:p-5">
            <h2 id={propertiesId} className="heading-3 text-foreground">
              {properties.title ?? l.properties}
            </h2>
            <RecordFields fields={properties.fields} layout="inline" />
            {properties.content}
          </Card>
        </aside>
      )}
      {below && (
        <div data-slot="record-below" className="min-w-0 lg:col-span-full lg:col-start-1 lg:row-start-2">
          {tabs === null
            ? grid(belowOf(sections.map(section => section.id)))
            : tabs.map(current => {
                const ids = belowOf(current.sectionIds)
                return ids.length === 0 ? null : (
                  <div key={current.id} data-record-tab={current.id} hidden={current.id !== activeTab}>
                    {grid(ids)}
                  </div>
                )
              })}
        </div>
      )}
      {history !== null && (
        <div data-slot="record-history-zone" className={cn('min-w-0 pt-2 lg:col-start-1', below ? 'lg:row-start-3' : 'lg:row-start-2')}>
          {history}
        </div>
      )}
    </div>
  )
}

interface SectionTabsProps {
  tabs: RecordTab[]
  activeTab: string
  errorTabs: ReadonlySet<string>
  onSelect: (id: string) => void
  labels: RecordPageLabels
  children: (tab: RecordTab) => ReactNode
}

/** The mark of a tab whose sections hold a field with an error; its text is part of the tab's name. */
function ErrorMark({label}: {label: string}) {
  return (
    <>
      <span aria-hidden data-slot="tab-error" className="size-1.5 shrink-0 rounded-full bg-destructive" />
      <span className="sr-only">, {label}</span>
    </>
  )
}

/**
 * The tabs of the main area in one line; tabs that do not fit move into a "more" menu, the open tab stays in the
 * line. Every panel stays mounted, the inactive ones hidden.
 */
function SectionTabs({tabs, activeTab, errorTabs, onSelect, labels: l, children}: SectionTabsProps) {
  const baseId = useId()
  const tabId = (id: string) => `${baseId}-tab-${id}`
  const panelId = (id: string) => `${baseId}-panel-${id}`
  const activeIndex = tabs.findIndex(current => current.id === activeTab)
  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({
    count: tabs.length,
    signature: `${tabs.map(current => `${current.label}\t${errorTabs.has(current.id)}`).join('\n')}\n${activeTab}`,
    pinned: activeIndex < 0 ? undefined : activeIndex,
  })
  const hiddenTabs = hidden.map(index => tabs[index])

  const moveFocus = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (step === 0 && event.key !== 'Home' && event.key !== 'End') return
    const buttons = [...(event.currentTarget.closest('[role="tablist"]')?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])]
    event.preventDefault()
    const current = buttons.indexOf(event.currentTarget)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (current + step + buttons.length) % buttons.length
    buttons[next]?.focus()
  }

  return (
    <div data-slot="record-tabs" className="flex flex-col gap-4">
      <div ref={containerRef} className="flex min-w-0 items-center gap-1 border-b border-border">
        <div role="tablist" aria-label={l.sections} data-overflow-list className="flex min-w-0 items-center gap-1 overflow-hidden">
          {tabs.map((current, index) => {
            if (visible !== null && !visible.includes(index)) return null
            const selected = current.id === activeTab
            return (
              <button
                key={current.id}
                id={tabId(current.id)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={selected ? panelId(current.id) : undefined}
                tabIndex={selected ? 0 : -1}
                data-tab={current.id}
                data-overflow-item={index}
                className={cn(TAB_CLASS, 'gap-1.5')}
                onKeyDown={moveFocus}
                onClick={() => {
                  if (!selected) onSelect(current.id)
                }}
              >
                <span className="max-w-48 truncate">{current.label}</span>
                {errorTabs.has(current.id) && <ErrorMark label={l.tabErrors} />}
              </button>
            )
          })}
        </div>
        {hiddenTabs.length > 0 && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="xs" data-overflow-more className="shrink-0">
                {l.more}
                {hiddenTabs.some(current => errorTabs.has(current.id)) && <ErrorMark label={l.tabErrors} />}
                <ChevronDown aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={activeTab} onValueChange={onSelect}>
                {hiddenTabs.map(current => (
                  <DropdownMenuRadioItem key={current.id} value={current.id} data-tab={current.id}>
                    <span className="min-w-0 flex-1 truncate">{current.label}</span>
                    {errorTabs.has(current.id) && <ErrorMark label={l.tabErrors} />}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {tabs.map(current => (
        <div
          key={current.id}
          id={panelId(current.id)}
          role="tabpanel"
          aria-labelledby={tabId(current.id)}
          data-record-tab={current.id}
          hidden={current.id !== activeTab}
        >
          {children(current)}
        </div>
      ))}
    </div>
  )
}

/** A framed `CollectionSection` is a card with heading and actions itself; the page does not frame it again. */
function framesItself(content: ReactNode): boolean {
  return isValidElement<{framed?: boolean}>(content) && content.type === CollectionSection && content.props.framed === true
}

function SectionView({section, linkComponent}: {section: RecordSection; linkComponent: ActionLinkComponent | undefined}) {
  const width = SECTION_WIDTH[section.width ?? 'full']
  if (section.action !== undefined) {
    return (
      <SectionFrame section={section} width={width} linkComponent={linkComponent}>
        <ActionInputForm action={section.action} />
      </SectionFrame>
    )
  }
  if (section.fields !== undefined) {
    return (
      <SectionFrame section={section} width={width} linkComponent={linkComponent}>
        <RecordFields fields={section.fields} columns={section.columns} layout={section.layout} presentation={section.presentation} />
        {section.content}
      </SectionFrame>
    )
  }
  if (section.framed === false || framesItself(section.content)) {
    return (
      <div id={section.id} data-slot="record-section" data-section={section.id} className={cn('min-w-0', width)}>
        {section.content}
      </div>
    )
  }
  return (
    <SectionFrame section={section} width={width} linkComponent={linkComponent}>
      {section.content}
    </SectionFrame>
  )
}

interface SectionFrameProps {
  section: RecordSection
  width: string
  linkComponent: ActionLinkComponent | undefined
  children: ReactNode
}

function SectionFrame({section, width, linkComponent, children}: SectionFrameProps) {
  const headingId = useId()
  const shown: Action[] = visibleActions(section.actions)
  const buttons = shown.slice(0, MAX_SECTION_ACTIONS)
  const overflow = shown.slice(MAX_SECTION_ACTIONS)
  return (
    <section id={section.id} data-slot="record-section" data-section={section.id} aria-labelledby={headingId} className={cn('min-w-0', width)}>
      <Card className="flex h-full flex-col gap-4 p-4 md:p-5">
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h2 id={headingId} className="heading-3 text-foreground">
              {section.title}
            </h2>
            {section.description !== undefined && <p className="body-sm mt-1 text-muted-foreground">{section.description}</p>}
          </div>
          {shown.length > 0 && (
            <div data-slot="actions" className="flex shrink-0 items-center gap-2">
              {buttons.map(action => (
                <ActionButton key={action.id} action={action} size="sm" variant={action.iconOnly ? undefined : 'outline'} linkComponent={linkComponent} />
              ))}
              <ActionMenu actions={overflow} linkComponent={linkComponent} />
            </div>
          )}
        </header>
        {children}
      </Card>
    </section>
  )
}

// --- Loading, not found, error (R-25) ----------------------------------------

interface RecordStateProps {
  state: Exclude<PageState, null>
  error: RecordPageProps<unknown, FieldValues, unknown>['error']
  hasProperties: boolean
  labels: RecordPageLabels
}

function RecordState({state, error, hasProperties, labels: l}: RecordStateProps) {
  if (state === 'loading') {
    return (
      <div
        role="status"
        aria-busy="true"
        data-slot="record-loading"
        className={cn('grid grid-cols-1 gap-6', hasProperties && 'lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]')}
      >
        <span className="sr-only">{l.loading}</span>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-56 w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
        {hasProperties && <Skeleton className="h-72 w-full rounded-lg" />}
      </div>
    )
  }
  if (state === 'not-found') {
    return (
      <EmptyState
        data-slot="record-not-found"
        icon={FileQuestion}
        titleAs="h2"
        title={l.notFoundTitle}
        description={l.notFoundDescription}
      />
    )
  }
  const retry = error?.onRetry
  return (
    <EmptyState
      role="alert"
      data-slot="record-error"
      icon={AlertTriangle}
      titleAs="h2"
      title={error?.title ?? l.errorTitle}
      description={error?.description ?? l.errorDescription}
      action={
        retry ? (
          <Button type="button" variant="outline" onClick={retry}>
            {l.retry}
          </Button>
        ) : undefined
      }
    />
  )
}
