// Form data: what a form validates against, what a save answers, how errors
// reach a field and the error overview, where a field stands in a form and
// which actions it carries, and which values give way when a field they
// depend on changes (R-27).
//
// Pure types and functions, no runtime React and no form library: a server
// action validates and answers with the same types and functions the client
// reads. A schema is anything that implements Standard Schema
// (https://standardschema.dev), which zod 3.25 and zod 4 both do, so the
// library validates without importing zod.

import type {ReactNode} from 'react'
import type {Action} from './actions'
import {isoDay} from './date-presets'
import {toInstantValue} from './datetime'
import {isMissingFieldValue} from './field-format'
import {dependencyIdsOf, getFieldValue, optionsForContext, type FieldDefinition, type FieldOption, type FieldReference, type FieldType} from './fields'

// --- Standard Schema ---------------------------------------------------------

/** One segment of an issue's path: a key, or a key wrapped in an object. */
export type StandardSchemaPathSegment = PropertyKey | {readonly key: PropertyKey}

export interface StandardSchemaIssue {
  readonly message: string
  readonly path?: ReadonlyArray<StandardSchemaPathSegment> | undefined
}

export type StandardSchemaResult<Output> =
  | {readonly value: Output; readonly issues?: undefined}
  | {readonly issues: ReadonlyArray<StandardSchemaIssue>}

export interface StandardSchemaProps<Input, Output> {
  readonly version: 1
  readonly vendor: string
  readonly validate: (value: unknown) => StandardSchemaResult<Output> | Promise<StandardSchemaResult<Output>>
  readonly types?: {readonly input: Input; readonly output: Output} | undefined
}

/** A schema of version 1 of Standard Schema, e.g. a zod 3.25 or zod 4 schema. */
export interface StandardSchema<Input = unknown, Output = Input> {
  readonly '~standard': StandardSchemaProps<Input, Output>
}

/** The values a schema reads, e.g. the values of a form. */
export type SchemaInput<Schema> = Schema extends StandardSchema<infer Input, unknown> ? Input : never

/** The values a schema returns once they are valid, e.g. what a form submits. */
export type SchemaOutput<Schema> = Schema extends StandardSchema<unknown, infer Output> ? Output : never

// --- Issues and errors -------------------------------------------------------

/** One problem with the values: the dotted name of the field (`''` for the values as a whole) and the message. */
export interface FormIssue {
  name: string
  message: string
}

/**
 * The name of the field an issue's path points to: segments joined with dots,
 * as react-hook-form names fields (`positions.2.amount`); `''` without a path.
 */
export function issueName(path: StandardSchemaIssue['path']): string {
  if (path === undefined) return ''
  return path.map(segment => String(typeof segment === 'object' && segment !== null ? segment.key : segment)).join('.')
}

export type SchemaValidation<Output> = {ok: true; value: Output} | {ok: false; issues: FormIssue[]}

/** Validates `values` against a Standard Schema; synchronous and asynchronous schemas alike. */
export async function validateSchema<Input, Output>(schema: StandardSchema<Input, Output>, values: unknown): Promise<SchemaValidation<Output>> {
  const result = await schema['~standard'].validate(values)
  if (result.issues === undefined) return {ok: true, value: result.value}
  return {ok: false, issues: result.issues.map(issue => ({name: issueName(issue.path), message: issue.message}))}
}

/**
 * What is wrong with the values, in the shape zod's `flatten` produces: messages about the values as a whole, and
 * messages per field by dotted name. A server action returns it inside a failed `FormSaveResult`.
 */
export interface FormErrors {
  formErrors: string[]
  fieldErrors: Record<string, string[]>
}

/**
 * The issues of a schema as `FormErrors`, e.g. on the server:
 * `formErrorsFromIssues(schema.safeParse(input).error.issues)`. Each message is kept once per name.
 */
