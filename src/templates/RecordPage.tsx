'use client'

// RecordPage — the page type ST-03: one record in full. Zones from top to
// bottom: back link and paging in the list context (R-15), the record header
// (identifier, title, status, meta, actions), banner, KPI tiles, then the main
// area in sections beside the property column, the sections placed `below`
// across the width of the page. Below `lg` the property column stands under
// the main area (R-26). The history is a section like any other. Slots only.
//
// Sections (R-16) stand one below the other up to seven; from the eighth they
// are grouped into tabs, sections with the same `tab` in one. With `areas`
// the sections stand under the headings of their areas, in rows on a grid of
// twelve columns or, in an area with `columns`, in columns whose cards stack;
// the tabs then count and label the areas. Panels of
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
// while the page is in front and the focus is not in an input or a grid of
// child rows, and go through the same link or button a click would.
//
// Surfaces: the page stands on the tinted ground, every section and the
// property column each in one card; the tabs are page chrome above the
// cards. The property column shows its fields as property rows.
//
// The head: a record whose fields have a priority (`role: 'priority'`) and a
// done flag (`role: 'done'`) leads its title with the tick-off circle in the
// colour of its priority; ticking it writes the done field as editing it would.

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
import type {CSSProperties} from 'react'
import type {FieldValues} from 'react-hook-form'
import {Button} from '../atoms/Button'
import {IconButton} from '../atoms/IconButton'
import {RecordFormProvider, recordFormShared, useRecordFormContext, useRecordFormSections, type AnyRecordForm} from '../hooks/form-context'
import {useLinkComponent} from '../hooks/link-context'
import {useRecordForm} from '../hooks/use-record-form'
import {useLabels, useUiLocale} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import type {FieldDefinition} from '../lib/fields'
import {fieldPlacementOf, type FieldEntry} from '../lib/form'
import {formatNumber} from '../lib/format'
import {requestLeave} from '../lib/leave-guard'
import {
  areaColumnCount,
  isSeparator,
  recordSectionLayout,
  sectionOfField,
  sectionsOfArea,
  tabOfSection,
  type RecordArea,
  type RecordAreaColumn,
  type RecordBack,
  type RecordFieldsSection,
  type RecordPaging,
  type RecordPagingTarget,
  type RecordSection,
  type RecordSectionEntry,
  type RecordSectionLayout,
  type RecordSectionWidth,
  type RecordTab,
} from '../lib/record'
import type {RecordPageBaseProps, RecordPageLabels, RecordPageProps, RecordProperties, RecordSave} from '../lib/record-components'
import {formatShortcut} from '../lib/shortcut'
import {useShortcutScope, type Shortcut} from '../hooks/use-shortcuts'
import {DEFAULT_SHORTCUT_LABELS} from '../internal/keyboard/labels'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {EmptyState} from '../molecules/EmptyState'
import {Form} from '../organisms/Form'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {DEFAULT_RECORD_FIELD_LABELS, RecordFieldScope} from '../molecules/RecordField'
import {RecordTitle} from '../internal/record-title'
import {RecordFields} from '../organisms/RecordFields'
import {SaveBar} from '../molecules/SaveBar'
import {ActionInputForm} from '../organisms/ActionInputForm'
import {CollectionSection} from '../organisms/CollectionSection'
import {RecordHistory} from '../organisms/RecordHistory'
import {PageContainer} from '../layout/PageContainer'
import {AlertTriangle, ArrowLeft, ChevronDown, ChevronUp, FileQuestion} from '../particles/icons'
import {useOverflow} from '../internal/collection/use-overflow'
import {RecordKpiStrip, RecordKpiTiles} from '../internal/record-kpis'
import {RecordTagsArea, splitTagEntries} from '../internal/record-tags'
import {SECTION_CARD, SECTION_CARD_BODY, SECTION_CARD_HEAD, SECTION_CARD_TITLE, SECTION_CARD_TITLE_LINE} from '../internal/section-card'
import {PriorityCheck} from '../atoms/PriorityCheck'
import {findFieldOption} from '../lib/field-format'
import {fieldRoleOf, isFieldEditable} from '../lib/fields'
import {priorityPressureOf} from '../internal/role-value'
import {useWatch} from 'react-hook-form'
import {DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger} from '../ui/dropdown-menu'
import {Skeleton} from '../ui/skeleton'
import {shownMetaItems} from '../organisms/MetaRow'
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
  kpiOf: 'of {value}',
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

