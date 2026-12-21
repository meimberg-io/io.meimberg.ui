// The contract of slice S-04 "record and form": the hooks and components that
// bind a form to field definitions and carry the page types ST-02, ST-03 and
// ST-04, as types. Each component file re-exports its props from here
// (`export type {RecordPageProps} from './record-components'`), so the
// contract stays one place that the work packages implement against.
//
// Types only. The data and pure functions they build on live in `form.ts`,
// `record.ts` and `leave-guard.ts`.

import type {FormHTMLAttributes, ReactNode, Ref, RefCallback} from 'react'
import type {DefaultValues, FieldValues, Resolver, UseFormReturn} from 'react-hook-form'
import type {CollectionError} from '../hooks/use-collection'
import type {ActionLinkComponent} from '../atoms/ActionButton'
import type {MetaRowProps} from '../organisms/MetaRow'
import type {EventMarkerPerson} from '../particles/EventMarker'
import type {ListPageLabels, ListPageProps} from '../templates/ListPage'
import type {PageProps} from '../templates/Page'
import type {Action} from './actions'
import type {FieldDefinition, FieldFile, FieldOption, FieldUpload} from './fields'
import type {DurationDisplay} from './format'
import type {
  FieldActionEntry,
  FieldAppearance,
  FieldEdgeActions,
  FieldEditorContext,
  FieldEntry,
  FieldPlacement,
  FieldPresentation,
  FormErrorEntry,
  FormSaveResult,
  StandardSchema,
} from './form'
import type {RecordArea, RecordBack, RecordFieldsLayout, RecordFieldsSection, RecordSectionEntry, RecordHistoryEntry, RecordKpi, RecordPaging, RecordSection} from './record'
import type {ControlSize} from './variants'

// --- Saving (R-17) -----------------------------------------------------------

/** `field`: each field saves on its own when the user is done with it. `explicit`: the form saves as a whole. */
export type RecordSaveMode = 'field' | 'explicit'

/** The state of one field in a field-wise save; `saved` lasts a moment after a success. */
export type FieldSaveStatus = 'idle' | 'saving' | 'saved' | 'error'

/** One field to save field-wise: its name, the new value, every value of the form and the value before. */
export interface FieldChange<Values> {
  name: string
  /** The value as the input holds it. */
  value: unknown
  /**
   * The value as the schema returns it, checked and transformed, e.g. trimmed; the same as `value` without a schema
   * or resolver.
   */
  parsed: unknown
  previous: unknown
  values: Values
}

/**
 * One change to a child row of a field-wise save (`RecordRows`); `name` is the form field that holds the rows.
 * `move` takes the row from the place `from` to the place `index`; the rows between shift by one.
 */
export type RecordRowChange =
  | {action: 'create'; name: string; index: number; row: Record<string, unknown>}
  | {action: 'update'; name: string; index: number; row: Record<string, unknown>; field: string; value: unknown}
  | {action: 'delete'; name: string; index: number; row: Record<string, unknown>}
  | {action: 'move'; name: string; from: number; index: number; row: Record<string, unknown>}

export interface FieldSave<Values> {
  mode: 'field'
  /**
   * Saves one field, e.g. through a server action. The form checks the field against the schema first and calls
   * this only for a valid value. A failed result shows its messages at the field and keeps the attempted value.
   */
  saveField(change: FieldChange<Values>): FormSaveResult | Promise<FormSaveResult>
  /** Saves one change to a child row at once. Without it `RecordRows` of this form is read only. */
  saveRow?(change: RecordRowChange): FormSaveResult | Promise<FormSaveResult>
}

export interface ExplicitSaveContext<Values> {
  /** Names of the fields that differ from the values the form started with. */
  dirtyNames: string[]
  /** The values the form started with. */
  previous: Values
}

export interface ExplicitSave<Values, Output> {
  mode: 'explicit'
  /**
   * Saves the record, called with the values the schema returned. A failed result shows its field errors at the
   * fields and every message in the error overview; the changes stay.
   */
  submit(values: Output, context: ExplicitSaveContext<Values>): FormSaveResult | Promise<FormSaveResult>
}

export type RecordSave<Values, Output> = FieldSave<Values> | ExplicitSave<Values, Output>

// --- Form state --------------------------------------------------------------

export interface UseRecordFormOptions<Row, Values extends FieldValues, Output = Values> {
  /** The fields of the record; their ids are the names of the form's values. */
  fields: readonly FieldDefinition<Row>[]
  /** The record as stored; read-only fields show its values. Without it the form creates a record. */
  record?: Row
  /**
   * Identity of the record. When it changes, the form starts over from `record` and drops what it holds. Default:
   * the form starts over when `record` is another object and the form holds no changes.
   */
  recordKey?: string
  /**
   * The values the form starts with. With `record`, the record's values win, as after a save: every defined field
   * through `formValuesOf`, and each further name listed here that the record has as a key, e.g. child rows
   * (`{positions: []}`). Without `record`, the values a new record starts from. Default: `formValuesOf(fields, record)`.
   */
  defaultValues?: DefaultValues<Values>
  /** Validates on the client; the server checks again on save. */
  schema?: StandardSchema<Values, Output>
  /** A resolver of react-hook-form instead of `schema`, e.g. `zodResolver` with options of its own. */
  resolver?: Resolver<Values, unknown, Output>
  save: RecordSave<Values, Output>
  /** Asks before leaving unsaved changes (R-17). Default true. */
  leaveGuard?: boolean
  /**
   * The day that counts as today in the form's inputs: the pickers' today and `now` of a field action on a date or
   * month. Default: the runtime's today. An app that renders on a server passes the user's day.
   */
  today?: Date
}

/**
 * A form bound to field definitions, from `useRecordForm`. Every component of this slice reads it, from its prop or
 * from the surrounding `Form`.
 */