export function formErrorsFromIssues(issues: ReadonlyArray<StandardSchemaIssue | FormIssue>): FormErrors {
  const formErrors: string[] = []
  const fieldErrors: Record<string, string[]> = {}
  for (const issue of issues) {
    const name = 'name' in issue ? issue.name : issueName(issue.path)
    const list = name === '' ? formErrors : (fieldErrors[name] ??= [])
    if (!list.includes(issue.message)) list.push(issue.message)
  }
  return {formErrors, fieldErrors}
}

/** The errors of `errors` that concern `name` or a field inside it, e.g. the one field a field-wise save checked. */
export function formErrorsFor(errors: FormErrors, name: string): FormErrors {
  const fieldErrors = Object.fromEntries(Object.entries(errors.fieldErrors).filter(([key]) => isWithin(key, name)))
  return {formErrors: [], fieldErrors}
}

/** Whether `name` is `scope` or a field inside it (`positions.2.amount` is inside `positions`). */
export function isWithin(name: string, scope: string): boolean {
  return name === scope || name.startsWith(`${scope}.`)
}

/** A nested error as react-hook-form keeps it: `{message, type}` at the field's place in the values. */
export interface NestedFieldError {
  message: string
  type: string
}

/**
 * The field errors as one nested object in the shape of the values, as react-hook-form's resolver and `setError`
 * expect it: `{positions: [, , {amount: {message, type}}]}`. A numeric segment makes an array. The first message
 * of a name wins; a name inside a field that already carries an error is dropped.
 */
export function nestFieldErrors(fieldErrors: Record<string, string[]>, type = 'validate'): Record<string, unknown> {
  const root: Record<string, unknown> = {}
  for (const [name, messages] of Object.entries(fieldErrors)) {
    const message = messages[0]
    if (name === '' || message === undefined) continue
    const segments = name.split('.')
    let node: Record<string, unknown> | unknown[] = root
    let blocked = false
    for (let index = 0; index < segments.length - 1; index++) {
      const key = segments[index]
      const container = node as Record<string, unknown>
      const existing = container[key]
      if (isNestedError(existing)) {
        blocked = true
        break
      }
      if (typeof existing !== 'object' || existing === null) container[key] = /^\d+$/.test(segments[index + 1]) ? [] : {}
      node = container[key] as Record<string, unknown> | unknown[]
    }
    const last = segments[segments.length - 1]
    const container = node as Record<string, unknown>
    if (!blocked && container[last] === undefined) container[last] = {message, type} satisfies NestedFieldError
  }
  return root
}

function isNestedError(value: unknown): value is NestedFieldError {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && typeof (value as {message?: unknown}).message === 'string'
}

/**
 * What a save answers. `void` or `{ok: true}` is a success; `record` is the record as stored, and the form takes
 * its values from it. `{ok: false}` carries what the server found: `formErrors` and `fieldErrors` as `FormErrors`,
 * `message` as one more message about the values as a whole. A save that throws counts as a failure whose message
 * stands for the form.
 *
 * Plain data only, so a Next server action returns it as it is: an error thrown in a server action reaches the
 * client without its message in production.
 */
export type FormSaveResult = void | undefined | {ok: true; record?: unknown} | FormSaveFailure

/** A failed `FormSaveResult`: `message` and `formErrors` about the values as a whole, `fieldErrors` by field. */
export type FormSaveFailure = {ok: false; message?: string} & Partial<FormErrors>

/** A `FormSaveResult` in the one shape the form reads; internal to the form, never sent. */
export type NormalizedSaveResult = {ok: true; record?: unknown} | {ok: false; errors: FormErrors}

/** A `FormSaveResult` in one shape: success with the stored record, or failure with every message. */
export function normalizeSaveResult(result: FormSaveResult): NormalizedSaveResult {
  if (result === undefined || result === null || result.ok) return {ok: true, record: result?.record}
  const formErrors = [...(result.formErrors ?? [])]
  if (result.message !== undefined && result.message !== '' && !formErrors.includes(result.message)) formErrors.push(result.message)
  return {ok: false, errors: {formErrors, fieldErrors: {...result.fieldErrors}}}
}

