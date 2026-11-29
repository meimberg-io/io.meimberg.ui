'use client'

// The form of the surrounding `Form`, for the components that bind to it by
// name (`FormField`, `FormErrorSummary`, `SaveBar` and the record components),
// and what those components share about one form without being part of its
// public type.

import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useState, useSyncExternalStore, type ReactNode} from 'react'
import type {FieldValues} from 'react-hook-form'
import {FieldOptionLoads} from '../internal/field-option-loads'
import type {FieldOption} from '../lib/fields'
import {recordSectionLayout, type RecordSection, type RecordSectionLayout} from '../lib/record'
import type {FormLabels, RecordForm} from '../lib/record-components'

/** A form whose value types are unknown to the reader. */
export type AnyRecordForm = RecordForm<unknown, FieldValues, unknown>

const RecordFormContext = createContext<AnyRecordForm | null>(null)

export function RecordFormProvider<Row, Values extends FieldValues, Output>({
  form,
  children,
}: {
  form: RecordForm<Row, Values, Output>
  children: ReactNode
}) {
  return <RecordFormContext.Provider value={form as unknown as AnyRecordForm}>{children}</RecordFormContext.Provider>
}

/** The form of the surrounding `Form`; `null` outside one. */
export function useRecordFormContext(): AnyRecordForm | null {
  return useContext(RecordFormContext)
}

/** `form` when given, else the form of the surrounding `Form`; throws naming `component` when there is neither. */
export function useResolvedRecordForm<Row, Values extends FieldValues, Output>(
  form: RecordForm<Row, Values, Output> | undefined,
  component: string,
): AnyRecordForm {
  const surrounding = useRecordFormContext()
  const resolved = (form as unknown as AnyRecordForm | undefined) ?? surrounding
  if (resolved === null) throw new Error(`${component} needs a \`form\` prop or a surrounding <Form>.`)
  return resolved
}

/** What the components of one form share beyond `RecordForm`, keyed by the form's stable `methods.control`. */
export interface RecordFormShared {
  /** `Form labels.saveFailed`, so the hook names a save that failed without a message as the page does. */
  saveFailedLabel?: string
  /** The rendered error overview; the save bar's error count jumps to it. */
  summary: HTMLElement | null
  /** The element of each bound field by name, where `focusField` moves the focus. */
  elements: Map<string, HTMLElement>
  /** The sections of the page that shows the form, so a field without an element still takes its place in the order. */
  sections: RecordFormSections | null
  /** Names for the error overview by the prefix they cover, e.g. the rows of a `RecordRows`. */
  labels: Map<string, FormLabelResolver>
  /**
   * The question of the rendered `Form`'s leave guard, for a close that is not a navigation, e.g. a dialog's
   * Escape. Asks only while the guard is active; resolves `true` to leave. `null` while no `Form` shows the form.
   */
  confirmLeave: (() => Promise<boolean>) | null
  /** Options a field created through `create`, by the field's name, so an input mounted again still names them. */
  createdOptions: Map<string, FieldOption[]>
  /** The options `loadOptionsFor` loaded, by the field's name and context, shared by every input of the form. */
  optionLoads: FieldOptionLoads
  /**
   * Whether the latest submit saved: `false` also for one the save answered `{ok: false}` without a message;
   * `null` before the first submit.
   */
  lastSubmitOk: boolean | null
}

/** Names a field inside a prefix for the error overview, e.g. `positions.1.price`; `undefined` leaves it to others. */
export type FormLabelResolver = (name: string) => string | undefined

export interface RecordFormSections {
  sections: readonly RecordSection[]
  layout: RecordSectionLayout
}

const shared = new WeakMap<object, RecordFormShared>()

export function recordFormShared(form: {readonly methods: {readonly control: object}}): RecordFormShared {
  const key = form.methods.control
  let entry = shared.get(key)
  if (entry === undefined) {
    entry = {
      summary: null,
      elements: new Map(),
      sections: null,
      labels: new Map(),
      confirmLeave: null,
      createdOptions: new Map(),
      optionLoads: new FieldOptionLoads(),
      lastSubmitOk: null,
    }
    shared.set(key, entry)
  }
  return entry
}

export const DEFAULT_FORM_LABELS: FormLabels = {
  leaveTitle: 'Discard unsaved changes?',
  leaveDescription: 'The changes on this page are not saved yet and are lost when you leave.',
  leaveConfirm: 'Discard and leave',
  leaveCancel: 'Keep editing',
  dialogLeaveTitle: 'Discard changes?',
  dialogLeaveDescription: 'The changes in this dialog are lost.',
  dialogLeaveConfirm: 'Discard',
  saveFailed: 'Saving failed.',
}