export interface RecordForm<Row, Values extends FieldValues = FieldValues, Output = Values> {
  /** react-hook-form's own API, for what the binding does not cover. */
  methods: UseFormReturn<Values, unknown, Output>
  fields: readonly FieldDefinition<Row>[]
  record: Row | undefined
  saveMode: RecordSaveMode
  /**
   * `explicit`: a value differs from where the form started. `field`: a field holds a value that is not saved yet,
   * because it is saving or its save failed. The leave guard and the save bar read it.
   */
  dirty: boolean
  /** A save runs: the whole record, or in field mode any field or row. */
  saving: boolean
  /** Field mode: the state of one field. */
  fieldStatus: (name: string) => FieldSaveStatus
  /** Every current error for the overview, in the order the page shows its fields (see `orderFormErrors`). */
  errors: FormErrorEntry[]
  /**
   * Explicit mode: validates, saves and maps what the server answered. Resolves `true` on success; the form then
   * starts over from the stored record, or from the submitted values when the answer holds no record.
   */
  submit: () => Promise<boolean>
  /**
   * Explicit mode: returns every field to where the form started and clears server errors. Field mode: returns each
   * field that holds a value not saved, e.g. after a save that failed, to its stored value.
   */
  discard: () => void
  /** Field mode: checks one field and saves it when its value changed. Resolves `true` when it is saved or unchanged. */
  commitField: (name: string) => Promise<boolean>
  /**
   * Field mode: saves every field whose value is not saved yet and waits for the saves that run, e.g. before a dialog
   * closes. Resolves `true` when every field is saved. Explicit mode resolves `true` at once.
   */
  commitPending: () => Promise<boolean>
  /**
   * Field mode: saves one change to a child row through `FieldSave.saveRow`, after the rows field holds the change.
   * A failure shows its messages at the row's fields and keeps the change. `null` without `saveRow`: the rows are
   * read only. Resolves `true` on success.
   */
  commitRow: ((change: RecordRowChange) => Promise<boolean>) | null
  /** Whether leaving with unsaved changes asks (`UseRecordFormOptions.leaveGuard`). */
  leaveGuard: boolean
  /** Sets a value as an input does; checks the fields that depend on it (R-27) and clears what no longer holds. */
  setFieldValue: (name: string, value: unknown) => void
  /** Moves the focus to a field: a page first opens the tab and section that hold it (`registerReveal`). */
  focusField: (name: string) => void
  /** Lets a page open what hides a field, e.g. a tab, before `focusField` moves the focus; returns the unregister. */
  registerReveal: (reveal: (name: string) => void) => () => void
  /** The field waits for a field it depends on (R-27). */
  isLocked: (name: string) => boolean
  /** The field was cleared because a field it depends on changed, by the id of that field; `null` otherwise. */
  clearedBy: (name: string) => string | null
  /** `UseRecordFormOptions.today`: the day the form's inputs count as today; `undefined` for the runtime's today. */
  today: Date | undefined
  /**
   * The options a `select` or `multiSelect` field offers for the form's current values, as they stand, each with
   * every property of the app's own, e.g. to show what the chosen option carries. With `loadOptionsFor`: those loaded
   * for the current values of the fields it depends on, `idle` until a load ran for them (an input opened, the field
   * held a value no known option named, or `loadOptions`), then `loading`, `ready` or `error`. Without it: what
   * `optionsFor` or `options` give and the options `create` added, `ready`. Renders the form's component again when
   * a load starts or settles. Any other name: no options, `ready`.
   */
  optionsOf: <Option extends FieldOption = FieldOption>(name: string) => FieldOptionsState<Option>
  /**
   * Loads the options of a field with `loadOptionsFor` for the form's current values, unless they are loaded or
   * loading, the same load an input of the field runs, e.g. to show them before the input opens. Resolves with
   * them; rejects as the load does. A field waiting for a field it depends on resolves `[]` without loading, a field
   * without `loadOptionsFor` with what `optionsOf` gives.
   */
  loadOptions: <Option extends FieldOption = FieldOption>(name: string) => Promise<readonly Option[]>
}

/** Where the options of a field stand: `loadOptionsFor` loads them (`idle` before it ran), every other select has them. */
export type FieldOptionsStatus = 'idle' | 'loading' | 'ready' | 'error'

/** The options of a field for the form's current values (`RecordForm.optionsOf`). */
export interface FieldOptionsState<Option extends FieldOption = FieldOption> {
  options: readonly Option[]
  status: FieldOptionsStatus
}

/** The hook `useRecordForm` in `src/hooks/use-record-form.ts`. */
export type UseRecordForm = <Row, Values extends FieldValues, Output = Values>(
  options: UseRecordFormOptions<Row, Values, Output>,
) => RecordForm<Row, Values, Output>

export interface FormLabels {
  /** Title of the question before leaving unsaved changes. */
  leaveTitle: string
  leaveDescription: string
  /** Leaves and drops the changes. */
  leaveConfirm: string
  /** Stays on the page, or in the dialog. */
  leaveCancel: string
  /** Title of the question before a dialog with a form closes and drops its changes. */
  dialogLeaveTitle: string
  dialogLeaveDescription: string
  /** Closes the dialog and drops the changes. */
  dialogLeaveConfirm: string
  /** The message of a save that failed without saying why. */
  saveFailed: string
}

export interface FormProps<Row, Values extends FieldValues, Output> extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'children'> {
  form: RecordForm<Row, Values, Output>
  /** Cmd+S or Ctrl+S submits in explicit mode. Default true. */
  saveShortcut?: boolean
  /**
   * Cmd+Enter or Ctrl+Enter submits in explicit mode while the focus is inside the form, a text area included, e.g.
   * a form to capture a note. Default false.
   */
  submitShortcut?: boolean
  children: ReactNode
  labels?: Partial<FormLabels>
}

