// Field definitions: a collection describes each of its fields once. The same
// definition drives the table column, the filter, the property field and the
// form field.
//
// This module holds data and types only, no React: an app imports its field
// definitions on the server (to read the list state from the address) and on
// the client (to render). What a field looks like in one place is set there,
// e.g. through the `cells` prop of `DataTable`.

import type {ReactNode} from 'react'
import type {FilterCondition, FilterOperator} from './collection'
import type {DurationDisplay} from './format'
import type {IconComponent, Tone} from './variants'
import type {ContextTint, Pressure} from './visual-language'

export type FieldType =
  | 'text'
  | 'richText'
  | 'number'
  | 'currency'
  | 'percent'
  | 'duration'
  | 'date'
  | 'datetime'
  | 'time'
  | 'month'
  | 'dateRange'
  | 'select'
  | 'multiSelect'
  | 'reference'
  | 'person'
  | 'boolean'
  | 'files'
  | 'color'

export interface FieldOption {
  value: string
  label: string
  tone?: Tone
  /** Icon before the label, in the list, in the input and in the chip; wins over the dot of `tone` there. */
  icon?: IconComponent
  /** A second line under the label in the list of the input. */
  description?: string
  /** On a field with `role: 'priority'`: the option's level of the pressure scale, its colour everywhere it stands. */
  pressure?: Pressure
  /**
   * On a field with `role: 'context'`: the tint of the context's tile; on a `multiSelect` with `input: 'tags'`: the
   * colour of the tag; on any other choice: a dot in the tint wherever the option shows, which wins over the dot of `tone`.
   */
  tint?: ContextTint
  /**
   * A colour the option brings from its data, e.g. a tag's colour in the system it comes from: a dot in it wherever
   * the option's mark shows, which wins over `tint` and `tone`, not over `icon`. Any CSS colour.
   */
  color?: string
  /** On a field with `role: 'context'`: the letters on the tile. Default: derived from `label`. */
  initials?: string
  /** On a field with `role: 'context'`: the context's logo, drawn on the tile instead of tint and initials. */
  imageUrl?: string
  /** Id of the group among the field's `groups` the option is listed in, e.g. the vocabulary of a tag. */
  group?: string
}

/**
 * What a field means. The library derives its look from it, the same in cell, row, tile, chip, property, filter and
 * group head. Each role fits certain field types only:
 *
 * - `priority` (`select`): the `pressure` of the chosen option colours the tick-off circle of a row; a value reads as
 *   a dot and its label in the colour of its pressure.
 * - `due` (`date`, `datetime`): a value reads as a clock and the distance to today, coloured by its pressure; no
 *   date reads as nothing.
 * - `context` (`select` with `tint` on its options, `reference` with `tint` on its records): a value reads as the
 *   context's tile with its label.
 * - `done` (`boolean`): whether the tick-off circle of a row is checked.
 */
export type FieldRole = 'priority' | 'due' | 'context' | 'done'

/**
 * The value of a `reference` or `person` field: one other record, shown by its
 * label. A field holds one record; a list of records is no value of these
 * field types and reads as no value in filter, search, sorting and grouping.
 */
export interface FieldReference {
  id: string
  label: string
  /** Image of a person, initials derived from `label` without it; on a field with `role: 'context'` the context's logo on its tile. */
  imageUrl?: string
  /** A second line under the label where candidates are listed, e.g. the area a record belongs to; part of the search. */
  description?: string
  /** Id of the group among the field's `groups` the candidate is listed in, e.g. its kind of record. */
  group?: string
  /** On a field with `role: 'context'`: the tint of the record's tile. */
  tint?: ContextTint
  /** On a field with `role: 'context'`: the letters on the tile. Default: derived from `label`. */
  initials?: string
}

/**
 * A group of candidates of a `reference` field, e.g. "Clusters" and "Missions" among the targets to move a record
 * to: its head in the list of the input and in a `TargetPicker`. A candidate shows the icon of its group.
 */
export interface FieldReferenceGroup {
  id: string
  label: string
  icon?: IconComponent
}

/**
 * One file of a `files` field. The app stores the file and names it here; the
 * library lists it and never reads its content.
 */
export interface FieldFile {
  id: string
  name: string
  /** Size in bytes. */
  size?: number
  /** Media type, e.g. `application/pdf`. */
  type?: string
  /** Where the file opens or downloads. */
  url?: string
}

/** The value of a `dateRange` field, ISO dates (`YYYY-MM-DD`). */
export interface FieldDateRange {
  from: string | null
  to: string | null
}

/** Colours a numeric value by range. The first threshold that matches wins. */
export interface FieldThreshold {
  /** Inclusive lower bound; unbounded when omitted. */
  from?: number
  /** Exclusive upper bound; unbounded when omitted. */
  to?: number
  tone: Tone
}

export type FieldAggregate = 'sum' | 'average' | 'min' | 'max' | 'count'

/**
 * An aggregate of an app's own: receives the rows of a group or of the whole
 * list and returns one number in the unit of the field, e.g. a ratio of two
 * sums; `null` when there is nothing to show.
 */
export type FieldAggregateFunction<Row> = (rows: Row[]) => number | null

