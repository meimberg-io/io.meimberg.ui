'use client'

// `useRecordForm`: react-hook-form bound to field definitions, a Standard
// Schema and one of the two ways a record saves (R-17).
//
// Field mode keeps, per field, the value the server stores (`saved`) apart
// from the value the input holds: a field is pending while the two differ, and
// a failed save leaves the attempted value in the input. Explicit mode keeps
// react-hook-form's default values as the point the form started from.

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore} from 'react'
import {
  useForm,
  useWatch,
  type DefaultValues,
  type FieldErrors,
  type FieldPath,
  type FieldValues,
  type Resolver,
  type UseFormReturn,
} from 'react-hook-form'
import {useLabels} from '../i18n/context'
import {contextKeyOf, namesUnknownOption} from '../internal/field-option-loads'
import {
  dependencyContextOf,
  fieldOptionsFor,
  fieldPlacementOf,
  formErrorsFor,
  formErrorsFromIssues,
  formValuesOf,
  isFieldLocked,
  isFieldVisible,
  isWithin,
  nestFieldErrors,
  normalizeSaveResult,
  orderFormErrors,
  resolveDependentChange,
  saveFailure,
  validateSchema,
  visibleFormValues,
  type FormErrorEntry,
  type FormErrors,
  type NormalizedSaveResult,
  type StandardSchema,
} from '../lib/form'
import {dependencyIdsOf, type FieldDefinition, type FieldOption} from '../lib/fields'
import {fieldEntriesOf, sectionOfField} from '../lib/record'
import type {
  FieldOptionsState,
  FieldSaveStatus,
  RecordForm,
  RecordRowChange,
  UseRecordFormOptions,
} from '../lib/record-components'
import {DEFAULT_FORM_LABELS, recordFormShared, type RecordFormShared} from './form-context'

export type {
  ExplicitSave,
  ExplicitSaveContext,
  FieldChange,
  FieldOptionsState,
  FieldOptionsStatus,
  FieldSave,
  FieldSaveStatus,
  RecordForm,
  RecordRowChange,
  RecordSave,
  RecordSaveMode,
  UseRecordForm,
  UseRecordFormOptions,
} from '../lib/record-components'

/** How long a field reads `saved` after a successful save. */
export const FIELD_SAVED_DURATION = 2000

const SERVER_ERROR = 'server'

const NO_OPTIONS: FieldOptionsState = {options: [], status: 'ready'}

/** Whether the options of a field load through `loadOptionsFor`. */
function loadsOptions<Row>(field: FieldDefinition<Row>): boolean {
  return (field.type === 'select' || field.type === 'multiSelect') && field.loadOptionsFor !== undefined
}

/** `options`, then each of `extra` of a value they do not hold. */
function withExtra(options: readonly FieldOption[], extra: readonly FieldOption[]): readonly FieldOption[] {
  if (extra.length === 0) return options
  const values = new Set(options.map(option => option.value))
  return [...options, ...extra.filter(option => !values.has(option.value))]
}

/** Validates the whole values against a Standard Schema; messages about the values as a whole land on `root`. */
function standardSchemaResolver<Values extends FieldValues, Output>(schema: StandardSchema<Values, Output>): Resolver<Values, unknown, Output> {
  return async values => {
    const result = await validateSchema(schema, values)
    if (result.ok) return {values: result.value, errors: {}}
    const {formErrors, fieldErrors} = formErrorsFromIssues(result.issues)
    const errors = nestFieldErrors(fieldErrors)
    if (formErrors.length > 0 && errors.root === undefined) errors.root = {message: formErrors[0], type: 'validate'}
    return {values: {}, errors: errors as FieldErrors<Values>}
  }
}

/** Whether two values of a field are the same: missing values equal each other, lists and objects compare by content. */
export function sameFieldValue(a: unknown, b: unknown): boolean {
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b)
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((entry, index) => sameFieldValue(entry, b[index]))
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)])
    return [...keys].every(key => sameFieldValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
  }
  return Object.is(a, b)
}

function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === ''
}