/** What a bound `FormField` hands its render function. */
export interface FormFieldBinding {
  name: string
  value: unknown
  onChange: (value: unknown) => void
  onBlur: () => void
  ref: RefCallback<HTMLElement>
  invalid: boolean
  disabled: boolean
}

/**
 * What `FormField` gains: with `name` inside a `Form` it shows that field's error from the schema and the server,
 * and a function as `children` receives the binding. The controlled use without `name` stays as it is.
 */
export interface FormFieldBindingProps {
  name?: string
  children: ReactNode | ((binding: FormFieldBinding) => ReactNode)
}

/** The hook `useLeaveGuard` in `src/hooks/use-leave-guard.ts`; `Form` calls it with the form's `dirty`. */
export interface UseLeaveGuardOptions {
  /** Asks only while this is true. */
  when: boolean
  labels?: Partial<FormLabels>
}

export interface LeaveGuardHandle {
  /** Asks when `when` holds; resolves `true` to leave. For a cancel button and the app's own navigation. */
  confirm: () => Promise<boolean>
  /** The question as an alert dialog; the caller renders it. */
  dialog: ReactNode
}

export type UseLeaveGuard = (options: UseLeaveGuardOptions) => LeaveGuardHandle

export interface FormErrorSummaryLabels {
  /** Heading; `{count}` is the number of entries. */
  title: string
  titleOne: string
}

/** The error overview: every message, a field's message as a link that jumps to the field. Renders nothing without errors. */
export interface FormErrorSummaryProps<Row = unknown, Values extends FieldValues = FieldValues, Output = Values> {
  /** Default: the form of the surrounding `Form`. */
  form?: RecordForm<Row, Values, Output>
  className?: string
  labels?: Partial<FormErrorSummaryLabels>
}

export interface SaveBarLabels {
  changed: string
  save: string
  discard: string
  saving: string
  /** `{count}` is the number of errors; jumps to the overview. */
  errors: string
  errorsOne: string
}

/** The bar of explicit saving: shows that something changed, offers save and discard. Hidden without changes. */
export interface SaveBarProps<Row = unknown, Values extends FieldValues = FieldValues, Output = Values> {
  /** Default: the form of the surrounding `Form`. */
  form?: RecordForm<Row, Values, Output>
  /** `sticky` (default) stands at the bottom of the scrolling area, `static` where it is placed. */
  position?: 'sticky' | 'static'
  className?: string
  labels?: Partial<SaveBarLabels>
}

// --- Fields from definitions -------------------------------------------------

/**
 * The input of one field, chosen by its type: `TextField`, `RichTextField`, `NumberField`, `CurrencyField`,
 * `PercentField`, `DurationField`, `DatePicker`, `TimeField`, `MonthPicker`, `DateRangePicker`, `Select`,
 * `MultiSelect` or `TagInput`, `Combobox` for references and persons, `Switch`, `FileField`. Controlled, without
 * label and form; `RecordField` puts it in place.
 */
export interface FieldInputProps<Row> {
  field: FieldDefinition<Row>
  value: unknown
  onChange: (value: unknown) => void
  /** The user is done: a picker chose, an input lost the focus or got Enter, a list closed, a file is uploaded. */
  onCommit?: () => void
  onBlur?: () => void
  /** The values of the fields this one depends on, each by its id: `optionsFor`, `loadOptions` and `isValidFor` read them. */
  context?: Record<string, unknown>
  /** Default `field`: an input of the form's size. `chip`: a compact chip that opens the picker. */
  appearance?: FieldAppearance
  size?: ControlSize
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
  /** Overrides the display of a duration field. */
  durationDisplay?: DurationDisplay
  /** Default: the id of the surrounding `FormField`. */
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  className?: string
  /** The field's element; its `focus()` moves the focus to the input, e.g. for `FormFieldBinding.ref`. */
  ref?: Ref<HTMLDivElement>
  /**
   * Name of the field in the surrounding `Form`; what the field keeps with the form, such as options created through
   * `create`, is kept under it. Default: the field's id.
   */
  name?: string
  /** The day that counts as today: the pickers' today and `now` of an action on a date or month. Default: the runtime's today. */
  today?: Date
  /**
   * The field's actions (R-19). In the chip form `clear` becomes the picker's own clear control, or clears from the
   * menu of a select, and the other actions stand in the footer of the chip's popover, beside the chip for a select
   * and a yes/no field. The field form leaves all of them to the caller, e.g. `FieldActions` beside the input as
   * `RecordField` does; with `clear` among them a month and a date range drop their clear control inside the border.
   */
  actions?: FieldEdgeActions
  menuActions?: readonly FieldActionEntry[]
  /** Every value of the form, for an app's action in the chip form. Default: the field's own value by its name. */
  values?: Readonly<Record<string, unknown>>
  /** The record the value belongs to, e.g. for the `fallback` of a `color` field; absent in a form that creates one. */
  record?: unknown
  /**
   * An element at the end of the input, e.g. a check icon with a tooltip: inside the text box of a free input of one
   * line, beside every other input. Not in the chip form.
   */
  trailing?: ReactNode
  /**
   * The chip form: what the chip reads instead of the value's text, e.g. the `display` of a place. Ignored by a
   * switch and a field with several values, whose values stand as chips of their own.
   */
  chipDisplay?: ReactNode
  /**
   * The chip form: an app's own input in place of the field's. The chip stays the library's, in the form of its
   * family, and opens a popover that holds the editor; the editor receives `appearance: 'chip'`, and its `onCommit`
   * closes the popover. The field form ignores it; `RecordField` places an editor there itself.
   */
  editor?: (context: FieldEditorContext) => ReactNode
  labels?: Partial<FieldInputLabels>
}