/**
 * What a grouping by a date field collects: a day, a week, a month, how far the date lies ahead of today (`due`),
 * or how long ago it was (`age`).
 */
export type DateGroupBy = 'day' | 'week' | 'month' | 'due' | 'age'

/** What a field's `filterWhen` function receives. */
export interface FieldFilterWhenContext<Row> {
  /**
   * The rows the filter would narrow: in client mode those that match the search and every filter except the ones on
   * this field, in server mode the rows as given.
   */
  rows: readonly Row[]
  /** The filters of the state. */
  filters: readonly FilterCondition[]
}

/**
 * How a pinned filter of the field stands in the toolbar, as a quick filter without a choice of operator: `menu`
 * (default) is a pill that opens the values of the field's first operator, for a choice field a menu, `chips` a
 * row of toggles, one per value.
 */
export type FieldFilterPresentation = 'menu' | 'chips'

/**
 * How a pinned filter of a yes/no field stands in the toolbar: `toggle` (default) is one chip that keeps the rows
 * that are true while it is pressed, `icon` the same switch showing the field's `icon` alone, with its label as tooltip
 * and accessible name, `chips` a yes and a no chip that exclude each other.
 */
export type BooleanFilterPresentation = 'toggle' | 'icon' | 'chips'

/**
 * One chip of a date field's filter: a date preset (`today`, `thisWeek`, …),
 * `overdue` for every day before today, or `none` for the rows without a date.
 * `overdue` combines with one preset to "up to the end of that period".
 */
export type DateFilterChip =
  | 'overdue'
  | 'today'
  | 'thisWeek'
  | 'nextWeek'
  | 'lastWeek'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisQuarter'
  | 'thisYear'
  | 'last30Days'
  | 'none'

interface FieldBase<Row> {
  /** Stable key: column id, filter key, name in the address, form field name. */
  id: string
  label: string
  /** Shown in the column header instead of `label`. Filter menu, display menu and chips keep `label`. */
  shortLabel?: string
  /** Explains the field; the column header shows it with the full label as a tooltip. */
  description?: string
  /**
   * The icon that stands for the field as a whole: its segment in the grouping above the list and the well of its
   * quick filter. Default: by its role or type (a flag, a calendar, a person, else stacked layers).
   */
  icon?: IconComponent
  /** Reads the value from a row. Default: `row[id]`. */
  value?: (row: Row) => unknown
  /** Default true. */
  sortable?: boolean
  /** Default true. */
  filterable?: boolean
  /**
   * Whether the search of the collection looks into the field. Default: as `filterable`, so a field that is not
   * filterable is not searched either; set it to search a field without a filter, or to keep a filterable field out
   * of the search. A `boolean` field has no text and is never searched.
   */
  searchable?: boolean
  /**
   * Default: true for `select`, `reference`, `person`, `boolean`, `date`, `datetime`, `month`; false otherwise. A
   * `files` field is never groupable.
   */
  groupable?: boolean
  /** Whether the value may be changed in place. Default false. */
  editable?: boolean | ((row: Row) => boolean)
  /**
   * Id of the field this one depends on, or the ids of several: locked until each of them has a value. In a form, a
   * change of any of them checks this field's value with `isValidFor` and clears it when it no longer holds (R-27).
   * `optionsFor`, `loadOptionsFor`, `loadOptions` and `isValidFor` receive the value of every one of them by its id.
   */
  dependsOn?: string | readonly string[]
  /**
   * Whether a value of this field still holds once a field it depends on has changed. `context` holds the value of
   * every field it depends on by its id. Default: a `select` or `multiSelect` keeps what is among
   * `optionsFor(context)`; every other field is cleared on such a change. An empty value always holds.
   */
  isValidFor?: (value: unknown, context: Record<string, unknown>) => boolean
  /**
   * In a form: the empty text of the field, the placeholder of its input and what an empty value reads as where it
   * reads in a form, e.g. "Untitled" at an editable title (`titleField`). A function receives the record
   * (`undefined` in a form that creates one). The `placeholder` of a place wins. Tables and filters ignore it.
   */
  placeholder?: string | ((row: Row | undefined) => string | undefined)
  /** Column width in px. */
  width?: number
  minWidth?: number
  /** `false`: the field never becomes a column. It stays available for filters, grouping and sorting. */
  column?: false
  /**
   * The table cell opens the row, as the primary text does: a link with `rowHref`, a button with `onRowOpen`. It
   * wraps the cell's content, a `cells` renderer included, e.g. the number of a record beside its title.
   */
  opensRow?: boolean
  /** The column stands out: header, cells and sums on a tinted background. */
  emphasis?: boolean
  /** In a `ListDetailPage` the column steps back while an entry is open beside the list. A primary text field stays. */
  hideBesideDetail?: boolean
  /** Where the group of the rows without a value stands while the rows are grouped by the field. Default `last`. */
  noValueGroup?: 'first' | 'last'
  /**
   * The operators a filter of the field offers, a subset of those of its type (`FILTER_OPERATORS`), in this order: the
   * first is the default. For a server that answers only some conditions. The filter menu, the chips,
   * `isFilterValid`, `applyFilters` and `parseCollection` keep to it, so an address cannot set another one.
   */
  operators?: readonly FilterOperator[]
  /**
   * `select`, `multiSelect`, `reference`, `person`, `boolean`: the values a condition on the field may name, e.g.
   * `['true']` for a yes/no field that filters only "Yes". Menu and chips offer no other value; a condition with
   * another one is invalid. On a person or reference field `@me` is offered only when listed.
   */
  filterValues?: readonly string[]
  /** The most values one condition on the field names (`in`, `notIn`, `all`), e.g. 1 for a server that matches one. */
  maxValues?: number
  /**
   * Where the conditions on the field belong. `view` (default): to the view, as every part of the state. `page`: to
   * the page, which is about what they select, e.g. the tags a page of tagged contents shows. Such a condition makes
   * the state no deviation from the view (`dirty`), stays when the user goes back to the view or switches views,
   * and is no part of a view the user saves; the address and the filter row carry it as any other.
   */
  filterScope?: 'view' | 'page'
  /**
   * When a pinned filter of the field stands in the toolbar. `matches`: only while one of its values would keep a
   * row, counted over the rows in client mode and read from `filterCounts` in server mode; a chip without rows is
   * left out instead of showing 0. A function decides from the rows and filters. A field that carries a condition
   * always shows its filter, so it can be removed. Default: always.
   */
  filterWhen?: 'matches' | ((context: FieldFilterWhenContext<Row>) => boolean)
  /**
   * Passive content after the field's input and after its value in a record field, e.g. the share of a duration in
   * a total. It receives the value as it stands, a draft included, and the record (`undefined` in a form that creates
   * one). It is never focusable; a table cell does not show it.
   */
  suffix?: (value: unknown, row: Row | undefined) => ReactNode
  /**
   * In a form: the field stands only while this holds for the form's values, e.g. the fields of one provider. A
   * hidden field keeps its value, but the schema does not see it and a submit does not send it
   * (`visibleFormValues`). Tables, filters and the search ignore it.
   */
  visibleWhen?: (values: Readonly<Record<string, unknown>>) => boolean
}