/**
 * A save that threw, as the failed `FormSaveResult` a server action returns: the error's message about the form,
 * else `fallback`.
 */
export function saveFailure(error: unknown, fallback: string): FormSaveFailure {
  return {ok: false, message: error instanceof Error && error.message !== '' ? error.message : fallback}
}

/** One line of the error overview: `name` is `null` for a message about the values as a whole. */
export interface FormErrorEntry {
  name: string | null
  label: string
  message: string
}

/**
 * The lines of the error overview: messages about the form first, then one line per field in the order the form
 * shows its fields (`order`: field names; a name inside a listed one, e.g. a column of a child row, takes its
 * place), names the order does not know last. A field shows its first message. `labelOf` names a field.
 */
export function orderFormErrors(errors: FormErrors, order: readonly string[], labelOf: (name: string) => string): FormErrorEntry[] {
  const position = (name: string) => {
    const index = order.findIndex(entry => isWithin(name, entry))
    return index < 0 ? order.length : index
  }
  const fieldEntries = Object.entries(errors.fieldErrors)
    .filter(([name, messages]) => name !== '' && messages.length > 0)
    .map(([name, messages], index) => ({name, message: messages[0], rank: position(name), index}))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({name, message}) => ({name, label: labelOf(name), message}))
  return [...errors.formErrors.map(message => ({name: null, label: '', message})), ...fieldEntries]
}

// --- Values ------------------------------------------------------------------

/**
 * The values of a form over the fields of `Row`: by field id, typed as the record's own values where a field id is
 * a key of `Row`. Like react-hook-form's start values they are partial, and a value the record lacks is its field's
 * empty value, so a schema still reports what is missing.
 */
export type FormValues<Row> = Partial<Row> & Record<string, unknown>

/**
 * The form values of a record: each field's value by its id, read as the table reads it (`value` of the field,
 * else `row[id]`). `names` limits it to those fields; a missing value becomes the field's empty value, so every
 * input starts controlled.
 */
export function formValuesOf<Row>(fields: readonly FieldDefinition<Row>[], record: Row | undefined, names?: readonly string[]): FormValues<Row> {
  const wanted = names === undefined ? null : new Set(names)
  const values: Record<string, unknown> = {}
  for (const field of fields) {
    if (wanted !== null && !wanted.has(field.id)) continue
    const value = record === undefined ? undefined : getFieldValue(field, record)
    values[field.id] = value === undefined ? emptyFieldValue(field) : value
  }
  return values as FormValues<Row>
}

/** The value a field of type `Type` holds when it holds nothing; see `emptyFieldValue`. */
export type EmptyFieldValue<Type extends FieldType> = Type extends 'text' | 'richText'
  ? ''
  : Type extends 'multiSelect' | 'files'
    ? never[]
    : Type extends 'boolean'
      ? false
      : Type extends 'dateRange'
        ? {from: null; to: null}
        : null

/**
 * The value of a field that holds nothing: `''` for text, `[]` for lists, `false` for a boolean, a range without
 * ends for `dateRange`, `null` for every other type. "Clear" sets it.
 */
export function emptyFieldValue<Type extends FieldType>(field: {readonly type: Type}): EmptyFieldValue<Type> {
  return emptyValueOfType(field.type) as EmptyFieldValue<Type>
}

function emptyValueOfType(type: FieldType): unknown {
  switch (type) {
    case 'text':
    case 'richText':
      return ''
    case 'multiSelect':
    case 'files':
      return []
    case 'boolean':
      return false
    case 'dateRange':
      return {from: null, to: null}
    default:
      return null
  }
}

// --- Dependent fields (R-27) -------------------------------------------------

/** The values of the fields `field` depends on, each by its id; `{}` for a field without `dependsOn`. */
export function dependencyContextOf<Row>(field: FieldDefinition<Row>, values: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(dependencyIdsOf(field).map(id => [id, values[id]]))
}