/** The words of `FieldInput`; app-wide they come from `recordField`. */
export type FieldInputLabels = Pick<RecordFieldLabels, 'choose' | 'showSecret' | 'hideSecret' | 'pickColor' | 'colorDefault' | 'removeValue' | 'addValue'> & FieldActionsLabels

export interface RecordFieldLabels {
  saving: string
  saved: string
  /** Hint at a locked field; `{field}` names the fields it still waits for, e.g. "Account and Scope". */
  locked: string
  /** Hint at a cleared field; `{field}` is the label of the field whose change cleared it. */
  cleared: string
  /** Name of the button that turns a quiet field into its input, before the value it shows; `{field}` is its label. */
  edit: string
  moreActions: string
  clear: string
  /** `now` on a `date` field. */
  today: string
  /** `now` on a `month` field. */
  thisMonth: string
  /** `now` on a `time` field. */
  now: string
  /** `tomorrow` on a `date` or `datetime` field. */
  tomorrow: string
  /** `me` on a `person` field. */
  me: string
  /** Placeholder of an empty `select`. */
  choose: string
  /** The button that shows a secret's text. */
  showSecret: string
  /** The button that masks a secret's text again. */
  hideSecret: string
  /** The swatch of a `color` field that opens the colour picker. */
  pickColor: string
  /** Returns a `color` field to its fallback. */
  colorDefault: string
  /** The button on a value chip of a field with several values that removes the value; `{value}` is its label. */
  removeValue: string
  /** The dashed chip beside the value chips of a field with several values that adds one. */
  addValue: string
  /** Beside the label of a field that may stay empty (`optional`). */
  optional: string
  /** The button in place of a field shown on request (`collapsed: true`); `{field}` is its label. */
  reveal: string
  /** Beside the labels of several adjacent empty fields shown on request, which stand as one row. */
  revealGroupEmpty: string
  /** Announced while a field waits for what the app loads (`loading`); `{field}` is its label. */
  loading: string
}

/**
 * One field from its definition with label, value or input, error, saving state and the actions at its edge, bound
 * by name to the surrounding `Form`. The placement props say what differs at this place.
 */
export interface RecordFieldProps extends Omit<FieldPlacement, 'field'> {
  /** Id of the field in the form's definitions. */
  name: string
  /**
   * `auto` (default): an input where the field may be edited (see `FieldPlacement.readOnly`), else the value.
   * `read` always shows the value, `edit` always the input.
   */
  mode?: 'auto' | 'read' | 'edit'
  /**
   * `stacked` (default): label above. `inline`: label in a column beside. `property`: a row of a property column, a
   * narrow label column and the value as text; the row shows on hover that it edits and opens the input on click.
   */
  layout?: 'stacked' | 'inline' | 'property'
  className?: string
  labels?: Partial<RecordFieldLabels>
}

/** Several fields of the surrounding `Form` in one layout: a section's fields, a panel's, a form page's. */
export interface RecordFieldsProps {
  /**
   * The fields in order. `SEPARATOR` entries split the fields into sub-groups by a hairline; the layouts `property`
   * and `chips` leave them out.
   */
  fields: readonly RecordSectionEntry[]
  /** Default `stacked`. `chips` is the property row of a dialog. */
  layout?: RecordFieldsLayout
  /** Grid columns from `md` on; ignored by `chips`. Default 1. */
  columns?: 1 | 2 | 3 | 4
  mode?: RecordFieldProps['mode']
  /** The presentation of every field; a placement's own `presentation` wins. */
  presentation?: FieldPresentation
  /**
   * A heading above the fields, as `FormSection` sets it: the fields stand in a section named by it, e.g. in the
   * body of a dialog. Without it the fields stand without a heading.
   */
  title?: ReactNode
  /** Text beside the heading; needs `title`. */
  description?: ReactNode
  className?: string
}

/**
 * The value of one field of a form, read only and bound by name: it follows the value as it stands, a draft
 * included. For passive places beside the fields, such as the `headerEnd` of a `FormDialog`.
 */
export interface RecordValueProps<Row = unknown, Values extends FieldValues = FieldValues, Output = Values> {
  /** Id of the field in the form's definitions. */
  name: string
  /** Default: the form of the surrounding `Form` or `FormDialog`. */
  form?: RecordForm<Row, Values, Output>
  /** Replaces how a value reads, as `display` at a field's place; not called while the field is empty. */
  display?: FieldPlacement['display']
  /** Shown while the field is empty. Default: nothing. */
  placeholder?: ReactNode
  className?: string
}

// --- New inputs (gaps 37 to 39) ----------------------------------------------

/**
 * The actions beside a field (R-19): at most three buttons, more in a menu. `RecordField` puts them beside the
 * field's input or value, never inside its border.
 */
export interface FieldActionsProps<Row> {
  field: FieldDefinition<Row>
  /** Name of the field in the form. Default: the field's id. */
  name?: string
  value: unknown
  /** Every value of the form, for an app's action. Default: the field's own value by its name. */
  values?: Readonly<Record<string, unknown>>
  /** Sets the value an action chose, as the field's input does. */
  onChange: (value: unknown) => void
  /** Runs after an action set a value: the user is done, as after a picker's choice. */
  onCommit?: () => void
  actions?: FieldEdgeActions
  menuActions?: readonly FieldActionEntry[]
  disabled?: boolean
  /** The moment `now` reads. Default: the current time. */
  now?: () => Date
  /** Height of the buttons on the control scale. Default: the height of a field. */
  size?: ControlSize
  className?: string
  labels?: Partial<FieldActionsLabels>
}

/** The labels of the built-in field actions; app-wide they come from `recordField`. */
export type FieldActionsLabels = Pick<RecordFieldLabels, 'clear' | 'today' | 'thisMonth' | 'now' | 'tomorrow' | 'me' | 'moreActions'>