/** Bounds of a text area that grows with its text: from `min` rows (default 3) up to `max` rows, then it scrolls. */
export interface MultilineRows {
  min?: number
  max?: number
}

export interface TextFieldDefinition<Row> extends FieldBase<Row> {
  type: 'text'
  /** Renders the value as the row's title: emphasised, opens the row. */
  primary?: boolean
  /**
   * Lets the text of a table cell break into lines instead of cutting it off: `true` shows up to two lines, a
   * number that many. The rest is cut off with an ellipsis. Rows then differ in height. The card of a narrow
   * screen shows the whole text.
   */
  wrap?: boolean | number
  /**
   * Text of several lines without formatting: the input is a text area, `true` of three rows, a number of that many.
   * Enter inserts a line break, Cmd+Enter or Ctrl+Enter and leaving the field commit. The value keeps its line
   * breaks, and so does its text where it may take several lines. `{min, max}` lets the text area grow with its
   * text from `min` rows up to `max` rows (default 3 and 12).
   */
  multiline?: boolean | number | MultilineRows
  /**
   * A secret such as a token: the input is masked (`autoComplete="new-password"`) with a button that shows it, the
   * value reads as dots everywhere, and the search never looks into it.
   */
  secret?: boolean
}

/**
 * Formatted text, stored as Markdown. A table cell shows it as plain text, a
 * record page renders it and edits it in a rich text editor.
 */
export interface RichTextFieldDefinition<Row> extends FieldBase<Row> {
  type: 'richText'
  /** Lines of plain text a table cell shows; as `wrap` of a text field. Default 1. */
  wrap?: boolean | number
}

interface NumericBase<Row> extends FieldBase<Row> {
  decimals?: number
  /** Shown in group headers and the footer. Default: none. */
  aggregate?: FieldAggregate | FieldAggregateFunction<Row>
  /** Colour cells and aggregates by range. */
  thresholds?: FieldThreshold[]
  /**
   * The tone of a value. `row` is `undefined` for an aggregate. A tone it
   * returns wins over `thresholds`; when it returns `undefined`, they apply.
   */
  tone?: (value: number, row: Row | undefined) => Tone | undefined
  /** A value of 0 shows as an empty cell, in the table and in `FieldValue`. Sums, filters and inputs keep the 0. */
  hideZero?: boolean
}

/**
 * How a `number` or `percent` field is entered. `field`: a number input. `slider`: a slider from `min` to `max` in
 * steps of `step`, its value beside it. `rating` (whole numbers of a `number` field): a row of dots from 1 to `max`,
 * one tab stop, the arrow keys choose; such a field reads as its dots.
 */
export type NumericFieldInput = 'field' | 'slider' | 'rating'

/** Bounds of a numeric input. The number input keeps a typed value within a given `min` and `max`; without them it has none. */
interface BoundedBase {
  /** Lower bound. Default for the slider 0; a rating starts at 1. */
  min?: number
  /** Upper bound; of a rating the number of dots. Default for the slider 100, for a rating 5. */
  max?: number
  /** The step of the slider; of a `number` field also of the arrow keys in its number input. Default 1. */
  step?: number
}