/** The ids of the fields `field` depends on that hold no value yet, in the order `dependsOn` names them. */
export function lockingDependencies<Row>(field: FieldDefinition<Row>, values: Readonly<Record<string, unknown>>): string[] {
  return dependencyIdsOf(field).filter(id => isMissingFieldValue(values[id]))
}

/** Whether the field waits for a field it depends on: one of them holds no value yet. */
export function isFieldLocked<Row>(field: FieldDefinition<Row>, values: Readonly<Record<string, unknown>>): boolean {
  return lockingDependencies(field, values).length > 0
}

/** The options of a `select` or `multiSelect` field while the values are `values`: `optionsFor` if given, else `options`. */
export function fieldOptionsFor<Row>(field: FieldDefinition<Row>, values: Readonly<Record<string, unknown>>): FieldOption[] {
  return optionsForContext(field, dependencyContextOf(field, values))
}

/**
 * Whether `value` still holds for the field once the fields it depends on hold `context`. An empty value holds;
 * otherwise `isValidFor` of the field decides, else a select keeps an option of `optionsFor(context)` and a multi
 * select keeps only such options, and every other value gives way.
 */
export function isDependentValueValid<Row>(field: FieldDefinition<Row>, value: unknown, context: Record<string, unknown>): boolean {
  if (isMissingFieldValue(value)) return true
  if (field.isValidFor) return field.isValidFor(value, context)
  // Loaded options are not known here: the value of another context gives way.
  if ((field.type === 'select' || field.type === 'multiSelect') && field.loadOptionsFor !== undefined) return false
  if (field.type === 'select' || field.type === 'multiSelect') {
    const options = new Set(optionsForContext(field, context).map(option => option.value))
    return Array.isArray(value) ? value.every(entry => options.has(String(entry))) : options.has(String(value))
  }
  return false
}

/** A field a change cleared: `name` lost its value because `cause`, a field it depends on, changed. */
export interface DependentReset {
  name: string
  cause: string
}

/**
 * What a change of `changed` does to the fields that depend on it, directly or through others, alone or beside other
 * fields: each dependent value that no longer holds becomes its field's empty value, which in turn checks the fields
 * depending on that one.
 * Returns the new values (the same object when nothing changed), the fields that were cleared, in the order they
 * were cleared, and the fields that took the only option left (`selectOnlyOption`). A multi select keeps the
 * entries that still hold.
 */
export function resolveDependentChange<Row>(
  fields: readonly FieldDefinition<Row>[],
  values: Readonly<Record<string, unknown>>,
  changed: string,
): {values: Record<string, unknown>; cleared: DependentReset[]; chosen: DependentReset[]} {
  let next = values as Record<string, unknown>
  const cleared: DependentReset[] = []
  const chosen: DependentReset[] = []
  const queue = [changed]
  const visited = new Set<string>()
  while (queue.length > 0) {
    const cause = queue.shift() as string
    if (visited.has(cause)) continue
    visited.add(cause)
    for (const field of fields) {
      if (!dependencyIdsOf(field).includes(cause)) continue
      const value = next[field.id]
      const context = dependencyContextOf(field, next)
      const valid = isDependentValueValid(field, value, context)
      const only = valid && !isMissingFieldValue(value) ? null : onlyOption(field, context)
      if (only !== null) {
        if (next === values) next = {...values}
        next[field.id] = only
        chosen.push({name: field.id, cause})
        queue.push(field.id)
        continue
      }
      if (valid) continue
      const kept = field.type === 'multiSelect' && Array.isArray(value) && !field.isValidFor ? keptOptions(field, value, context) : null
      if (next === values) next = {...values}
      next[field.id] = kept !== null && kept.length > 0 ? kept : emptyFieldValue(field)
      cleared.push({name: field.id, cause})
      queue.push(field.id)
    }
  }
  return {values: next, cleared, chosen}
}