export interface RichTextFieldLabels {
  edit: string
  done: string
  empty: string
  /** Opens a long text that reads in a limited height. */
  showMore: string
  /** Limits the opened text again. */
  showLess: string
}

/**
 * Formatted text as one field (gap 37): reads as rendered Markdown and edits in the Markdown editor. Heavy (TipTap),
 * so it lives on the subpath `@meimberg/ui/organisms/rich-text-field`; `FieldInput` loads it lazily.
 */
export interface RichTextFieldProps {
  /** Markdown, or HTML with `format="html"`. */
  value: string
  /**
   * Default `markdown`. `html`: the value is HTML, e.g. the body of a mail, sanitized and in the same typography;
   * it only reads, as with `readOnly`, because the editor writes Markdown.
   */
  format?: 'markdown' | 'html'
  onChange: (value: string) => void
  onCommit?: () => void
  /**
   * `edit` (default) shows the editor; `read` the text with a button that switches to the editor, as a quiet field
   * does. In `read`, `onCommit` runs when the user leaves the editor and it turns back into text.
   */
  mode?: 'edit' | 'read'
  /** Shows the text only, without editor or edit button: the read view of a record. */
  readOnly?: boolean
  /**
   * Where the text reads (`read`, `readOnly`): its surface limits it to this height in px and offers "Show more"
   * beyond it. `false` shows it whole. Default 240.
   */
  maxHeight?: number | false
  /** Lines the editor is high at least. Default 4. */
  minRows?: number
  /** Default `full`; `basic` keeps marks, lists and links. */
  toolbar?: 'full' | 'basic'
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  className?: string
  labels?: Partial<RichTextFieldLabels>
}

export interface FileFieldLabels {
  add: string
  drop: string
  /** `{name}` is the file's name. */
  remove: string
  uploading: string
  /** `{name}` and `{size}`, the largest size allowed. */
  tooLarge: string
  /** `{name}`: the file's type is not among `accept`. */
  wrongType: string
  /** The message of an upload that failed without saying why. */
  uploadFailed: string
  /** Uploads a failed file again. */
  retry: string
  /** `{name}`: cancels the running upload of the file. */
  cancel: string
  empty: string
  /** The button that replaces the picture of `preview: 'avatar'`. */
  change: string
}

/**
 * Files of a record (gap 38): a list with name, size and remove, a button and a drop area to add. The upload is the
 * app's; the field calls `upload` once per file, so each file shows its own progress, cancel and error. With
 * `deferred` it uploads nothing: a chosen file stands in the value as `File` until the form saves; `F` then
 * includes `File`.
 */
export interface FileFieldProps<F extends FieldFile | File = FieldFile> {
  value: readonly F[]
  onChange: (files: F[]) => void
  /** Holds chosen files in the value as `File` instead of uploading them; `upload` is not used. */
  deferred?: boolean
  /**
   * Stores the chosen files and returns them; without it (and without `deferred`) nothing can be added. Its
   * `onProgress` fills the file's progress bar; cancelling aborts its `signal` and drops the file.
   */
  upload?: FieldUpload
  /**
   * Shows the files as images: `image` a thumbnail per file, `avatar` one round picture with change and remove. A
   * file with a `url` and no `type` then counts as an image; a file whose `type` is no image never does.
   */
  preview?: 'image' | 'avatar'
  /** `false`: no remove, e.g. where the server can replace a picture but not delete it. Default true. */
  removable?: boolean
  /** `preview: 'avatar'`: the name whose initials stand in the round picture while there is none; else an image icon stands. */
  avatarName?: string
  accept?: string
  /** Default true. Without it a new file replaces the one the field holds. */
  multiple?: boolean
  maxSize?: number
  disabled?: boolean
  /** Lists the files as links only, without adding and removing: the read view of a record. */
  readOnly?: boolean
  invalid?: boolean
  /** Renders a file's link, e.g. through the app's link component; default a plain anchor to `url`. */
  linkComponent?: ActionLinkComponent
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  className?: string
  labels?: Partial<FileFieldLabels>
}

export interface TagInputLabels {
  placeholder: string
  /** `{label}` is the typed text. */
  create: string
  /** `{label}` is the tag's label. */
  remove: string
  noSuggestions: string
  /** Accessible name of the popover with the suggestions. */
  suggestions: string
  /** `{label}` is the typed text: `onCreate` failed. */
  createFailed: string
}

/**
 * Free tags with suggestions (gap 39): a text input that adds a chip per value; suggestions are the options,
 * Enter on text that matches none creates a value through `onCreate`.
 */
export interface TagInputProps {
  /** Option values in the order they were added. */
  value: string[]
  onChange: (value: string[]) => void
  options: readonly FieldOption[]
  /**
   * Turns new values on; resolves the option the text stands for. `null` or a rejection shows `createFailed` at the
   * input and keeps the text.
   */
  onCreate?: (label: string) => FieldOption | null | Promise<FieldOption | null>
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  className?: string
  labels?: Partial<TagInputLabels>
}

// --- Actions with input (R-18) -----------------------------------------------

/**
 * Opens the small form of an action with `input`. `Page` provides the host for everything it renders, so page
 * header, row menus, bulk bar and detail panel open input actions the same way; `ActionButton` and `ActionMenu`
 * read it from `src/hooks/action-input-context.tsx`.
 */
export interface ActionInputHost {
  /** Opens the action's form; `onDone` runs after a successful submit, e.g. the jump to the next entry. */
  open: (action: Action, onDone?: () => void) => void
}

/** The dialog of an action with input: `FormDialog` with the action's fields, saving on its own. */
export interface ActionInputDialogProps {
  /** An action with `input`. */
  action: Action
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone?: () => void
}

/** The form of an action with input standing open, e.g. as a pinned section: fields and a submit button. */
export interface ActionInputFormProps {
  /** An action with `input`. */
  action: Action
  onDone?: () => void
  className?: string
}