export interface NumberFieldDefinition<Row> extends NumericBase<Row>, BoundedBase {
  type: 'number'
  /** Appended to the value, e.g. `pcs`. */
  unit?: string
  /** Default `field`. */
  input?: NumericFieldInput
  /** `input: 'rating'`: the value stands beside the dots as a number, e.g. "3 / 5", in the input and where it reads. */
  showValue?: boolean
}

export interface CurrencyFieldDefinition<Row> extends NumericBase<Row> {
  type: 'currency'
  /** ISO 4217 code, e.g. `EUR`. */
  currency: string
}

/**
 * How a `percent` value reads in a field, a table cell and a KPI tile. `number`: the formatted value. `bar`: a bar
 * filled by the share with the formatted value beside it, in the tone of the value; above 100 % the bar stays full.
 */
export type PercentDisplay = 'number' | 'bar'

export interface PercentFieldDefinition<Row> extends NumericBase<Row>, BoundedBase {
  type: 'percent'
  /** `fraction`: 0.25 is 25 %. `percent`: 25 is 25 %. Default `fraction`. */
  basis?: 'fraction' | 'percent'
  /** Default `field`. `min`, `max` and `step` count in percent as shown (25 is 25 %), whatever the `basis`. */
  input?: Exclude<NumericFieldInput, 'rating'>
  /** Default `number`. */
  display?: PercentDisplay
}

/** The value is a number of minutes. */
export interface DurationFieldDefinition<Row> extends NumericBase<Row> {
  type: 'duration'
  /** Default `hm`. A view may override it through its display options. */
  display?: DurationDisplay
}

interface DateFieldProps<Row> extends FieldBase<Row> {
  /** `date` and `month`: the tone of a value, shown as its text colour. `row` is `undefined` where a value stands without its row. */
  tone?: (value: string, row: Row | undefined) => Tone | undefined
  /**
   * `date`: what a grouping by this field collects. `day` (default), `week`
   * and `month` group by the calendar; `due` groups relative to today into
   * overdue, today, this week, next week, later and no date; `age` into today,
   * yesterday, earlier this week, older and no date.
   */
  groupBy?: DateGroupBy
  /**
   * `date`: `chips` shows a pinned filter as one toggle per entry of `filterChips`; one of them is set at a time.
   * Default `chips` for a field with `role: 'due'`, else `menu`.
   */
  filterAs?: FieldFilterPresentation
  /**
   * `date` with `filterAs: 'chips'`: the chips in order. Default: overdue, today and this week for a field grouped
   * by `due`; today, this week and this month for any other.
   */
  filterChips?: DateFilterChip[]
  /** `date` with `filterAs: 'chips'`: names for chips in place of those of the language, e.g. `{thisWeek: 'Week'}`. */
  filterChipLabels?: Partial<Record<DateFilterChip, string>>
}

/**
 * `date`: ISO date. `time`: `HH:mm`. `month`: `YYYY-MM`. `dateRange`: `FieldDateRange`. Only a `date` field takes
 * the role `due`.
 */
export type DateFieldDefinition<Row> = DateFieldProps<Row> &
  ({type: 'date'; role?: 'due'} | {type: 'time' | 'month' | 'dateRange'; role?: never})

/**
 * The value is an instant in ISO 8601, e.g. `2026-05-20T14:30:00Z` or `2026-05-20T16:30:00+02:00`. It is shown,
 * entered, filtered and grouped in the display zone: `timeZone`, else the user's (the `timeZone` of
 * `UiI18nProvider`, else the runtime's). Sorting orders by the instant.
 */
export interface DateTimeFieldDefinition<Row> extends FieldBase<Row> {
  type: 'datetime'
  /** IANA name of the display zone, e.g. `Europe/Berlin`. Default: the user's. */
  timeZone?: string
  /** The tone of a value, shown as its text colour. `row` is `undefined` where a value stands without its row. */
  tone?: (value: string, row: Row | undefined) => Tone | undefined
  /** What a grouping by this field collects, by the days of the display zone; as `groupBy` of a `date` field. */
  groupBy?: DateGroupBy
  role?: 'due'
}