/** The value of the only option a `select` with `selectOnlyOption` has for `context`; `null` otherwise. */
function onlyOption<Row>(field: FieldDefinition<Row>, context: Record<string, unknown>): string | null {
  if (field.type !== 'select' || field.selectOnlyOption !== true || field.loadOptionsFor !== undefined) return null
  if (lockingDependencies(field, context).length > 0) return null
  const options = optionsForContext(field, context)
  return options.length === 1 ? options[0].value : null
}

// --- Fields shown under a condition ------------------------------------------

/** Whether a field stands in a form with these values: its `visibleWhen` holds, or it has none. */
export function isFieldVisible<Row>(field: FieldDefinition<Row>, values: Readonly<Record<string, unknown>>): boolean {
  return field.visibleWhen === undefined || field.visibleWhen(values)
}

/**
 * The values without those of hidden fields (`visibleWhen`): what the form validates and submits. A server action
 * checks with the same function, e.g. `validateSchema(schema, visibleFormValues(fields, input))`. The same object
 * when every field is visible.
 */
export function visibleFormValues<Row, Values extends Readonly<Record<string, unknown>>>(fields: readonly FieldDefinition<Row>[], values: Values): Values {
  const hidden = fields.filter(field => !isFieldVisible(field, values)).map(field => field.id)
  if (hidden.length === 0) return values
  const visible: Record<string, unknown> = {...values}
  for (const id of hidden) delete visible[id]
  return visible as Values
}

function keptOptions<Row>(field: FieldDefinition<Row>, value: unknown[], context: Record<string, unknown>): unknown[] {
  const options = new Set(fieldOptionsFor(field, context).map(option => option.value))
  return value.filter(entry => options.has(String(entry)))
}

// --- Field actions (R-19) ----------------------------------------------------

/**
 * Actions the library brings: `clear` empties the field; `now` sets today on a `date`, this month on a `month`,
 * the current time on a `time` field and the current instant, to the minute, on a `datetime` field; `tomorrow` sets
 * tomorrow on a `date` and the same moment tomorrow on a `datetime` field; `me` sets the current person
 * (`UiProviders currentPerson`) on a `person` field and is not offered while none is provided. Labels and icons come
 * from the field renderer.
 */
export type FieldActionPreset = 'clear' | 'now' | 'tomorrow' | 'me'

export interface FieldActionContext {
  /** Name of the field in the form. */
  name: string
  value: unknown
  values: Readonly<Record<string, unknown>>
  /** Sets the field's value as an input would: the form marks it changed, a field-wise save saves it. */
  setValue: (value: unknown) => void
}

/** An action of the app at a field, e.g. "create" beside a reference that opens the app's own dialog. */
export interface FieldAction extends Pick<Action, 'id' | 'label' | 'icon' | 'shortcut' | 'tone' | 'disabled' | 'hidden'> {
  run: (context: FieldActionContext) => void | Promise<void>
  /**
   * Makes the action a toggle: while it returns `true` the button reads as pressed (`aria-pressed`). The app keeps the
   * state itself, e.g. whether a reference lists all candidates, and filters its own options by it.
   */
  pressed?: (context: FieldActionContext) => boolean
}

export type FieldActionEntry = FieldActionPreset | FieldAction

/** The actions beside a field: at most three (R-19); more go into `menuActions`. */
export type FieldEdgeActions =
  | readonly []
  | readonly [FieldActionEntry]
  | readonly [FieldActionEntry, FieldActionEntry]
  | readonly [FieldActionEntry, FieldActionEntry, FieldActionEntry]

export const MAX_FIELD_EDGE_ACTIONS = 3

/**
 * Whether a preset applies to the field: `clear` to every field, `now` to `date`, `datetime`, `month` and `time`,
 * `tomorrow` to `date` and `datetime`, `me` to `person`.
 */