// --- Child rows (R-20) -------------------------------------------------------

export interface RecordRowsLabels {
  add: string
  delete: string
  empty: string
  /** Title of the question before a row is deleted. */
  deleteTitle: string
  deleteDescription: string
  deleteConfirm: string
  deleteCancel: string
  /** A row in an error message; `{position}` is its 1-based place. */
  row: string
  /** Header of the position column of `numbered`. */
  position: string
  moveUp: string
  moveDown: string
  /** The count in the sum footer; `{count}` is the number of rows. Used for every count except one. */
  rowCount: string
  /** The count in the sum footer for exactly one row, e.g. "{count} position". */
  rowCountOne: string
}

/**
 * Rows that belong to the record itself, e.g. the positions of an order, as an editable table bound to the array
 * field `name` of the surrounding `Form`: add, edit in the cell, move, delete, sums in the footer. In explicit mode
 * the rows save with the record; in field mode each change saves at once through `FieldSave.saveRow`.
 */
export interface RecordRowsProps<Child> {
  /** The form field that holds the rows. */
  name: string
  fields: readonly FieldDefinition<Child>[]
  /** A new row; adding is offered with it. */
  createRow?: () => Child
  /** Default true with `createRow`. */
  deletable?: boolean | ((row: Child) => boolean)
  /** Default: the index as long as the row has no id of its own. */
  getRowId?: (row: Child, index: number) => string
  columns?: string[]
  pinned?: string[]
  /** Row actions besides delete. */
  rowActions?: (row: Child, index: number) => Action[]
  /** Names a row in its error messages, e.g. by its title. Default `labels.row` with the row's position. */
  rowLabel?: (row: Child, index: number) => string
  /** A first column with the 1-based place of each row (`labels.position`), following the order of the rows. */
  numbered?: boolean
  /**
   * The rows can change their order: "Move up" and "Move down" in the row menu, Alt+ArrowUp and Alt+ArrowDown on a
   * focused row or cell. A move saves as any change does; in field mode as a `move` change.
   */
  reorderable?: boolean
  empty?: ReactNode
  'aria-label'?: string
  labels?: Partial<RecordRowsLabels>
}

// --- History -----------------------------------------------------------------

export interface RecordHistoryLabels {
  title: string
  /** Accessible name of the filter between all, messages and changes. */
  filter: string
  all: string
  messages: string
  changes: string
  /** Heading of the current day. */
  today: string
  /** Heading of the day before. */
  yesterday: string
  /** Accessible name of the message input. */
  compose: string
  composePlaceholder: string
  send: string
  /** Beside the send button; `{shortcut}` is the key combination that sends. */
  sendHint: string
  sending: string
  /** The message of a send that failed without saying why. */
  sendFailed: string
  loadMore: string
  loading: string
  /** Below the oldest entry once nothing more can be loaded. */
  end: string
  empty: string
  /** The filter leaves no entry of those loaded. */
  emptyFiltered: string
  /** Title of the error state when the app's error has none. */
  errorTitle: string
  retry: string
  /** Who made an entry without `author`, e.g. an import or an automation. */
  system: string
  /** One change after the author's name, e.g. "Priority Normal → Urgent"; `{field}`, `{from}`, `{to}`. */
  changed: string
  /** `{field}`, `{to}`: a value was set where there was none, e.g. "Owner Ben Okafor". */
  set: string
  /** `{field}`: the value was removed. */
  cleared: string
}

export interface RecordHistoryCompose {
  /** The person who writes, e.g. the signed-in user: their marker leads the input, as it will lead the note. */
  author?: EventMarkerPerson
  placeholder?: string
  /** Default false: a plain text area; true: the rich text editor. */
  richText?: boolean
  submit(text: string): FormSaveResult | Promise<FormSaveResult>
}

/**
 * The history of a record: messages and changes in time, by day, with a filter and an optional composer. The filter
 * `changes` shows changes and events.
 */
/** Which entries of a history show: every one, the messages, or the changes and events. */
export type RecordHistoryFilter = 'all' | 'messages' | 'changes'

export interface RecordHistoryProps<Row> {
  entries: readonly RecordHistoryEntry[]
  /** Formats the values of changes; default the fields of the record page's form. */
  fields?: readonly FieldDefinition<Row>[]
  /** Ignored by the compact form. */
  compose?: RecordHistoryCompose
  /**
   * `full` (default): heading, filter, days, composer and loading of older entries. `compact`: the entries without
   * filter, days, composer and loading, e.g. the last message inside a section that names it; with `title` under a
   * small heading of its own, e.g. in the property column.
   */
  variant?: 'full' | 'compact'
  /** Which entries show. The full form starts with it and the reader switches; the compact form keeps it. Default `all`. */
  filter?: RecordHistoryFilter
  /** Shows at most this many entries, the newest of those the filter keeps. Default: every one. */
  limit?: number
  /** Default `newest`. */
  order?: 'newest' | 'oldest'
  /** The level of the full form's heading. Default 2. */
  headingLevel?: 2 | 3
  /**
   * IANA time zone the days and times are formed in. Default: the time zone of the browser. The server and the first
   * render in the browser use UTC until the history is mounted, so the server HTML hydrates in any time zone.
   */
  timeZone?: string
  /**
   * The moment "today" and the relative times read. Default: the current time. Without it the server and the first
   * render in the browser show each time as date and time and no "today" or "yesterday"; the relative times follow
   * once the history is mounted.
   */
  now?: () => Date
  hasMore?: boolean
  onLoadMore?: () => void
  /** Entries are loading: the first ones while `entries` is empty, else older ones. */
  loading?: boolean
  /** Loading failed: the error state without entries, else in place of loading more. */
  error?: CollectionError | null
  title?: string
  className?: string
  labels?: Partial<RecordHistoryLabels>
}