interface SelectFieldProps<Row> extends FieldBase<Row> {
  options: FieldOption[]
  /**
   * Lists the options in groups, in this order, each under its head with its icon, wherever they are listed: the
   * input of a form and the values of a filter. An option names its group in `group`; options of no listed group
   * stand first, without a head. A search keeps the groups and hides those without a hit.
   */
  groups?: readonly FieldReferenceGroup[]
  /**
   * The options while the fields this one depends on (`dependsOn`) hold `context`, e.g. the lists of one area.
   * In a form `context` holds each such field's value by its id, in a filter the values its conditions select
   * (`in`, `eq`, `is`). Default `options`.
   *
   * `options` holds every value the field can take, and `optionsFor` returns a subset of it: a cell, a chip, a
   * group header and the description of a filter name a value through `options`, without a context. Outside
   * production a value that is not among `options` is reported once on the console.
   */
  optionsFor?: (context: Record<string, unknown>) => FieldOption[]
  /** `chips` shows a pinned filter as one toggle per option; fitting for a handful of options. Default `chips` for `role: 'priority'`, else `menu`. */
  filterAs?: FieldFilterPresentation
  /**
   * `multiSelect`: lets the user add a value that is not among the options, e.g. a new tag. Receives the typed
   * text and the group the user chose for it (`createIn`) and returns the option it stands for; the editor shows that option until `options` hold it. `null` or a
   * rejection means it could not be created: the editor says so and keeps the text.
   */
  create?: (label: string, group?: string) => FieldOption | null | Promise<FieldOption | null>
  /** `multiSelect` with `create`: the groups among `groups` a new value may join, the first by default. Default: every group. */
  createIn?: readonly string[]
  /**
   * How a form edits the value. `multiSelect`: `list` opens the options with a check box each, `tags` is a text
   * input with suggestions that adds a tag per value; default `tags` with `create`, `list` without. `select`:
   * `segmented` shows the options side by side as segments, fitting for two to five short options; default a list.
   * `scale`, for a field with `role: 'priority'`: a track of equal cells in option order, each with the dot of its
   * `pressure` and its label; the chosen cell reads in the colour of its level.
   */
  input?: 'list' | 'tags' | 'segmented' | 'scale'
  /**
   * Loads the options in a form while the fields this one depends on hold `context`, e.g. the lists of one account
   * from the server. It runs when the input opens, at once while the field holds a value that none of the options
   * known so far names (so a stored value reads by its label), and again for another `context`, once per context
   * and form; the input shows loading, an empty answer and an error with retry. The value stays the option's
   * `value`. Without `isValidFor` a change of a field it depends on clears the value. `options` keeps naming the
   * values the app knows, e.g. for cells. The form lends the loaded options, with every property of the app's own,
   * through `optionsOf`.
   */
  loadOptionsFor?: (context: Record<string, unknown>, options: {signal: AbortSignal}) => Promise<FieldOption[]>
  /**
   * `select` with `dependsOn`: when a field it depends on changes and this field holds no value that still holds,
   * the only option `optionsFor` leaves is chosen. Default false.
   */
  selectOnlyOption?: boolean
}

/** A choice among options: one with `select`, several with `multiSelect`. Only a `select` field takes a role. */
export type SelectFieldDefinition<Row> = SelectFieldProps<Row> &
  ({type: 'select'; role?: 'priority' | 'context'} | {type: 'multiSelect'; role?: never})

interface ReferenceFieldProps<Row> extends FieldBase<Row> {
  /**
   * Searches the candidates on the server. `context` holds each field this one depends on by its id: in a form its
   * value, in a filter the values of its condition.
   */
  loadOptions?: (query: string, context: Record<string, unknown>) => Promise<FieldReference[]>
  /** The candidates when they are few and known up front, e.g. the members of a team. A filter shown as chips offers them. */
  options?: FieldReference[]
  /**
   * Lists the candidates in groups, in this order, each under its head with its icon; a candidate names its group in
   * `group`. Candidates of no listed group stand first, without a head. A search keeps the groups and hides those
   * without a hit.
   */
  groups?: readonly FieldReferenceGroup[]
  /**
   * How a candidate reads in the list of the input, e.g. with the dot of its status. It receives the record as
   * `loadOptions` or `options` hold it, with every property of the app's own. Default: the label, a person with
   * the avatar before it.
   */
  renderOption?: (reference: FieldReference) => ReactNode
  /**
   * How the chosen record reads in the closed input; as `renderOption`. Where the value only reads, the `display`
   * of its place or the `cells` of a table decide.
   */
  renderValue?: (reference: FieldReference) => ReactNode
  /**
   * `chips` shows a pinned filter as one toggle per record: those of `options`, else those the rows carry. With
   * more than `MAX_FILTER_CHIPS` records the filter stays a pill.
   */
  filterAs?: FieldFilterPresentation
}

/** Another record (`reference`) or a person (`person`). Only a `reference` field takes the role `context`. */
export type ReferenceFieldDefinition<Row> = ReferenceFieldProps<Row> &
  ({type: 'reference'; role?: 'context'} | {type: 'person'; role?: never})

export interface BooleanFieldDefinition<Row> extends FieldBase<Row> {
  type: 'boolean'
  role?: 'done'
  /** Labels for true and false in filters and group headers. */
  labels?: {true: string; false: string}
  /**
   * How a pinned filter stands: `toggle` (default) one chip named by the field that keeps the rows that are true
   * while it is pressed; `icon` that chip with the field's `icon` in place of the name; `chips` a yes and a no chip. A field whose `filterValues` offer only `false` toggles that
   * value, named `labels.false`.
   */
  filterAs?: BooleanFilterPresentation
}

/** What an upload receives besides the files: where it reports progress and the signal that cancels it. */
export interface FieldUploadOptions {
  /** Reports how much of the upload is done, from 0 to 1. */
  onProgress: (fraction: number) => void
  /** Aborted when the user cancels the upload; the field then drops the file whatever the upload answers. */
  signal: AbortSignal
}

/**
 * Uploads files and returns them as stored. An upload that takes one argument works too; it shows no progress and
 * cannot be cancelled on the server.
 */
export type FieldUpload = (files: File[], options: FieldUploadOptions) => Promise<FieldFile[]>