/**
 * Tells the form the sections a page shows it in, while the calling component is mounted. The error overview then
 * places a field that has no element, e.g. in a closed tab, by tab, section and its place in the section.
 * `layout`: default `recordSectionLayout(sections)`.
 */
export function useRecordFormSections(
  form: {readonly methods: {readonly control: object}},
  sections: readonly RecordSection[],
  layout?: RecordSectionLayout,
): void {
  const control = form.methods.control
  useLayoutEffect(() => {
    const entry = recordFormShared({methods: {control}})
    const own: RecordFormSections = {sections, layout: layout ?? recordSectionLayout(sections)}
    entry.sections = own
    return () => {
      if (entry.sections === own) entry.sections = null
    }
  }, [control, sections, layout])
}

/**
 * Lets the error overview name the fields inside `prefix`, e.g. "Row 2 · Price" for `positions.1.price`; returns
 * the unregister. The resolver of the longest prefix that covers a name asks first.
 */
export function registerFormLabel(
  form: {readonly methods: {readonly control: object}},
  prefix: string,
  resolve: FormLabelResolver,
): () => void {
  const labels = recordFormShared(form).labels
  labels.set(prefix, resolve)
  return () => {
    if (labels.get(prefix) === resolve) labels.delete(prefix)
  }
}

/** The options a field created through `create` and how it keeps one more. */
export interface CreatedOptions {
  options: readonly FieldOption[]
  /** Keeps options, e.g. one `create` returned; a later one of a value wins. */
  remember: (...options: FieldOption[]) => void
}

const NO_OPTIONS: readonly FieldOption[] = []

/**
 * The options the field `name` created: kept with the form while there is one, so they outlive the input that
 * created them and name its values where they read; without a form, kept by the calling component.
 */
export function useCreatedOptions(form: {readonly methods: {readonly control: object}} | null, name: string): CreatedOptions {
  const [own, setOwn] = useState<readonly FieldOption[]>(NO_OPTIONS)
  const [, rerender] = useReducer((count: number) => count + 1, 0)
  const control = form?.methods.control ?? null
  const options = control === null ? own : (recordFormShared({methods: {control}}).createdOptions.get(name) ?? NO_OPTIONS)
  const remember = useCallback(
    (...added: FieldOption[]) => {
      if (added.length === 0) return
      const values = new Set(added.map(option => option.value))
      const add = (list: readonly FieldOption[]) => [...list.filter(entry => !values.has(entry.value)), ...added]
      if (control === null) {
        setOwn(add)
        return
      }
      const created = recordFormShared({methods: {control}}).createdOptions
      created.set(name, add(created.get(name) ?? NO_OPTIONS))
      rerender()
    },
    [control, name],
  )
  return {options, remember}
}

/**
 * Where the options of `loadOptionsFor` load: with the form while there is one, else for the calling component,
 * whose loads are aborted when it unmounts.
 */
export function useFieldOptionLoads(form: {readonly methods: {readonly control: object}} | null): FieldOptionLoads {
  const [own] = useState(() => new FieldOptionLoads())
  const control = form?.methods.control ?? null
  useEffect(() => (control === null ? () => own.abort() : undefined), [control, own])
  return control === null ? own : recordFormShared({methods: {control}}).optionLoads
}

/** Every option `loads` holds for the field `name`, over all its contexts; renders again when they change. */
export function useLoadedOptions(loads: FieldOptionLoads, name: string): readonly FieldOption[] {
  useSyncExternalStore(loads.subscribe, loads.snapshot, loads.snapshot)
  return loads.loadedOf(name)
}

/** `created`, then each loaded option of a value `created` does not hold. */
function knownOptions(created: readonly FieldOption[], loaded: readonly FieldOption[]): readonly FieldOption[] {
  if (loaded.length === 0) return created
  if (created.length === 0) return loaded
  const values = new Set(created.map(option => option.value))
  return [...created, ...loaded.filter(option => !values.has(option.value))]
}

/** The options the field `name` of a form created through `create` or loaded through `loadOptionsFor`, so its values read by their labels. */
export function useKnownOptions(form: {readonly methods: {readonly control: object}}, name: string): readonly FieldOption[] {
  const created = useCreatedOptions(form, name).options
  const loaded = useLoadedOptions(recordFormShared(form).optionLoads, name)
  return useMemo(() => knownOptions(created, loaded), [created, loaded])
}