const SHORTCUTS = {next: 'j', previous: 'k', back: 'escape'} as const

type NavigationTarget = keyof typeof SHORTCUTS

/** Child rows edited in a grid keep J and K for themselves. */
const OWN_KEYS = '[role="grid"], [role="treegrid"]'

const TAB_CLASS =
  'relative -mb-px inline-flex h-7.5 shrink-0 cursor-pointer items-center border-b-2 border-transparent px-3 body-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-selected:border-primary aria-selected:text-foreground'

type PageState = 'error' | 'not-found' | 'loading' | null

export function RecordPage<Row, Values extends FieldValues, Output>(props: RecordPageProps<Row, Values, Output>) {
  const {form, fields, record, ...rest} = props
  if (form !== undefined) return <RecordPageView {...rest} form={form as unknown as AnyRecordForm} readOnly={false} />
  return <ReadOnlyRecordPage<Row> {...rest} fields={fields} record={record} />
}

/** The read view saves nothing; the form only carries the record's values to the fields. */
const NO_SAVE: RecordSave<FieldValues, FieldValues> = {mode: 'field', saveField: () => ({ok: true})}

const NO_FIELDS: readonly FieldDefinition<never>[] = []

interface ReadOnlyRecordPageProps<Row> extends RecordPageBaseProps {
  fields: readonly FieldDefinition<Row>[] | undefined
  record: Row | undefined
}

/** A page without a form: its fields read through a form that never saves and in which no field is editable. */
function ReadOnlyRecordPage<Row>({fields = NO_FIELDS as readonly FieldDefinition<Row>[], record, ...rest}: ReadOnlyRecordPageProps<Row>) {
  const readFields = useMemo(() => fields.map(field => ({...field, editable: false})), [fields])
  const form = useRecordForm<Row, FieldValues>({fields: readFields, record, save: NO_SAVE, leaveGuard: false})
  return <RecordPageView {...rest} form={form as unknown as AnyRecordForm} readOnly />
}

interface RecordPageViewProps extends RecordPageBaseProps {
  form: AnyRecordForm
  /** No form was given: no `<form>`, no leave guard, no error overview and no save bar. */
  readOnly: boolean
}