/** The value is a list of `FieldFile`. The app uploads and stores the files; the field lists and removes them. */
export interface FilesFieldDefinition<Row> extends FieldBase<Row> {
  type: 'files'
  /**
   * Uploads the files the user chose and returns them as stored. The input calls it once per file, so each file shows
   * its own progress and error. Without it the field lists and removes files but offers none to add. A rejection with
   * an `Error` shows its message at the file.
   */
  upload?: FieldUpload
  /** Accepted types as for `<input accept>`, e.g. `image/*,.pdf`. */
  accept?: string
  /** Default true. */
  multiple?: boolean
  /** Largest file in bytes; a larger one is refused before the upload. */
  maxSize?: number
  /**
   * Holds the chosen files in the value as `File` until the form saves, instead of uploading them: the save sends
   * them, e.g. in a `FormData`. The value is then `(FieldFile | File)[]`; `upload` is not used.
   */
  deferred?: boolean
  /**
   * Shows the files as images: `image` a thumbnail per file, `avatar` one round picture with change and remove. A
   * file with a `url` and no `type` then counts as an image, e.g. a picture served from an address without an
   * extension; a file whose `type` is no image never does.
   */
  preview?: 'image' | 'avatar'
  /** `false`: the field offers no remove, e.g. where the server can replace a picture but not delete it. Default true. */
  removable?: boolean
  /**
   * `preview: 'avatar'`: the name whose initials stand in the round picture while there is none, coloured as
   * `Avatar` colours them; a function receives the record (`undefined` in a form that creates one). Without it an
   * image icon stands.
   */
  avatarName?: string | ((row: Row | undefined) => string | undefined)
}

/** The value is a colour as a hex string, `#rrggbb`. */
export interface ColorFieldDefinition<Row> extends FieldBase<Row> {
  type: 'color'
  /**
   * The colour that applies while the field is empty, e.g. one derived from the record's name. The input shows it
   * and offers to return to it; the value stays empty.
   */
  fallback?: string | ((row: Row | undefined) => string | undefined)
}

export type FieldDefinition<Row> =
  | TextFieldDefinition<Row>
  | RichTextFieldDefinition<Row>
  | NumberFieldDefinition<Row>
  | CurrencyFieldDefinition<Row>
  | PercentFieldDefinition<Row>
  | DurationFieldDefinition<Row>
  | DateFieldDefinition<Row>
  | DateTimeFieldDefinition<Row>
  | SelectFieldDefinition<Row>
  | ReferenceFieldDefinition<Row>
  | BooleanFieldDefinition<Row>
  | FilesFieldDefinition<Row>
  | ColorFieldDefinition<Row>

export type NumericFieldDefinition<Row> =
  | NumberFieldDefinition<Row>
  | CurrencyFieldDefinition<Row>
  | PercentFieldDefinition<Row>
  | DurationFieldDefinition<Row>

const NUMERIC_TYPES = new Set<FieldType>(['number', 'currency', 'percent', 'duration'])
const GROUPABLE_TYPES = new Set<FieldType>(['select', 'reference', 'person', 'boolean', 'date', 'datetime', 'month'])

/** Identity helper that fixes the row type and checks for duplicate ids. */
export function defineFields<Row>(fields: FieldDefinition<Row>[]): FieldDefinition<Row>[] {
  const seen = new Set<string>()
  for (const field of fields) {
    if (seen.has(field.id)) throw new Error(`Duplicate field id "${field.id}"`)
    seen.add(field.id)
  }
  return fields
}

export function isNumericField<Row>(field: FieldDefinition<Row>): field is NumericFieldDefinition<Row> {
  return NUMERIC_TYPES.has(field.type)
}

/** Whether rows may be grouped by the field: `groupable` when set, else by type; never a `files` field. */
export function isGroupableField<Row>(field: FieldDefinition<Row>): boolean {
  return field.type !== 'files' && (field.groupable ?? GROUPABLE_TYPES.has(field.type))
}

const DEFAULT_WRAP_LINES = 2
const MAX_WRAP_LINES = 10

/** The number of lines a table cell of the field shows; 1 for a field that does not wrap. */
export function wrapLinesOf<Row>(field: FieldDefinition<Row>): number {
  if ((field.type !== 'text' && field.type !== 'richText') || field.wrap === undefined || field.wrap === false) return 1
  if (field.wrap === true) return DEFAULT_WRAP_LINES
  return Number.isFinite(field.wrap) ? Math.min(MAX_WRAP_LINES, Math.max(1, Math.floor(field.wrap))) : 1
}

const DEFAULT_MULTILINE_ROWS = 3
const DEFAULT_MULTILINE_MAX_ROWS = 12
const MAX_MULTILINE_ROWS = 20

function clampRows(rows: number | undefined, fallback: number): number {
  return rows !== undefined && Number.isFinite(rows) ? Math.min(MAX_MULTILINE_ROWS, Math.max(1, Math.floor(rows))) : fallback
}

/**
 * The rows of the text area of a `multiline` text field, of one that grows the rows it starts with; 0 for a field
 * that is entered on one line.
 */