/** The errors react-hook-form holds, as `FormErrors` by dotted name; `root` messages are about the form. */
function flattenErrors(errors: object): FormErrors {
  const result: FormErrors = {formErrors: [], fieldErrors: {}}
  const add = (name: string, message: string) => {
    const list = name === '' ? result.formErrors : (result.fieldErrors[name] ??= [])
    if (!list.includes(message)) list.push(message)
  }
  const walk = (node: unknown, prefix: string) => {
    if (typeof node !== 'object' || node === null) return
    for (const [key, value] of Object.entries(node)) {
      if (value === undefined || value === null || key === 'ref' || key === 'types') continue
      const name = key === 'root' ? prefix : prefix === '' ? key : `${prefix}.${key}`
      if (typeof value === 'object' && typeof (value as {type?: unknown}).type === 'string') {
        const message = (value as {message?: unknown}).message
        if (typeof message === 'string' && message !== '') add(name, message)
        for (const [childKey, child] of Object.entries(value)) {
          if (childKey !== 'message' && childKey !== 'type' && childKey !== 'types' && childKey !== 'ref') walk({[childKey]: child}, name)
        }
        continue
      }
      walk(value, name)
    }
  }
  walk(errors, '')
  return result
}

/** The label of a name: a registered resolver of the longest prefix that covers it, else the label of its field. */
function labelOfName<Row>(fields: readonly FieldDefinition<Row>[], shared: RecordFormShared, name: string): string {
  const prefixes = [...shared.labels.keys()].filter(prefix => isWithin(name, prefix)).sort((a, b) => b.length - a.length)
  for (const prefix of prefixes) {
    const label = shared.labels.get(prefix)?.(name)
    if (label !== undefined) return label
  }
  const id = name.split('.')[0]
  return fields.find(field => field.id === id)?.label ?? name
}

/**
 * What a form takes over from a stored record for the names it holds: every defined field through its definition,
 * a name without a definition, e.g. child rows, from the record's own key when it has one. A name the record does
 * not have is left out, so it keeps its value.
 */
function recordValues<Row>(fields: readonly FieldDefinition<Row>[], record: Row, names: readonly string[]): Record<string, unknown> {
  const values: Record<string, unknown> = formValuesOf(fields, record)
  if (typeof record !== 'object' || record === null) return values
  for (const name of names) {
    if (name in values || !Object.prototype.hasOwnProperty.call(record, name)) continue
    values[name] = (record as Record<string, unknown>)[name]
  }
  return values
}

/** The element of `name` or of the nearest field it lies inside, while it is in the document. */
function elementOf(elements: ReadonlyMap<string, HTMLElement>, name: string): HTMLElement | undefined {
  let candidate: string | null = name
  while (candidate !== null) {
    const element = elements.get(candidate)
    if (element !== undefined && element.isConnected) return element
    const dot: number = candidate.lastIndexOf('.')
    candidate = dot < 0 ? null : candidate.slice(0, dot)
  }
  return undefined
}

/**
 * Where a field stands without looking at the document: its tab, its section and its place among the section's
 * fields, as the page registered them, then its place among the definitions. Unknown parts sort last.
 */
function placeKey(shared: RecordFormShared, definitionOrder: readonly string[], name: string): number[] {
  const definition = definitionOrder.findIndex(id => isWithin(name, id))
  const place = [Infinity, Infinity, Infinity, definition < 0 ? Infinity : definition]
  const page = shared.sections
  if (page === null) return place
  const sectionId = sectionOfField(page.sections, name)
  if (sectionId === null) return place
  const sectionIndex = page.sections.findIndex(section => section.id === sectionId)
  const section = page.sections[sectionIndex]
  const tabIndex = page.layout.kind === 'stack' ? 0 : page.layout.tabs.findIndex(tab => tab.sectionIds.includes(sectionId))
  const entryIndex = fieldEntriesOf(section.fields).findIndex(entry => isWithin(name, fieldPlacementOf(entry).field))
  return [tabIndex, sectionIndex, entryIndex, place[3]]
}

function compareKeys(a: readonly number[], b: readonly number[]): number {
  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) return a[index] < b[index] ? -1 : 1
  }
  return 0
}

/**
 * The field entries in the order the page shows them: entries whose field has an element in the document by its
 * position there; the others, e.g. in a closed tab, by `placeKey`, merged in between by the same key. Entries
 * that tie keep their order.
 */
function inPageOrder(entries: readonly FormErrorEntry[], shared: RecordFormShared, definitionOrder: readonly string[]): FormErrorEntry[] {
  const keyed = entries.map(entry => ({entry, key: placeKey(shared, definitionOrder, entry.name as string), element: elementOf(shared.elements, entry.name as string)}))
  const shown = keyed
    .filter(item => item.element !== undefined)
    .sort((a, b) => {
      if (a.element === b.element) return 0
      return (a.element as HTMLElement).compareDocumentPosition(b.element as HTMLElement) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    })
  const hidden = keyed.filter(item => item.element === undefined).sort((a, b) => compareKeys(a.key, b.key))
  const merged: FormErrorEntry[] = []
  let next = 0
  for (const item of shown) {
    while (next < hidden.length && compareKeys(hidden[next].key, item.key) < 0) merged.push(hidden[next++].entry)
    merged.push(item.entry)
  }
  while (next < hidden.length) merged.push(hidden[next++].entry)
  return merged
}