// --- ST-03 Record page -------------------------------------------------------

export interface RecordPageLabels {
  back: string
  previous: string
  next: string
  /** `{position}` and `{total}`, e.g. "6 / 49". */
  position: string
  properties: string
  sections: string
  /** Accessible name of the zones while the record loads. */
  loading: string
  notFoundTitle: string
  notFoundDescription: string
  /** Title of the error state when the app's error has none. */
  errorTitle: string
  errorDescription: string
  retry: string
  /** Holds the tabs of the sections that do not fit. */
  more: string
  /** Read after the name of a tab whose sections hold a field with an error. */
  tabErrors: string
  /** The whole behind a key figure, after its value; `{value}` is `RecordKpi.of`, e.g. "of 12". */
  kpiOf: string
}

/** The property column: short fields that place the record (R-16); under the main area on narrow screens. */
export interface RecordProperties {
  /** Default: the label of the page type. */
  title?: string
  fields: readonly FieldEntry[]
  /** Domain content below the fields. */
  content?: ReactNode
}

/** What `RecordPage` takes besides the form or the fields of a page that only reads. */
export interface RecordPageBaseProps extends Omit<PageProps, 'children' | 'title' | 'actions'> {
  title: ReactNode
  /** The field the title shows; with it the title is edited in place as that field. */
  titleField?: string
  /** The record's number, before the title. */
  identifier?: ReactNode
  /**
   * The status as entries of a `MetaRow` before `meta`, e.g. a `badge` with its dot or the status field as a chip
   * (`{kind: 'field', name: 'status', readOnly: true}`); it is changed through an action or the field.
   */
  status?: MetaRowProps['items']
  /** As data: the first is primary, up to two more are buttons, the rest a menu. Actions with `input` open their form. */
  actions?: Action[]
  /** R-15; absent outside a list context. */
  paging?: RecordPaging | null
  back?: RecordBack
  /**
   * Computed key figures, only for a record that sums something up itself; never editable. With `framedHeader` they
   * stand as a strip inside the header's card under the identity line, otherwise as tiles above the sections.
   */
  kpis?: readonly RecordKpi[]
  sections: readonly RecordSection[]
  /**
   * Groups the sections under headings without a card. With it every section names its area (`area`), the tabs are
   * counted by areas and labelled by `RecordArea.tab`. Without it the sections stand as before.
   */
  areas?: readonly RecordArea[]
  properties?: RecordProperties
  /** The open tab once the page shows tabs; controlled with `onTabChange`, e.g. from the address. */
  tab?: string
  onTabChange?: (tab: string) => void
  /**
   * The states of R-25 in place of the zones below the header; back link, paging, identifier and title stay. In
   * this order: `error`, `notFound`, `loading`. While loading, an empty `title` shows as a placeholder.
   */
  loading?: boolean
  /** The record does not exist, e.g. it was deleted or the address is wrong. */
  notFound?: boolean
  error?: CollectionError | null
  labels?: Partial<RecordPageLabels>
}

/**
 * The page type ST-03. Zones from top to bottom: back link and paging, record header (identifier, title, status,
 * meta, actions), banner, KPI tiles, then the main area in sections (tabs from the eighth, R-16), optionally grouped
 * in areas, beside the property column. The history is a section like any other (`RecordHistorySection`). Explicit mode adds the error overview above the sections and the save bar. Slots only.
 *
 * With `form` the page edits and saves (R-17). Without it the page only reads: every field shows its value from
 * `record` through `fields`, the title is not edited, and there is no save bar and no error overview; actions, pinned
 * actions with input and the history work as with a form.
 */
export type RecordPageProps<Row, Values extends FieldValues, Output> = RecordPageBaseProps &
  (
    | {form: RecordForm<Row, Values, Output>; fields?: never; record?: never}
    | {
        form?: never
        /** The definitions of the fields the sections and the property column place. Default none. */
        fields?: readonly FieldDefinition<Row>[]
        /** The record the fields read. */
        record?: Row
      }
  )

// --- ST-04 Form page and dialog ----------------------------------------------

/** The sections of a form page: fields and content, no pinned actions. */
export type FormPageSection =
  | Exclude<RecordSection, {action: Action} | {history: unknown} | RecordFieldsSection>
  | (Omit<RecordFieldsSection, 'fields' | 'footer'> & {fields: readonly FieldEntry[]; footer?: never})

export interface FormPageLabels {
  save: string
  cancel: string
}

/**
 * The page type ST-04 as a page: header, banner, error overview, sections, a footer with save and cancel that stays
 * in view. It always saves explicitly; leaving with changes asks.
 */
export interface FormPageProps<Row, Values extends FieldValues, Output> extends Omit<PageProps, 'children' | 'actions'> {
  /** A form with `save.mode: 'explicit'`. */
  form: RecordForm<Row, Values, Output>
  sections: readonly FormPageSection[]
  /** Default `labels.save`. */
  submitLabel?: string
  /** Where cancel leads; it asks first when the form holds changes. */
  cancel?: RecordBack
  /** Side actions in the footer, left of cancel and save. */
  footerActions?: Action[]
  labels?: Partial<FormPageLabels>
}

/**
 * What `FormDialog` gains (ST-04 as a dialog). With `form` the body stands inside `Form`, submit runs
 * `form.submit` and shows its busy state, the error overview opens the body, and cancel, Escape and a click
 * outside ask while the form holds changes. Without `form` the dialog stays as it is.
 */
export interface FormDialogFormProps<Row, Values extends FieldValues, Output> {
  form?: RecordForm<Row, Values, Output>
  /** Side actions in the footer, left of cancel and submit, e.g. "delete". */
  secondaryActions?: Action[]
}

// --- ST-02 List with detail --------------------------------------------------