export function multilineRowsOf<Row>(field: FieldDefinition<Row>): number {
  if (field.type !== 'text' || field.multiline === undefined || field.multiline === false) return 0
  if (field.multiline === true) return DEFAULT_MULTILINE_ROWS
  if (typeof field.multiline === 'object') return clampRows(field.multiline.min, DEFAULT_MULTILINE_ROWS)
  return clampRows(field.multiline, DEFAULT_MULTILINE_ROWS)
}

/** The most rows the text area of a growing `multiline` field (`{min, max}`) takes before it scrolls; `null` for any other field. */
export function multilineMaxRowsOf<Row>(field: FieldDefinition<Row>): number | null {
  if (field.type !== 'text' || typeof field.multiline !== 'object' || field.multiline === null) return null
  return Math.max(multilineRowsOf(field), clampRows(field.multiline.max, DEFAULT_MULTILINE_MAX_ROWS))
}

/** Whether a field holds a secret (`secret` of a text field). */
export function isSecretField<Row>(field: FieldDefinition<Row>): boolean {
  return field.type === 'text' && field.secret === true
}

/** How a `number` or `percent` field is entered: its `input`, `field` for every other field and for a percent rating. */
export function numericInputOf<Row>(field: FieldDefinition<Row>): NumericFieldInput {
  if (field.type === 'number') return field.input ?? 'field'
  if (field.type === 'percent') return field.input === 'slider' ? 'slider' : 'field'
  return 'field'
}

/** The bounds of a slider or a rating in the unit it shows, a percent in percent as shown. */
export interface NumericBounds {
  min: number
  max: number
  step: number
}

const DEFAULT_RATING_MAX = 5

/**
 * The bounds of the slider or the rating of a `number` or `percent` field: `min`, `max` and `step` of the field,
 * else 0 to 100 in steps of 1, a rating 1 to 5. A percent field counts in percent as shown. `null` for a field
 * whose `min` is not below its `max`, and for every other type.
 */
export function numericBoundsOf<Row>(field: FieldDefinition<Row>): NumericBounds | null {
  if (field.type !== 'number' && field.type !== 'percent') return null
  if (numericInputOf(field) === 'rating') {
    const max = Math.floor(field.max ?? DEFAULT_RATING_MAX)
    return Number.isFinite(max) && max >= 1 ? {min: 1, max, step: 1} : null
  }
  const min = field.min ?? 0
  const max = field.max ?? 100
  const step = field.step !== undefined && field.step > 0 ? field.step : 1
  return Number.isFinite(min) && Number.isFinite(max) && min < max ? {min, max, step} : null
}

/** How a `percent` field reads: its `display`, `number` for every other field. */
export function percentDisplayOf<Row>(field: FieldDefinition<Row>): PercentDisplay {
  return field.type === 'percent' ? (field.display ?? 'number') : 'number'
}

/** The most chips a filter shows; a field with more values keeps the pill that opens its editor. */
export const MAX_FILTER_CHIPS = 8

/**
 * How a pinned filter of the field stands in the toolbar: what the field declares, `toggle` for a yes/no field that
 * declares nothing, `chips` for a priority and a due date that declare nothing, `menu` for a field that cannot be
 * chips.
 */
export function filterPresentationOf<Row>(field: FieldDefinition<Row>): FieldFilterPresentation | BooleanFilterPresentation {
  switch (field.type) {
    case 'boolean':
      return field.filterAs ?? 'toggle'
    case 'select':
    case 'multiSelect':
    case 'reference':
    case 'person':
    case 'date': {
      const role = fieldRoleOf(field)
      return (field as {filterAs?: FieldFilterPresentation}).filterAs ?? (role === 'priority' || role === 'due' ? 'chips' : 'menu')
    }
    default:
      return 'menu'
  }
}

const reportedOptions = new Set<string>()

/**
 * The options of a `select` or `multiSelect` field while the fields it depends on hold `context`: what `optionsFor`
 * returns, else `options`; empty for any other field. Outside production an option that is not among `options`
 * is reported once per field and value.
 */
export function optionsForContext<Row>(field: FieldDefinition<Row>, context: Record<string, unknown>): FieldOption[] {
  if (field.type !== 'select' && field.type !== 'multiSelect') return []
  if (field.optionsFor === undefined) return field.options
  const options = field.optionsFor(context)
  if (typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
    const known = new Set(field.options.map(option => option.value))
    for (const option of options) {
      const key = JSON.stringify([field.id, option.value])
      if (known.has(option.value) || reportedOptions.has(key)) continue
      reportedOptions.add(key)
      console.warn(
        `[@meimberg/ui] optionsFor of field "${field.id}" returned the value "${option.value}", which is not among its options. ` +
          'Add it to `options`: cells, chips and filter descriptions name a value through `options`.',
      )
    }
  }
  return options
}

const NO_DEPENDENCIES: readonly string[] = []

/** The ids of the fields `field` depends on (`dependsOn`), in order; empty for a field that depends on none. */
export function dependencyIdsOf<Row>(field: FieldDefinition<Row>): readonly string[] {
  const {dependsOn} = field
  if (dependsOn === undefined) return NO_DEPENDENCIES
  return typeof dependsOn === 'string' ? [dependsOn] : dependsOn
}