export function isFieldActionPresetAvailable<Row>(preset: FieldActionPreset, field: FieldDefinition<Row>): boolean {
  switch (preset) {
    case 'clear':
      return true
    case 'now':
      return field.type === 'date' || field.type === 'datetime' || field.type === 'month' || field.type === 'time'
    case 'tomorrow':
      return field.type === 'date' || field.type === 'datetime'
    case 'me':
      return field.type === 'person'
  }
}

/** The value a preset sets, relative to `now`; `undefined` when the preset does not apply to the field. */
export function fieldActionPresetValue<Row>(preset: FieldActionPreset, field: FieldDefinition<Row>, now: Date): unknown {
  if (preset === 'clear') return emptyFieldValue(field)
  if (preset === 'me') return undefined
  if (preset === 'tomorrow') {
    if (field.type !== 'date' && field.type !== 'datetime') return undefined
    const next = new Date(now)
    next.setDate(next.getDate() + 1)
    return field.type === 'date' ? isoDay(next) : toInstantValue(new Date(Math.floor(next.getTime() / 60_000) * 60_000))
  }
  switch (field.type) {
    case 'date':
      return isoDay(now)
    case 'month':
      return isoDay(now).slice(0, 7)
    case 'time':
      return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    case 'datetime':
      return toInstantValue(new Date(Math.floor(now.getTime() / 60_000) * 60_000))
    default:
      return undefined
  }
}

// --- Fields in a form --------------------------------------------------------

/** How a field stands: `field` as an input with its label, `chip` as a compact chip that opens a picker (a property row). */
export type FieldAppearance = 'field' | 'chip'

/**
 * How an editable field shows itself. `control`: the input stands open. `quiet`: the value reads as text and becomes
 * the input on click, Enter or F2. A switch, a file list and a rating stand open in both.
 */
export type FieldPresentation = 'control' | 'quiet'

/** What a display override of a field receives. */
export interface FieldDisplayContext<Row = unknown> {
  field: FieldDefinition<Row>
  value: unknown
  /** The record the value belongs to; absent in a form that creates one. */
  record: Row | undefined
}

/** What an editor override of a field receives; the same contract the field's own input keeps. */
export interface FieldEditorContext<Row = unknown> {
  field: FieldDefinition<Row>
  name: string
  value: unknown
  /** Sets the draft value. */
  onChange: (value: unknown) => void
  /** The user is done: a field-wise save saves now. A picker calls it on choosing, an input on blur or Enter. */
  onCommit: () => void
  onBlur: () => void
  /** The values of the fields this one depends on, each by its id. */
  context: Record<string, unknown>
  invalid: boolean
  disabled: boolean
  /** Id the label points to. */
  id: string
  /**
   * The form of the container the editor stands in. `chip`: the editor fills the popover of a chip in a record's head
   * row, whose trigger the library renders; it calls `onCommit` when the user is done, which closes the popover.
   */
  appearance: FieldAppearance
}

/**
 * Where and how one field stands in a form, a section or a panel. The field itself comes from its definition;
 * this says what differs at this place.
 */