function RecordPageView({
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
  areas,
  properties,
  tab,
  onTabChange,
  loading = false,
  notFound = false,
  error = null,
  labels,
  description,
  leading,
  eyebrow,
  visual,
  meta,
  linkComponent,
  aboveHeader,
  framedHeader,
  banner,
  contained = true,
  className,
  ...rest
}: RecordPageViewProps) {
  const l = useLabels('recordPage', DEFAULT_RECORD_PAGE_LABELS, labels)
  const fieldLabels = useLabels('recordField', DEFAULT_RECORD_FIELD_LABELS)
  const layout = useMemo(() => recordSectionLayout(sections, undefined, areas), [sections, areas])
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
  const headerMeta = [...shownMetaItems(status), ...shownMetaItems(meta)]

  const recordBody = (
    <RecordBody
      sections={sections}
      areas={areas}
      tabs={tabs}
      activeTab={activeTab}
      errorTabs={errorTabs}
      onSelectTab={selectTab}
      properties={properties}
      linkComponent={linkComponent}
      labels={l}
    />
  )
  const hasKpis = kpis !== undefined && kpis.length > 0
  // In a framed header the figures stand inside its card; otherwise as tiles above the sections.
  const strip = hasKpis && framedHeader === true
  const hasNavigation = back !== undefined || paging !== null
  const body = (
    <>
      {hasNavigation && (
        <RecordNavigation ref={navigation} back={back} paging={paging} linkComponent={linkComponent} labels={l} />
      )}
      {/* The header reads the form as well: its status and meta may place fields, e.g. a row of read-only chips. */}
      <RecordFormProvider form={form}>
        <Page
          contained={false}
          title={titleNode}
          titleLeading={state === null ? <RecordCheck form={form} title={title} titleField={titleField} readOnly={readOnly} /> : undefined}
          description={headerDescription}
          leading={leading}
          eyebrow={state === null ? eyebrow : undefined}
          visual={visual}
          meta={state === null && headerMeta.length > 0 ? headerMeta : undefined}
          actions={state === null ? actions : undefined}
          linkComponent={linkComponent}
          aboveHeader={aboveHeader}
          framedHeader={framedHeader}
          headerStrip={strip ? <RecordKpiStrip kpis={kpis} labels={l} /> : undefined}
          banner={banner}
        >
          {state === null ? (
            <div data-slot="record-content" className="flex flex-col gap-6">
              {hasKpis && !strip && <RecordKpiTiles kpis={kpis} labels={l} />}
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
      </RecordFormProvider>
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

// --- The tick-off circle of the head ---------------------------------------------

interface RecordCheckProps {
  form: AnyRecordForm
  title: ReactNode
  titleField: string | undefined
  readOnly: boolean
}

/**
 * The tick-off circle before the title: in the colour of the record's priority, checked while its done field holds.
 * Nothing without a field of each role or while the priority has no pressure. It ticks only where the done field
 * may be edited; a form that saves per field saves it at once.
 */
function RecordCheck({form, title, titleField, readOnly}: RecordCheckProps) {
  const priorityField = form.fields.find(field => fieldRoleOf(field) === 'priority')
  const doneField = form.fields.find(field => fieldRoleOf(field) === 'done')
  const names = [priorityField?.id ?? '', doneField?.id ?? '', titleField ?? '']
  const [priority, done, titleValue] = useWatch({control: form.methods.control, name: names, disabled: priorityField === undefined || doneField === undefined}) as unknown[]
  if (priorityField === undefined || doneField === undefined) return null
  const pressure = priorityPressureOf(priorityField, findFieldOption(priorityField, priority))
  if (pressure === undefined) return null
  const label = typeof titleValue === 'string' && titleValue !== '' ? titleValue : typeof title === 'string' ? title : doneField.label
  const editable = !readOnly && isFieldEditable(doneField, form.record) && !form.isLocked(doneField.id)
  const tick = (checked: boolean) => {
    form.setFieldValue(doneField.id, checked)
    if (form.saveMode === 'field') void form.commitField(doneField.id)
  }
  return <PriorityCheck size={28} pressure={pressure} state={done === true ? 'done' : 'open'} label={label} onCheckedChange={editable ? tick : undefined} />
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

/**
 * J, K and Escape click the navigation's next, previous and back control while the page is in front (see
 * `useShortcuts`); a grid of child rows keeps J and K.
 */
function useNavigationShortcuts(navigation: RefObject<HTMLDivElement | null>) {
  const keys = useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)
  const control = (target: NavigationTarget) => navigation.current?.querySelector<HTMLElement>(`[data-record-nav="${target}"]`) ?? null
  const shortcut = (target: NavigationTarget, label: string): Shortcut => {
    const element = control(target)
    return {
      id: target,
      shortcut: SHORTCUTS[target],
      label,
      repeat: target !== 'back',
      disabled: element?.matches(':disabled, [aria-disabled="true"]') === true,
      run: event => {
        const current = control(target)
        if (current === null || (target !== 'back' && event.target instanceof Element && event.target.closest(OWN_KEYS) !== null)) return false
        current.click()
      },
    }
  }
  useShortcutScope(
    () => ({
      shortcuts: [
        ...(control('next') === null ? [] : [shortcut('next', keys.nextRecord), shortcut('previous', keys.previousRecord)]),
        ...(control('back') === null ? [] : [shortcut('back', keys.back)]),
      ],
    }),
    {ref: navigation},
  )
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
      <Button asChild variant="ghost" size="md" className="-ml-2">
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
      size="md"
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

// --- Main area, property column ------------------------------------------------

interface RecordBodyProps {
  sections: readonly RecordSection[]
  areas: readonly RecordArea[] | undefined
  tabs: RecordTab[] | null
  activeTab: string | null
  /** Tabs whose sections hold a field with an error. */
  errorTabs: ReadonlySet<string>
  onSelectTab: (id: string) => void
  properties: RecordProperties | undefined
  linkComponent: ActionLinkComponent | undefined
  labels: RecordPageLabels
}

function RecordBody({sections, areas, tabs, activeTab, errorTabs, onSelectTab, properties, linkComponent, labels: l}: RecordBodyProps) {
  const propertiesId = useId()
  const aside = properties !== undefined
  const byId = new Map(sections.map(section => [section.id, section]))
  // Areas replace the placement of a section: every section stands in its area.
  const isBelow = (id: string) => areas === undefined && byId.get(id)?.placement === 'below'
  const below = areas === undefined && sections.some(section => section.placement === 'below')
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
  const areasView = (areaIds: readonly string[] | undefined) => (
    <div className="flex flex-col gap-8">
      {(areas ?? [])
        .filter(area => areaIds === undefined || areaIds.includes(area.id))
        .map(area => (
          <AreaView key={area.id} area={area} sections={sections} linkComponent={linkComponent} />
        ))}
    </div>
  )
  const mainView = (ids: readonly string[], areaIds: readonly string[] | undefined) => (areas === undefined ? grid(mainOf(ids)) : areasView(areaIds))

  return (
    <div
      data-slot="record-body"
      data-properties={aside || undefined}
      className={cn(
        'grid grid-cols-1 gap-6',
        aside && 'lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]',
      )}
    >
      <div data-slot="record-main" className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-1">
        {tabs === null ? (
          mainView(
            sections.map(section => section.id),
            undefined,
          )
        ) : (
          <SectionTabs tabs={tabs} activeTab={activeTab as string} errorTabs={errorTabs} onSelect={onSelectTab} labels={l}>
            {current => mainView(current.sectionIds, current.areaIds)}
          </SectionTabs>
        )}
      </div>
      {aside && (
        <aside
          data-slot="record-properties"
          aria-labelledby={propertiesId}
          className="min-w-0 lg:col-start-2 lg:row-start-1 lg:self-start"
        >
          <div className={cn(SECTION_CARD, 'flex flex-col')}>
            <div className={SECTION_CARD_HEAD}>
              <h2 id={propertiesId} className={SECTION_CARD_TITLE}>
                {properties.title ?? l.properties}
              </h2>
            </div>
            <PropertyFields fields={properties.fields} />
            {properties.content != null && properties.content !== false && (
              <div data-slot="record-properties-content" className="border-t border-border px-4 pt-3 pb-4 md:px-4.5">
                {properties.content}
              </div>
            )}
            <PropertyTags fields={properties.fields} />
          </div>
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
    </div>
  )
}

// --- Areas ------------------------------------------------------------------------

const AREA_COLUMN: Record<RecordAreaColumn, string> = {
  fill: 'minmax(0,1fr)',
  side: 'minmax(0,var(--record-side-width))',
}

/** The track list of an area's columns from `lg` on. */
function areaTemplate(area: RecordArea, count: number): string {
  const kinds = typeof area.columns === 'object' ? area.columns : Array.from({length: count}, (): RecordAreaColumn => 'fill')
  return kinds.map(kind => AREA_COLUMN[kind]).join(' ')
}

interface AreaViewProps {
  area: RecordArea
  sections: readonly RecordSection[]
  linkComponent: ActionLinkComponent | undefined
}

/**
 * An area: its heading without a card, then its sections in rows or in columns. In columns the cards of a column
 * stand one below the other and the last grows to the bottom of the area. Narrower than `lg` the columns give way
 * and the cards stack in section order.
 */
function AreaView({area, sections, linkComponent}: AreaViewProps) {
  const headingId = useId()
  const own = sectionsOfArea(sections, area.id)
  const count = areaColumnCount(area)
  return (
    <section data-slot="record-area" data-area={area.id} aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3">
      <div className="min-w-0">
        <h2 id={headingId} className="heading-3 text-foreground">
          {area.title}
        </h2>
        {area.description !== undefined && <p className="body-sm mt-0.5 text-muted-foreground">{area.description}</p>}
      </div>
      {count === undefined ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {own.map(section => (
            <SectionView key={section.id} section={section} linkComponent={linkComponent} inArea />
          ))}
        </div>
      ) : (
        <div
          data-slot="record-columns"
          style={{'--area-columns': areaTemplate(area, count)} as CSSProperties}
          className="grid grid-cols-1 gap-4 [--record-side-width:22rem] xl:[--record-side-width:24rem] lg:grid-cols-(--area-columns)"
        >
          {Array.from({length: count}, (_, index) => {
            const column = own.filter(section => (section.column ?? 1) === index + 1)
            return (
              <div key={index} data-slot="record-column" data-column={index + 1} className="flex min-w-0 flex-col gap-4 max-lg:contents">
                {column.map((section, position) => (
                  <SectionView
                    key={section.id}
                    section={section}
                    linkComponent={linkComponent}
                    inArea
                    inColumn
                    grow={position === column.length - 1}
                    order={sections.indexOf(section)}
                  />
                ))}
              </div>
            )
          })}
        </div>
      )}
    </section>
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
              <Button variant="ghost" size="sm" data-overflow-more className="shrink-0">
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

/**
 * The fields of a section. Formatted text reads as text until it is edited, whatever the form's saving: its editor
 * and toolbar stand only while the user writes. A presentation of the section or of the place wins.
 */
function SectionFields({section, fields}: {section: RecordFieldsSection; fields: readonly RecordSectionEntry[]}) {
  const form = useRecordFormContext()
  const split = form !== null && section.layout !== 'chips' ? splitTagEntries(form.fields, fields) : null
  const shown = split === null ? fields : split.rows
  const entries =
    section.presentation !== undefined || form === null
      ? shown
      : shown.map(entry => {
          if (isSeparator(entry)) return entry
          const placement = fieldPlacementOf(entry)
          const field = form.fields.find(candidate => candidate.id === placement.field)
          return field?.type === 'richText' && placement.presentation === undefined ? {...placement, presentation: 'quiet' as const} : entry
        })
  if (split !== null && entries.length === 0) return null
  return <RecordFields fields={entries} columns={section.columns} layout={section.layout} presentation={section.presentation} />
}

/** The foot of a section card: its tag fields and its `footer` fields, none for a section without. */
function SectionTags({section}: {section: RecordFieldsSection}) {
  const form = useRecordFormContext()
  if (form === null) return null
  const tags = section.layout === 'chips' ? [] : splitTagEntries(form.fields, section.fields).tags
  return <RecordTagsArea fields={form.fields} tags={[...tags, ...(section.footer ?? []).map(fieldPlacementOf)]} />
}

/** The rows of the property column; its tag fields stand in the card's secondary area. */
function PropertyFields({fields}: {fields: readonly FieldEntry[]}) {
  const form = useRecordFormContext()
  const rows = form === null ? fields : splitTagEntries(form.fields, fields).rows
  return <RecordFields fields={rows} layout="property" className="px-2 pt-1.5 pb-2.5" />
}

function PropertyTags({fields}: {fields: readonly FieldEntry[]}) {
  const form = useRecordFormContext()
  if (form === null) return null
  return <RecordTagsArea fields={form.fields} tags={splitTagEntries(form.fields, fields).tags} />
}

interface SectionPlace {
  /** The section stands in an area: its card heading is one level below the area's. */
  inArea?: boolean
  /** The section stands in a column of an area: its width is the column's. */
  inColumn?: boolean
  /** The last card of a column: it grows to the bottom of the area. */
  grow?: boolean
  /** The position in the page's sections; narrower than `lg` the cards of columns stack in this order. */
  order?: number
}

interface SectionViewProps extends SectionPlace {
  section: RecordSection
  linkComponent: ActionLinkComponent | undefined
}

/** The classes a section's wrapper takes from its place. */
function placeClass(place: SectionPlace): string {
  return cn(place.grow && 'lg:flex-1', place.order !== undefined && 'max-lg:order-(--section-order)')
}

function placeStyle(place: SectionPlace): CSSProperties | undefined {
  return place.order === undefined ? undefined : ({'--section-order': place.order} as CSSProperties)
}

function SectionView({section, linkComponent, ...place}: SectionViewProps) {
  const width = place.inColumn ? '' : SECTION_WIDTH[section.width ?? 'full']
  if (section.history !== undefined) {
    return (
      <div id={section.id} data-slot="record-section" data-section={section.id} className={cn('flex min-w-0 flex-col', width, placeClass(place))} style={placeStyle(place)}>
        <RecordHistory {...section.history} title={section.title} headingLevel={place.inArea ? 3 : 2} className="flex-1" />
      </div>
    )
  }
  if (section.action !== undefined) {
    return (
      <SectionFrame section={section} width={width} place={place} linkComponent={linkComponent}>
        <ActionInputForm action={section.action} />
      </SectionFrame>
    )
  }
  if (section.fields !== undefined) {
    return (
      <SectionFrame section={section} width={width} place={place} linkComponent={linkComponent} secondary={<SectionTags section={section as RecordFieldsSection} />}>
        <SectionFields section={section as RecordFieldsSection} fields={section.fields} />
        {section.content}
      </SectionFrame>
    )
  }
  if (section.framed === false || framesItself(section.content)) {
    return (
      <div id={section.id} data-slot="record-section" data-section={section.id} className={cn('flex min-w-0 flex-col', width, placeClass(place), place.grow && framesItself(section.content) && 'lg:*:flex-1')} style={placeStyle(place)}>
        {section.content}
      </div>
    )
  }
  return (
    <SectionFrame section={section} width={width} place={place} linkComponent={linkComponent}>
      {section.content}
    </SectionFrame>
  )
}

interface SectionFrameProps {
  section: RecordSection
  width: string
  place: SectionPlace
  linkComponent: ActionLinkComponent | undefined
  /** The secondary area at the foot of the card. */
  secondary?: ReactNode
  children: ReactNode
}

function SectionFrame({section, width, place, linkComponent, secondary, children}: SectionFrameProps) {
  const headingId = useId()
  const Heading = place.inArea ? 'h3' : 'h2'
  const shown: Action[] = visibleActions(section.actions)
  const buttons = shown.slice(0, MAX_SECTION_ACTIONS)
  const overflow = shown.slice(MAX_SECTION_ACTIONS)
  return (
    <section
      id={section.id}
      data-slot="record-section"
      data-section={section.id}
      aria-labelledby={headingId}
      className={cn('flex min-w-0 flex-col', width, placeClass(place))}
      style={placeStyle(place)}
    >
      <div className={cn(SECTION_CARD, 'flex h-full flex-1 flex-col')}>
        <header className={SECTION_CARD_HEAD}>
          <div className="min-w-0">
            <Heading id={headingId} className={cn(SECTION_CARD_TITLE, shown.length > 0 && SECTION_CARD_TITLE_LINE)}>
              {section.title}
            </Heading>
            {section.description !== undefined && <p className="body-sm mt-0.5 text-muted-foreground">{section.description}</p>}
          </div>
          {shown.length > 0 && (
            <div data-slot="actions" className="flex shrink-0 items-center gap-2">
              {buttons.map(action => (
                <ActionButton key={action.id} action={action} size="md" variant={action.iconOnly ? undefined : 'outline'} linkComponent={linkComponent} />
              ))}
              <ActionMenu actions={overflow} linkComponent={linkComponent} />
            </div>
          )}
        </header>
        <div data-slot="record-section-body" className={cn(SECTION_CARD_BODY, 'flex min-w-0 flex-1 flex-col gap-4')}>
          {children}
        </div>
        {secondary}
      </div>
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
      action={retry ? {id: 'retry', label: l.retry, run: retry} : undefined}
    />
  )
}