/** The empty text of a field for `row`: its `placeholder`, the function's answer for a function; `undefined` without one. */
export function fieldPlaceholderOf<Row>(field: FieldDefinition<Row>, row: Row | undefined): string | undefined {
  const {placeholder} = field
  const text = typeof placeholder === 'function' ? placeholder(row) : placeholder
  return text === undefined || text === '' ? undefined : text
}

/** Whether the field may be a column; `false` only with `column: false`. */
export function isColumnField<Row>(field: FieldDefinition<Row>): boolean {
  return field.column !== false
}

/** Whether group headers and the footer show a value for the field. */
export function hasAggregate<Row>(field: FieldDefinition<Row>): field is NumericFieldDefinition<Row> {
  return isNumericField(field) && field.aggregate !== undefined
}

/** What a grouping by the field collects: `groupBy` of a `date` or `datetime` field, `null` for every other field. */
export function dateGroupByOf<Row>(field: FieldDefinition<Row>): DateGroupBy | null {
  return field.type === 'date' || field.type === 'datetime' ? (field.groupBy ?? 'day') : null
}

const ROLE_TYPES: Record<FieldRole, ReadonlySet<FieldType>> = {
  priority: new Set(['select']),
  due: new Set(['date', 'datetime']),
  context: new Set(['select', 'reference']),
  done: new Set(['boolean']),
}

/** The role of a field, `undefined` without one and for a role its type does not take. */
export function fieldRoleOf<Row>(field: FieldDefinition<Row>): FieldRole | undefined {
  const role = (field as {role?: FieldRole}).role
  return role !== undefined && ROLE_TYPES[role]?.has(field.type) === true ? role : undefined
}

export function isFieldEditable<Row>(field: FieldDefinition<Row>, row: Row): boolean {
  return typeof field.editable === 'function' ? field.editable(row) : field.editable === true
}

export function getFieldValue<Row>(field: FieldDefinition<Row>, row: Row): unknown {
  return field.value ? field.value(row) : (row as Record<string, unknown>)[field.id]
}

/** The record a `reference` or `person` value holds, or `null` for anything that is no single record with an id. */
export function getFieldReference(value: unknown): FieldReference | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  return typeof (value as {id?: unknown}).id === 'string' ? (value as FieldReference) : null
}

/** Whether the search looks into the field: `searchable` when set, else what `filterable` says; never a `boolean` or a secret field. */
export function isSearchableField<Row>(field: FieldDefinition<Row>): boolean {
  return field.type !== 'boolean' && !isSecretField(field) && (field.searchable ?? field.filterable !== false)
}

/** The tone of the first threshold that contains `value`, if any. */
export function getThresholdTone(thresholds: FieldThreshold[] | undefined, value: number | null | undefined): Tone | undefined {
  if (thresholds === undefined || value == null || Number.isNaN(value)) return undefined
  return thresholds.find(t => (t.from === undefined || value >= t.from) && (t.to === undefined || value < t.to))?.tone
}

/**
 * The tone of a value of the field: what the field's `tone` function returns,
 * else the tone of the matching threshold. `row` is `undefined` for a value
 * that stands without its row, e.g. an aggregate. Numeric fields take a
 * number, `date`, `month` and `datetime` fields their ISO string; every other value has no tone.
 */
export function getFieldTone<Row>(field: FieldDefinition<Row>, value: unknown, row: Row | undefined): Tone | undefined {
  if (isNumericField(field)) {
    if (typeof value !== 'number' || Number.isNaN(value)) return undefined
    return field.tone?.(value, row) ?? getThresholdTone(field.thresholds, value)
  }
  if (field.type === 'date' || field.type === 'month' || field.type === 'datetime') {
    return typeof value === 'string' && value !== '' ? field.tone?.(value, row) : undefined
  }
  return undefined
}

/** The tone of an aggregate of the field. A `count` is not in the unit of the field and has none. */
export function getAggregateTone<Row>(field: FieldDefinition<Row>, value: number | null | undefined): Tone | undefined {
  if (!isNumericField(field) || field.aggregate === 'count') return undefined
  return getFieldTone(field, value, undefined)
}

/** Aggregates `rows` for one field; `null` when there is nothing to aggregate. */
export function aggregateField<Row>(field: NumericFieldDefinition<Row>, rows: readonly Row[]): number | null {
  if (field.aggregate === undefined) return null
  if (typeof field.aggregate === 'function') {
    // An aggregate of an app is declared over `Row[]`; it reads the rows and does not change them.
    const result = field.aggregate(rows as Row[])
    return typeof result === 'number' && !Number.isNaN(result) ? result : null
  }
  if (field.aggregate === 'count') return rows.length
  const values = rows.map(row => getFieldValue(field, row)).filter((v): v is number => typeof v === 'number' && !Number.isNaN(v))
  if (values.length === 0) return null
  switch (field.aggregate) {
    case 'sum':
      return values.reduce((total, value) => total + value, 0)
    case 'average':
      return values.reduce((total, value) => total + value, 0) / values.length
    case 'min':
      return Math.min(...values)
    case 'max':
      return Math.max(...values)
  }
}