export interface DetailPanelLabels {
  openFull: string
  close: string
  /** Accessible name of the panel's region. */
  region: string
}

interface DetailPanelBaseProps {
  title: ReactNode
  identifier?: ReactNode
  /** The status as entries of a `MetaRow`, e.g. a `badge` or the status field as a read-only chip. */
  status?: MetaRowProps['items']
  /** The fields the panel shows; default every field of the form's or of `fields`. */
  entries?: readonly FieldEntry[]
  /** Default `property`: the rows of a property column, as in the property column of the record page. */
  layout?: Exclude<RecordFieldsLayout, 'chips'>
  /** Actions of the record. In the work-through variant each one moves to the next entry once it is done. */
  actions?: Action[]
  /**
   * How the bar lays the actions out: `start` (default) all from the left, the first one filled in the accent;
   * `split` the actions marked `primary` (else the first) at the left in the accent, the others at the right in grey,
   * e.g. downloads at the left and the links that lead elsewhere at the right.
   */
  actionsAlign?: 'start' | 'split'
  /** Domain content below the fields. */
  content?: ReactNode
  /** "Open fully" as a link; default from `ListDetailPage fullHref`. */
  fullHref?: string
  onOpenFull?: () => void
  /** Default: closes the panel of the surrounding `ListDetailPage`. */
  onClose?: () => void
  loading?: boolean
  error?: CollectionError | null
  linkComponent?: ActionLinkComponent
  labels?: Partial<DetailPanelLabels>
}

/**
 * The detail of ST-02: one record beside the list. With `form` it edits and saves as the record page of the same
 * record would (R-17); with `fields` and `record` it only shows.
 */
export type DetailPanelProps<Row, Values extends FieldValues, Output> = DetailPanelBaseProps &
  (
    | {form: RecordForm<Row, Values, Output>; fields?: never; record?: never}
    | {form?: never; fields: readonly FieldDefinition<Row>[]; record: Row}
  )

export interface ListDetailPageLabels {
  /** `{count}` selected entries. */
  selected: string
  selectedHint: string
  /** The open entry is not among the rows of the collection. */
  notFound: string
}

/**
 * The page type ST-02: every zone of `ListPage`, and beside the content a panel with the open entry; below `lg`, and
 * where the list would get narrower than `minListWidth` beside it, the panel is a sheet. Clicking a row or Enter opens it, Escape closes it. With several entries selected the panel
 * shows a hint and no fields.
 */
export interface ListDetailPageProps<Row> extends Omit<ListPageProps<Row>, 'onRowOpen' | 'labels'> {
  /** The panel for the open entry, usually a `DetailPanel`. */
  detail: (row: Row) => ReactNode
  /** Id of the open entry; controlled with `onOpenIdChange`, e.g. from the address (`useUrlDetail`). */
  openId?: string | null
  /**
   * The open entry when the rows of the collection do not hold it, e.g. in server mode when it lies on another page.
   * Shown while its id is the open id; without it such an entry counts as not found.
   */
  openRow?: Row | null
  defaultOpenId?: string | null
  onOpenIdChange?: (id: string | null) => void
  /** Where an entry opens fully (ST-03); the panel's "open fully" and Cmd+Enter in the list use it. */
  fullHref?: (row: Row) => string
  /**
   * Opens an entry fully through the app, e.g. `useGuardedRouter().push`; wins over following `fullHref` for the
   * panel's "open fully" button and for Cmd+Enter in the list.
   */
  onOpenFull?: (row: Row) => void
  /** The work-through variant: after an action in the panel the next entry opens (`idAfter`). */
  workThrough?: boolean
  /** Width of the panel in px from `lg` on. Without it the panel takes 38.2 % of the row (the golden section), between 360 and 560 px. */
  panelWidth?: number
  /**
   * The narrowest the list gets beside the panel, in px. Where the page cannot give the list this width beside the
   * panel, e.g. at 1040 px with the app's sidebar, the panel opens as a sheet, also from `lg` on. Default 480.
   */
  minListWidth?: number
  /**
   * What the panel stands beside from `lg` on: `page` (default) every zone of the list, views and toolbar included;
   * `content` only the content and its footer, under the views and the toolbar, which then keep their width and do
   * not wrap anew when an entry opens or closes.
   */
  detailBeside?: 'page' | 'content'
  labels?: Partial<ListPageLabels & ListDetailPageLabels>
}

/** What `useListDetail()` gives the panel and its content inside a `ListDetailPage`. */
export interface ListDetailContextValue {
  openId: string | null
  open: (id: string) => void
  close: () => void
  /** Opens the entry after the open one, as the work-through variant does after an action. */
  advance: () => void
  workThrough: boolean
  fullHref: string | undefined
  /** Opens the open entry fully through `ListDetailPage onOpenFull`; `undefined` without it. */
  onOpenFull: (() => void) | undefined
}

// --- Next adapter (`@meimberg/ui/next`) --------------------------------------

/** `useGuardedRouter()`: Next's `useRouter()` whose `push`, `replace`, `back` and `forward` ask the leave guards first. */
export interface GuardedRouter {
  push: (href: string, options?: {scroll?: boolean}) => Promise<boolean>
  replace: (href: string, options?: {scroll?: boolean}) => Promise<boolean>
  back: () => Promise<boolean>
  forward: () => Promise<boolean>
}

export interface UseUrlDetailOptions {
  /** Name of the parameter. Default `open`. */
  param?: string
  /** Default `replace`. */
  history?: 'replace' | 'push'
}

/** `useUrlDetail()`: the open entry of a `ListDetailPage` in the address, e.g. `?open=T-1042`. */
export interface UrlDetail {
  openId: string | null
  onOpenIdChange: (id: string | null) => void
}

export type {TagPickerLabels} from '../molecules/TagPicker'