/**
 * The values a form starts with, by the rule a stored record follows (`recordValues`): with a record, the record's
 * values for every defined field and for each further name `defaultValues` lists that the record has, over
 * `defaultValues`; without one, `defaultValues`, else every field empty. `useDefaults: false` ignores `defaultValues`.
 */
function startValues<Row, Values extends FieldValues, Output>(
  options: UseRecordFormOptions<Row, Values, Output>,
  record: Row | undefined,
  useDefaults: boolean,
): DefaultValues<Values> {
  const defaults = useDefaults ? (options.defaultValues as Record<string, unknown> | undefined) : undefined
  if (record === undefined) return (defaults ?? formValuesOf(options.fields, undefined)) as DefaultValues<Values>
  return {...defaults, ...recordValues(options.fields, record, Object.keys(defaults ?? {}))} as DefaultValues<Values>
}

export function useRecordForm<Row, Values extends FieldValues, Output = Values>(
  options: UseRecordFormOptions<Row, Values, Output>,
): RecordForm<Row, Values, Output> {
  const {fields, schema, save, leaveGuard = true} = options
  const saveMode = save.mode
  const appLabels = useLabels('form', DEFAULT_FORM_LABELS)

  const latest = useRef({options, appLabels})
  useLayoutEffect(() => {
    latest.current = {options, appLabels}
  })
  const [initialValues] = useState(() => startValues(options, options.record, true))
  const givenResolver = useMemo(
    () => options.resolver ?? (schema === undefined ? undefined : standardSchemaResolver(schema)),
    [options.resolver, schema],
  )
  // The schema sees only the values of the fields that stand (`visibleWhen`), so a hidden field neither fails nor is sent.
  const resolver = useMemo<Resolver<Values, unknown, Output> | undefined>(
    () =>
      givenResolver === undefined
        ? undefined
        : (values, context, resolverOptions) => givenResolver(visibleFormValues(latest.current.options.fields, values), context, resolverOptions),
    [givenResolver],
  )
  const methods = useForm<Values, unknown, Output>({
    defaultValues: initialValues,
    resolver,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: false,
  }) as UseFormReturn<Values, unknown, Output>
  const {control, formState} = methods
  // Reading the proxy subscribes this hook to these parts of the state.
  const isDirty = formState.isDirty
  const rhfErrors = formState.errors

  // A record a save answered with, valid while the `record` prop is the one it answered for.
  const [stored, setStored] = useState<{base: Row | undefined; record: Row | undefined} | null>(null)
  const [formErrors, setFormErrors] = useState<string[]>([])
  const [statuses, setStatuses] = useState<Record<string, FieldSaveStatus>>({})
  const [cleared, setCleared] = useState<Record<string, string>>({})
  // Fields a change of another field cleared or set to its only option, by that field: they save after it.
  const followers = useRef<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const saved = useRef<Record<string, unknown>>({...initialValues})
  const inFlight = useRef(new Map<string, {value: unknown; seq: number; promise: Promise<boolean>}>())
  const seqs = useRef(new Map<string, number>())
  const savedTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const submitted = useRef(false)
  const reveals = useRef(new Set<(name: string) => void>())

  useEffect(() => {
    const timers = savedTimers.current
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  const setStatus = useCallback((name: string, status: FieldSaveStatus) => {
    const timer = savedTimers.current.get(name)
    if (timer !== undefined) {
      clearTimeout(timer)
      savedTimers.current.delete(name)
    }
    setStatuses(current => (current[name] === status ? current : {...current, [name]: status}))
    if (status === 'saved') {
      savedTimers.current.set(
        name,
        setTimeout(() => {
          savedTimers.current.delete(name)
          setStatuses(current => (current[name] === 'saved' ? {...current, [name]: 'idle'} : current))
        }, FIELD_SAVED_DURATION),
      )
    }
  }, [])

  const failureLabel = useCallback(
    () => recordFormShared({methods}).saveFailedLabel ?? latest.current.appLabels.saveFailed,
    [methods],
  )

  const runSave = useCallback(
    async (call: () => unknown): Promise<NormalizedSaveResult> => {
      try {
        return normalizeSaveResult((await call()) as Parameters<typeof normalizeSaveResult>[0])
      } catch (error) {
        return normalizeSaveResult(saveFailure(error, failureLabel()))
      }
    },
    [failureLabel],
  )

  const showFieldErrors = useCallback(
    (errors: FormErrors) => {
      for (const [name, messages] of Object.entries(errors.fieldErrors)) {
        if (name === '' || messages[0] === undefined) continue
        methods.setError(name as FieldPath<Values>, {type: SERVER_ERROR, message: messages[0]})
      }
    },
    [methods],
  )

  /** Takes `record` as the stored record until the `record` prop changes. */
  const keepStored = useCallback((record: Row | undefined) => {
    setStored({base: latest.current.options.record, record})
  }, [])

  /**
   * Starts over from `values`: they become the point the form started from, and every error and hint goes.
   * `record`: the record a save answered with; `null` drops such a record, `undefined` keeps it.
   */
  const startOver = useCallback(
    (values: DefaultValues<Values>, record: Row | null | undefined) => {
      methods.reset(values)
      saved.current = {...values}
      inFlight.current.clear()
      seqs.current.clear()
      submitted.current = false
      setFormErrors(current => (current.length === 0 ? current : []))
      setCleared(current => (Object.keys(current).length === 0 ? current : {}))
      followers.current = {}
      setStatuses(current => (Object.keys(current).length === 0 ? current : {}))
      if (record === null) setStored(null)
      else if (record !== undefined) keepStored(record)
    },
    [methods, keepStored],
  )

  /** Field mode: whether a field's value differs from what the server stores. */
  const isPending = useCallback(
    (name: string) => !sameFieldValue(methods.getValues(name as FieldPath<Values>), saved.current[name]),
    [methods],
  )

  const holdsChanges = useCallback(
    () => inFlight.current.size > 0 || Object.keys(saved.current).some(isPending),
    [isPending],
  )

  /**
   * Takes the values of a record loaded again while the form holds changes, for every field that holds none: in
   * explicit mode the fields the user left untouched, in field mode those without a value to save.
   */
  const takeReloadedRecord = useCallback(
    (record: Row) => {
      const held = methods.getValues() as Record<string, unknown>
      const taken = recordValues(latest.current.options.fields, record, Object.keys(held))
      // A record written inline is a new object on every render; only values that differ from the stored ones count.
      if (Object.keys(taken).every(id => sameFieldValue(taken[id], saved.current[id]))) return
      const values = {...held, ...taken}
      if (latest.current.options.save.mode === 'explicit') {
        methods.reset(values as DefaultValues<Values>, {
          keepDirtyValues: true,
          keepDirty: true,
          keepErrors: true,
          keepTouched: true,
          keepIsSubmitted: true,
          keepSubmitCount: true,
        })
        saved.current = {...values}
        return
      }
      for (const [id, value] of Object.entries(values)) {
        if (!isPending(id) && !inFlight.current.has(id)) methods.setValue(id as FieldPath<Values>, value as never, {shouldDirty: false})
        saved.current[id] = value
      }
    },
    [methods, isPending],
  )

  // A new record identity starts over. Another record object does so only while the form holds no changes and
  // only when its values differ, so a record written inline, a new object on every render, settles. While the form
  // holds changes, the fields that hold none take the new record's values.
  const previous = useRef({key: options.recordKey, record: options.record})
  useEffect(() => {
    const before = previous.current
    previous.current = {key: options.recordKey, record: options.record}
    const keyChanged = options.recordKey !== before.key
    if (!keyChanged && options.record === before.record) return
    if (!keyChanged && holdsChanges()) {
      if (options.record !== undefined) takeReloadedRecord(options.record)
      return
    }
    const held = methods.getValues() as Record<string, unknown>
    const values =
      options.record === undefined
        ? (startValues(latest.current.options, undefined, true) as Record<string, unknown>)
        : {...held, ...recordValues(latest.current.options.fields, options.record, Object.keys(held))}
    const same = Object.keys({...values, ...saved.current}).every(id => sameFieldValue(values[id], saved.current[id]))
    if (keyChanged || !same) startOver(values as DefaultValues<Values>, null)
  }, [options.recordKey, options.record, holdsChanges, startOver, methods, takeReloadedRecord])

  /**
   * The value of `name` as the schema returns it: parsed with the values as stored and this value, which a form
   * whose other fields hold drafts that fail still passes; the value itself without a resolver or when that fails.
   */
  const parseField = useCallback(
    async (name: string, value: unknown): Promise<unknown> => {
      if (resolver === undefined) return value
      const values = {...saved.current, ...(methods.getValues() as Record<string, unknown>)}
      for (const key of Object.keys(values)) if (key !== name && isPending(key)) values[key] = saved.current[key]
      try {
        const result = await resolver(values as Values, undefined, {fields: {}, names: [name] as never, shouldUseNativeValidation: false, criteriaMode: 'firstError'})
        if (Object.keys(result.errors).length > 0) return value
        let node: unknown = result.values
        for (const segment of name.split('.')) node = typeof node === 'object' && node !== null ? (node as Record<string, unknown>)[segment] : undefined
        return node
      } catch {
        return value
      }
    },
    [resolver, methods, isPending],
  )

  /** Field mode: takes the values of the stored record for `name` and every field without a pending value. */
  const takeStoredRecord = useCallback(
    (record: unknown, name: string) => {
      const current = latest.current.options
      const stored = recordValues(current.fields, record as Row, Object.keys(methods.getValues() as object))
      for (const [id, value] of Object.entries(stored)) {
        if (id === name || !isPending(id)) methods.setValue(id as FieldPath<Values>, value as never, {shouldDirty: false})
        saved.current[id] = value
      }
      keepStored(record as Row)
    },
    [methods, isPending, keepStored],
  )

  const commitField = useCallback(
    (field: string): Promise<boolean> => {
      const commit = async (name: string): Promise<boolean> => {
        if (latest.current.options.save.mode !== 'field') return true
        const value = methods.getValues(name as FieldPath<Values>)
        const running = inFlight.current.get(name)
        if (running !== undefined && sameFieldValue(running.value, value)) return running.promise
        if (running === undefined && sameFieldValue(value, saved.current[name])) {
          methods.clearErrors(name as FieldPath<Values>)
          setStatus(name, 'idle')
          return true
        }
        const seq = (seqs.current.get(name) ?? 0) + 1
        seqs.current.set(name, seq)
        const isLatest = () => seqs.current.get(name) === seq

        const promise = (async () => {
          setStatus(name, 'saving')
          const valid = await methods.trigger(name as FieldPath<Values>)
          if (!isLatest()) return false
          if (!valid) {
            setStatus(name, 'error')
            return false
          }
          const save = latest.current.options.save
          if (save.mode !== 'field') return false
          const parsed = await parseField(name, value)
          if (!isLatest()) return false
          const result = await runSave(() =>
            save.saveField({name, value, parsed, previous: saved.current[name], values: methods.getValues()}),
          )
          if (result.ok) {
            saved.current[name] = value
            if (result.record !== undefined) takeStoredRecord(result.record, name)
          }
          if (!isLatest()) return result.ok
          if (!result.ok) {
            const own = formErrorsFor(result.errors, name)
            showFieldErrors(own)
            if (Object.keys(own.fieldErrors).length === 0) {
              methods.setError(name as FieldPath<Values>, {type: SERVER_ERROR, message: result.errors.formErrors[0] ?? failureLabel()})
            }
            setStatus(name, 'error')
            return false
          }
          methods.clearErrors(name as FieldPath<Values>)
          setStatus(name, 'saved')
          return true
        })()
        inFlight.current.set(name, {value, seq, promise})
        const ok = await promise
        if (inFlight.current.get(name)?.seq === seq) inFlight.current.delete(name)
        if (ok) {
          // Values a change of this field cleared or chose are saved after it, each with the fields that depend on it.
          for (const [dependent, cause] of Object.entries(followers.current)) {
            if (cause === name && isPending(dependent)) await commit(dependent)
          }
        }
        return ok
      }
      return commit(field)
    },
    [methods, runSave, setStatus, showFieldErrors, takeStoredRecord, failureLabel, isPending, parseField],
  )

  const commitPending = useCallback(async (): Promise<boolean> => {
    if (latest.current.options.save.mode !== 'field') return true
    const values = methods.getValues() as Record<string, unknown>
    const fields = latest.current.options.fields
    const hidden = new Set(fields.filter(field => field.visibleWhen !== undefined && !field.visibleWhen(values)).map(field => field.id))
    const names = new Set([...Object.keys(saved.current).filter(isPending), ...inFlight.current.keys()].filter(name => !hidden.has(name)))
    const results = await Promise.all([...names].map(name => commitField(name)))
    return results.every(Boolean)
  }, [methods, isPending, commitField])

  const saveRow = save.mode === 'field' ? save.saveRow : undefined
  const hasSaveRow = saveRow !== undefined
  const commitRow = useCallback(
    async (change: RecordRowChange): Promise<boolean> => {
      const save = latest.current.options.save
      if (save.mode !== 'field' || save.saveRow === undefined) return false
      const saveRowOf = save.saveRow
      setStatus(change.name, 'saving')
      const result = await runSave(() => saveRowOf(change))
      if (result.ok) {
        saved.current[change.name] = methods.getValues(change.name as FieldPath<Values>)
        if (result.record !== undefined) takeStoredRecord(result.record, change.name)
        methods.clearErrors(change.name as FieldPath<Values>)
        setStatus(change.name, 'saved')
        return true
      }
      showFieldErrors(result.errors)
      const formMessage = result.errors.formErrors[0]
      if (formMessage !== undefined || Object.keys(result.errors.fieldErrors).length === 0) {
        methods.setError(change.name as FieldPath<Values>, {type: SERVER_ERROR, message: formMessage ?? failureLabel()})
      }
      setStatus(change.name, 'error')
      return false
    },
    [methods, runSave, setStatus, showFieldErrors, takeStoredRecord, failureLabel],
  )

  const setFieldValue = useCallback(
    (name: string, value: unknown) => {
      const current = latest.current.options
      const explicit = current.save.mode === 'explicit'
      const values = {...methods.getValues(), [name]: value} as Record<string, unknown>
      const dependents = resolveDependentChange(current.fields, values, name)
      const revalidate = explicit && submitted.current
      methods.setValue(name as FieldPath<Values>, value as never, {shouldDirty: true, shouldTouch: true})
      for (const reset of dependents.cleared) {
        methods.setValue(reset.name as FieldPath<Values>, dependents.values[reset.name] as never, {shouldDirty: true})
      }
      for (const choice of dependents.chosen) {
        methods.setValue(choice.name as FieldPath<Values>, dependents.values[choice.name] as never, {shouldDirty: true})
      }
      const nextFollowers = {...followers.current}
      delete nextFollowers[name]
      for (const reset of [...dependents.cleared, ...dependents.chosen]) nextFollowers[reset.name] = reset.cause
      followers.current = nextFollowers
      setCleared(previousCleared => {
        const next = {...previousCleared}
        delete next[name]
        for (const reset of dependents.cleared) next[reset.name] = reset.cause
        for (const choice of dependents.chosen) delete next[choice.name]
        return next
      })
      if (!explicit && sameFieldValue(value, saved.current[name])) {
        // Back to the stored value: an attempt that failed no longer holds anything unsaved.
        methods.clearErrors(name as FieldPath<Values>)
        setStatuses(currentStatuses => (currentStatuses[name] === 'error' ? {...currentStatuses, [name]: 'idle'} : currentStatuses))
      }
      if (revalidate) void methods.trigger([name, ...[...dependents.cleared, ...dependents.chosen].map(reset => reset.name)] as FieldPath<Values>[])
    },
    [methods],
  )

  const focusField = useCallback(
    (name: string) => {
      for (const reveal of reveals.current) reveal(name)
      const elements = recordFormShared({methods}).elements
      let attempts = 0
      const tryFocus = () => {
        const element = elementOf(elements, name)
        if (element !== undefined) {
          element.focus()
          // The element may be a wrapper that hands the focus on to its control.
          if (element.contains(document.activeElement)) return
        }
        attempts += 1
        if (attempts < 20) setTimeout(tryFocus, 16)
      }
      tryFocus()
    },
    [methods],
  )

  const registerReveal = useCallback((reveal: (name: string) => void) => {
    reveals.current.add(reveal)
    return () => {
      reveals.current.delete(reveal)
    }
  }, [])

  /**
   * After a save that failed: moves the focus to the first field with an error in the order the page shows its
   * fields (`inPageOrder`, as the error overview orders them), else to the error overview once it stands.
   */
  const focusFirstError = useCallback(
    (errors: FormErrors) => {
      const definitionOrder = latest.current.options.fields.map(field => field.id)
      const shared = recordFormShared({methods})
      const named = orderFormErrors({formErrors: [], fieldErrors: errors.fieldErrors}, definitionOrder, name => name)
      const first = inPageOrder(named, shared, definitionOrder)[0]
      if (first?.name) {
        focusField(first.name)
        return
      }
      if (errors.formErrors.length === 0) return
      let attempts = 0
      const tryFocus = () => {
        const summary = shared.summary
        if (summary !== null && summary.isConnected) {
          summary.focus()
          return
        }
        attempts += 1
        if (attempts < 20) setTimeout(tryFocus, 16)
      }
      tryFocus()
    },
    [methods, focusField],
  )

  const submit = useCallback(async (): Promise<boolean> => {
    const save = latest.current.options.save
    if (save.mode !== 'explicit') return false
    submitted.current = true
    setFormErrors([])
    methods.clearErrors()
    const shared = recordFormShared({methods})
    shared.lastSubmitOk = null
    let outcome = false
    let failed: FormErrors | null = null
    await methods.handleSubmit(
      async values => {
        setSubmitting(true)
        const previousValues = {...saved.current} as Values
        const dirtyNames = Object.keys(previousValues).filter(isPending)
        // Without a resolver the values are the form's own: the fields that do not stand are left out here.
        const sent = resolver === undefined ? visibleFormValues(latest.current.options.fields, values as Record<string, unknown>) : values
        const result = await runSave(() => save.submit(sent as Output, {dirtyNames, previous: previousValues}))
        setSubmitting(false)
        if (result.ok) {
          const record = result.record as Row | undefined
          const held = methods.getValues() as Record<string, unknown>
          const next = (record === undefined ? held : {...held, ...recordValues(latest.current.options.fields, record, Object.keys(held))}) as DefaultValues<Values>
          startOver(next, record)
          outcome = true
          shared.lastSubmitOk = true
          return
        }
        shared.lastSubmitOk = false
        setFormErrors(result.errors.formErrors)
        showFieldErrors(result.errors)
        failed = result.errors
      },
      errors => {
        shared.lastSubmitOk = false
        failed = flattenErrors(errors)
      },
    )()
    if (failed !== null) focusFirstError(failed)
    return outcome
  }, [methods, runSave, showFieldErrors, startOver, focusFirstError, isPending, resolver])

  const discard = useCallback(() => {
    if (latest.current.options.save.mode !== 'explicit') {
      const open = Object.keys(saved.current).filter(name => isPending(name) && !inFlight.current.has(name))
      for (const name of open) {
        methods.setValue(name as FieldPath<Values>, saved.current[name] as never, {shouldDirty: false})
        methods.clearErrors(name as FieldPath<Values>)
      }
      if (open.length > 0) setStatuses(current => ({...current, ...Object.fromEntries(open.map(name => [name, 'idle' as const]))}))
      setCleared({})
      followers.current = {}
      return
    }
    methods.reset()
    submitted.current = false
    setFormErrors([])
    setCleared({})
    followers.current = {}
  }, [methods, isPending])

  const dependencyNames = useMemo(() => [...new Set(fields.flatMap(field => dependencyIdsOf(field)))], [fields])
  const dependencyValues = useWatch({control, name: dependencyNames as FieldPath<Values>[]}) as unknown[]
  const dependencyContext = useMemo(
    () => Object.fromEntries(dependencyNames.map((name, index) => [name, dependencyValues[index]])),
    [dependencyNames, dependencyValues],
  )
  const isLocked = useCallback(
    (name: string) => {
      const field = fields.find(candidate => candidate.id === name)
      return field !== undefined && isFieldLocked(field, dependencyContext)
    },
    [fields, dependencyContext],
  )
  const clearedBy = useCallback((name: string) => cleared[name] ?? null, [cleared])

  // The options `loadOptionsFor` loads, shared with every input of the form; the loads that run end with the form.
  const optionLoads = recordFormShared({methods}).optionLoads
  const optionsVersion = useSyncExternalStore(optionLoads.subscribe, optionLoads.snapshot, optionLoads.snapshot)
  // A new object whenever a load starts or settles, so what reads the loads reads them again.
  const loadsNow = useMemo(() => ({loads: optionLoads, version: optionsVersion}), [optionLoads, optionsVersion])
  useEffect(() => () => optionLoads.abort(), [optionLoads])
  const loadingNames = useMemo(() => fields.filter(loadsOptions).map(field => field.id), [fields])
  const loadingValues = useWatch({control, name: loadingNames as FieldPath<Values>[]}) as unknown[]
  // A value that no known option names loads the options at once, so it reads by its label before an input opens.
  useEffect(() => {
    const values = methods.getValues() as Record<string, unknown>
    loadingNames.forEach((name, index) => {
      const field = fields.find(candidate => candidate.id === name)
      if (field === undefined || (field.type !== 'select' && field.type !== 'multiSelect') || field.loadOptionsFor === undefined) return
      if (!isFieldVisible(field, values) || isFieldLocked(field, dependencyContext)) return
      const created = recordFormShared({methods}).createdOptions.get(name) ?? []
      const known = withExtra(withExtra(field.options, created), loadsNow.loads.loadedOf(name))
      if (!namesUnknownOption(known, loadingValues[index])) return
      const context = dependencyContextOf(field, dependencyContext)
      const load = field.loadOptionsFor
      loadsNow.loads.preload(name, contextKeyOf(context), signal => load(context, {signal}))
    })
  }, [fields, loadingNames, loadingValues, dependencyContext, loadsNow, methods])

  const optionsOf = useCallback(
    (name: string): FieldOptionsState => {
      const field = fields.find(candidate => candidate.id === name)
      if (field === undefined || (field.type !== 'select' && field.type !== 'multiSelect')) return NO_OPTIONS
      if (field.loadOptionsFor !== undefined) return loadsNow.loads.stateOf(name, contextKeyOf(dependencyContextOf(field, dependencyContext)))
      const created = recordFormShared({methods}).createdOptions.get(name) ?? []
      return {options: withExtra(fieldOptionsFor(field, dependencyContext), created), status: 'ready'}
    },
    [fields, dependencyContext, loadsNow, methods],
  ) as RecordForm<Row, Values, Output>['optionsOf']

  const loadOptions = useCallback(
    async (name: string): Promise<readonly FieldOption[]> => {
      const field = latest.current.options.fields.find(candidate => candidate.id === name)
      if (field === undefined || (field.type !== 'select' && field.type !== 'multiSelect')) return []
      const values = methods.getValues() as Record<string, unknown>
      if (field.loadOptionsFor === undefined) {
        const created = recordFormShared({methods}).createdOptions.get(name) ?? []
        return withExtra(fieldOptionsFor(field, values), created)
      }
      if (isFieldLocked(field, values)) return []
      const context = dependencyContextOf(field, values)
      const load = field.loadOptionsFor
      return optionLoads.load(name, contextKeyOf(context), signal => load(context, {signal}))
    },
    [methods, optionLoads],
  ) as RecordForm<Row, Values, Output>['loadOptions']
  const fieldStatus = useCallback((name: string): FieldSaveStatus => statuses[name] ?? 'idle', [statuses])

  const errors = useMemo(() => {
    const flat = flattenErrors(rhfErrors)
    for (const message of formErrors) if (!flat.formErrors.includes(message)) flat.formErrors.push(message)
    const definitionOrder = fields.map(field => field.id)
    const shared = recordFormShared({methods})
    const ordered = orderFormErrors(flat, definitionOrder, name => labelOfName(fields, shared, name))
    const formMessages = ordered.filter(entry => entry.name === null)
    const fieldMessages = ordered.filter(entry => entry.name !== null)
    return [...formMessages, ...inPageOrder(fieldMessages, shared, definitionOrder)]
    // `rhfErrors` is mutated in place by react-hook-form; `formState` changes identity with every update. The
    // order reads the document as the last render left it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rhfErrors, formState, formErrors, fields, methods])

  // Field mode: a field whose pending value failed a check, also one a component ran itself (such as a cell of
  // `RecordRows`), counts as failed and so as unsaved until it is saved or back at its stored value.
  useEffect(() => {
    if (latest.current.options.save.mode !== 'field') return
    const names = new Set(Object.keys(flattenErrors(rhfErrors).fieldErrors).map(name => name.split('.')[0]))
    const failed = [...names].filter(name => isPending(name) && !inFlight.current.has(name))
    if (failed.length === 0) return
    setStatuses(current => {
      const open = failed.filter(name => current[name] !== 'error' && current[name] !== 'saving')
      return open.length === 0 ? current : {...current, ...Object.fromEntries(open.map(name => [name, 'error' as const]))}
    })
    // `rhfErrors` is mutated in place by react-hook-form; `formState` changes identity with every update.
  }, [rhfErrors, formState, isPending])

  const todayTime = options.today?.getTime()
  const today = useMemo(() => (todayTime === undefined ? undefined : new Date(todayTime)), [todayTime])

  const currentRecord = stored !== null && stored.base === options.record ? stored.record : options.record
  const anyFieldBusy = Object.values(statuses).some(status => status === 'saving')
  const anyFieldPendingError = Object.values(statuses).some(status => status === 'error')
  const dirty = saveMode === 'explicit' ? isDirty : anyFieldBusy || anyFieldPendingError
  const saving = saveMode === 'explicit' ? submitting : anyFieldBusy

  return useMemo<RecordForm<Row, Values, Output>>(
    () => ({
      methods,
      fields,
      record: currentRecord,
      saveMode,
      dirty,
      saving,
      fieldStatus,
      errors,
      submit,
      discard,
      commitField,
      commitPending,
      commitRow: hasSaveRow ? commitRow : null,
      leaveGuard,
      setFieldValue,
      focusField,
      registerReveal,
      isLocked,
      clearedBy,
      today,
      optionsOf,
      loadOptions,
    }),
    [
      methods,
      fields,
      currentRecord,
      saveMode,
      dirty,
      saving,
      fieldStatus,
      errors,
      submit,
      discard,
      commitField,
      commitPending,
      hasSaveRow,
      commitRow,
      leaveGuard,
      setFieldValue,
      focusField,
      registerReveal,
      isLocked,
      clearedBy,
      today,
      optionsOf,
      loadOptions,
    ],
  )
}