export interface FieldPlacement {
  /** Id of the field in the definitions of the form; also its name in the form's values. */
  field: string
  /** Replaces the field's label at this place. */
  label?: string
  /**
   * Hides the label from sight; it stays the field's accessible name. E.g. a slider repeated in every row of a list,
   * whose rows name the field once in their heading.
   */
  labelHidden?: boolean
  description?: string
  /** Small text beside the label, e.g. a unit. A field that may stay empty says so with `optional`. */
  hint?: string
  /** Marks the field as one that may stay empty, in fixed words beside the label (`recordField.optional`). */
  optional?: boolean
  /**
   * Empty text: the input's placeholder, and what an empty value reads as where it only reads, e.g. "Add a note…"
   * at a `richText` field.
   */
  placeholder?: string
  /** Marks the label as required. Whether a value is required is the schema's decision. */
  required?: boolean
  /**
   * Shows the value without an input. Default: a record page and a detail panel edit what the definition marks
   * `editable`, a form edits every field it places. Among open inputs (`control`) the value reads in the frame of a
   * field; in a row of chips it is a read-only chip of the same form, e.g. the source a record came from.
   */
  readOnly?: boolean
  /**
   * Locks the input while it stays in sight, as `Action.disabled` does: `true`, or the reason, which stands under
   * the field and names it to assistive technology, e.g. "Not supported by this provider".
   */
  disabled?: boolean | string
  /**
   * The field waits for what the app loads before it can be filled, e.g. the options of a choice the app fetches
   * itself: it keeps its label and stands as a busy placeholder in the shape of its input (or chip) until it is
   * `false`. Options a field loads through `loadOptions` or `loadOptionsFor` show their state in the input instead.
   */
  loading?: boolean
  /**
   * Shows the field only on request: in its place stands a link-shaped button with this text, e.g. "Override title";
   * `true` takes the label `recordField.reveal` ("Add {field}"). The press shows the field and moves the focus into
   * it; a value, an error or `focusField` show it as well. Once shown it stays. A row of chips shows the field always.
   */
  collapsed?: string | true
  /**
   * An element at the end of the input, e.g. a check icon with a tooltip: inside the text box of a free input of one
   * line, beside every other input and beside a quiet value. Unlike `suffix` it may be interactive.
   */
  trailing?: ReactNode
  /** Grid columns the field spans in a section with `columns`; `full` spans the row. Default 1. */
  span?: 1 | 2 | 3 | 'full'
  /** Default `field`; a section with `layout: 'chips'` shows every field as `chip`. */
  appearance?: FieldAppearance
  /**
   * Wins over the presentation of the section or the fields around it, e.g. one long text that reads quietly with
   * a pencil in a form whose inputs stand open. Default: what the section says, else `quiet` when the record saves
   * per field and `control` when it saves explicitly.
   */
  presentation?: FieldPresentation
  /** At most three actions beside the field (R-19). */
  actions?: FieldEdgeActions
  /** Further actions in a menu at the edge. */
  menuActions?: readonly FieldActionEntry[]
  /**
   * Replaces how the value reads (R-30); the library keeps label, error and saving state around it. In a chip it is
   * what the chip reads.
   */
  display?: (context: FieldDisplayContext) => ReactNode
  /**
   * Replaces the input. It calls `onChange` for the draft and `onCommit` when the user is done. In a chip it fills the
   * chip's popover; the chip itself stays the library's (`FieldEditorContext.appearance`).
   */
  editor?: (context: FieldEditorContext) => ReactNode
  /**
   * How a candidate reads in the list of the input of a `reference` or `person` field at this place; wins over the
   * definition's `renderOption`. Other types ignore it.
   */
  renderOption?: (reference: FieldReference) => ReactNode
  /** How the chosen record reads in the closed input at this place; as `renderOption`. */
  renderValue?: (reference: FieldReference) => ReactNode
  /** Passive content after the value and the input at this place; wins over the definition's `suffix`. */
  suffix?: (value: unknown, record: unknown) => ReactNode
}

/** A field at its place: its id alone, or a placement. */
export type FieldEntry = string | FieldPlacement

export function fieldPlacementOf(entry: FieldEntry): FieldPlacement {
  return typeof entry === 'string' ? {field: entry} : entry
}

/** What a client module adds to a field definition, or a placement to the field at its place. */
export interface FieldRendering<Row> {
  /** `reference` and `person` fields; other types ignore it. */
  renderOption?: (reference: FieldReference) => ReactNode
  /** `reference` and `person` fields; other types ignore it. */
  renderValue?: (reference: FieldReference) => ReactNode
  suffix?: (value: unknown, row: Row | undefined) => ReactNode
}

function withRendering<Row>(field: FieldDefinition<Row>, rendering: FieldRendering<Row>): FieldDefinition<Row> {
  const {renderOption, renderValue, suffix} = rendering
  const reference = field.type === 'reference' || field.type === 'person'
  if (suffix === undefined && (!reference || (renderOption === undefined && renderValue === undefined))) return field
  return {
    ...field,
    ...(suffix === undefined ? {} : {suffix}),
    ...(reference && renderOption !== undefined ? {renderOption} : {}),
    ...(reference && renderValue !== undefined ? {renderValue} : {}),
  }
}

/**
 * The field as it stands at a place: the definition with the placement's `renderOption`, `renderValue` and `suffix`
 * in place of its own. The same definition when the placement sets none of them.
 */
export function fieldAtPlacement<Row>(field: FieldDefinition<Row>, placement: Omit<FieldPlacement, 'field'>): FieldDefinition<Row> {
  return withRendering(field, placement as FieldRendering<Row>)
}

/**
 * The definitions with the rendering a client module adds, by field id; the rest unchanged and in order. The
 * definitions stay a data module that the server imports too, and the client module that renders them adds what
 * holds JSX, e.g. `extendFields(ticketFields, {followUpOf: {renderOption, renderValue}})`. An id naming no field
 * throws.
 */
export function extendFields<Row>(fields: readonly FieldDefinition<Row>[], extensions: Readonly<Record<string, FieldRendering<Row>>>): FieldDefinition<Row>[] {
  for (const id of Object.keys(extensions)) {
    if (!fields.some(field => field.id === id)) throw new Error(`No field "${id}" among the fields to extend.`)
  }
  return fields.map(field => {
    const extension = extensions[field.id]
    return extension === undefined ? field : withRendering(field, extension)
  })
}

export interface ResolvedFieldEntry<Row> {
  /** The definition as it stands at this place (`fieldAtPlacement`). */
  field: FieldDefinition<Row>
  placement: FieldPlacement
}

/**
 * The entries with their definitions, in order. Without `entries` every field in definition order. An entry
 * naming no field of `fields` is a mistake of the page and throws.
 */
export function resolveFieldEntries<Row>(fields: readonly FieldDefinition<Row>[], entries?: readonly FieldEntry[]): ResolvedFieldEntry<Row>[] {
  if (entries === undefined) return fields.map(field => ({field, placement: {field: field.id}}))
  return entries.map(entry => {
    const placement = fieldPlacementOf(entry)
    const field = fields.find(candidate => candidate.id === placement.field)
    if (field === undefined) throw new Error(`No field "${placement.field}" among the fields of the form.`)
    return {field: fieldAtPlacement(field, placement), placement}
  })
}

// --- Actions with input (R-18) -----------------------------------------------

/**
 * The small form an action opens before it runs, e.g. "set status" with a comment. It saves on its own, whichever
 * way the record saves, and the page refreshes what it shows from the app's data.
 */
export interface ActionInputSpec<Values, Output = Values> {
  /** Title of the dialog. Default: the action's label. */
  title?: string
  description?: string
  /** Default: the action's label. */
  submitLabel?: string
  /** The fields of the small form; their ids are the names of its values. */
  fields: readonly FieldDefinition<Values>[]
  /** Order and placement of the fields. Default: every field in order. */
  entries?: readonly FieldEntry[]
  schema?: StandardSchema<Values, Output>
  /** The values the form opens with; asked each time it opens. Default: every field empty. */
  defaultValues?: () => Partial<Values>
  submit(values: Output): FormSaveResult | Promise<FormSaveResult>
}

/** An `ActionInputSpec` whose value types are fixed by `actionInput`, so actions of any input share one list. */
export interface ActionInput extends ActionInputSpec<Record<string, unknown>, Record<string, unknown>> {
  readonly kind: 'actionInput'
}

/** Fixes the value types of an action's input and checks that `entries` name its fields. */
export function actionInput<Values, Output = Values>(spec: ActionInputSpec<Values, Output>): ActionInput {
  resolveFieldEntries(spec.fields, spec.entries)
  return {...(spec as unknown as ActionInputSpec<Record<string, unknown>, Record<string, unknown>>), kind: 'actionInput'}
}
