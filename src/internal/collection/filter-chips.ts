// A filter as a row of chips: which chips a field offers, the condition each
// stands for, and what a click on one writes. The conditions are ordinary
// ones (`in`, `is`, `between`, `lt`, `empty`), so the state, the address and
// the filter row read a chip like any other filter.
//
// The date chips combine where one condition says what both chips say:
// `overdue` together with a period that contains today is "up to the end of
// that period" (`lte`), which is how "overdue or today" is filtered without a
// derived field. With any other period the two exclude each other, since "up
// to the end of last week" or "of next week" keeps other days than the two
// chips name.

import {ME_TOKEN} from '../../lib/collection'
import type {FilterCondition} from '../../lib/collection'
import {allowedFilterValues, filterDependencyContext, isSameFilterSet, maxFilterValues} from '../../lib/collection-state'
import {MAX_FILTER_CHIPS, fieldRoleOf, filterPresentationOf, optionsForContext} from '../../lib/fields'
import type {DateFilterChip, FieldDefinition, FieldOption, FieldReference, SelectFieldDefinition} from '../../lib/fields'
import type {IconComponent, Tone} from '../../lib/variants'
import type {ContextTint, Pressure} from '../../lib/visual-language'
import {CalendarDays, Clock, TriangleAlert} from '../../particles/icons'
import {referencesInRows, type FilterWriter} from './filters'

export interface FilterChipModel {
  /** Identifies the chip within its field; the key of its number in a record of counts. */
  key: string
  label: string
  tone?: Tone
  /** The tint of the option the chip stands for: its dot, which wins over the dot of `tone`. */
  tint?: ContextTint
  /** The icon of the option the chip stands for; wins over the dot of `tone`. */
  icon?: IconComponent
  /**
   * The level of the pressure scale the chip stands for, from the role of its field: a priority's option or a due
   * date's late and today chips. It colours the mark (the dot without an icon) and the chip while it is pressed.
   */
  pressure?: Pressure
  /** The condition that keeps exactly the rows of this chip. */
  condition: FilterCondition
  /**
   * The chip is a switch that states its condition by its state (the switch of a field with `role: 'done'`): on shows
   * the rows of `condition` as well, so it is on while the field carries no `is false`; off is the condition `is
   * false`, which the switch itself expresses, so no chip repeats it.
   */
  inverted?: boolean
}

export interface FilterChipSet {
  /**
   * `many`: the chips are the values of one `in` condition and combine. `one`: the date chips, at most one period at
   * a time. `either`: the chips of a yes/no field, which exclude each other; one chip named by the field for a field
   * shown as a toggle or offering one value.
   */
  kind: 'many' | 'one' | 'either'
  chips: FilterChipModel[]
  /** `many`: the most chips that are on at a time, from `maxValues` of the field; with 1 a chip takes the place of another. */
  max?: number
}

const DUE_CHIPS: DateFilterChip[] = ['overdue', 'today', 'thisWeek']

/** How the chips of a due date (`role: 'due'`) read: late and today on the pressure scale, a period in the primary colour. */
const DUE_CHIP_LOOK: Partial<Record<DateFilterChip, Pick<FilterChipModel, 'icon' | 'pressure' | 'tone'>>> = {
  overdue: {icon: TriangleAlert, pressure: 1},
  today: {icon: Clock, pressure: 2},
  thisWeek: {icon: CalendarDays, tone: 'primary'},
  thisMonth: {icon: CalendarDays, tone: 'primary'},
}
const DATE_CHIPS: DateFilterChip[] = ['today', 'thisWeek', 'thisMonth']

export interface FilterChipLabels {
  overdue: string
  noDate: string
  /** Labels of the chips of a yes/no field that names none of its own. */
  yes: string
  no: string
  /** Label of the switch of a field with `role: 'done'` that names none of its own (`labels.true`). */
  done?: string
  /** Labels of the date presets by id. */
  presets: Record<string, string>
}

/**
 * The options a filter of a choice field offers: with `optionsFor`, those for what the field it depends on selects
 * in `filters` (R-04), else all of `options`; with `filterValues`, only those among them. A value in `selected` that
 * is no longer offered stays at the end, so it can be switched off.
 */
export function filterOptionsOf<Row>(field: SelectFieldDefinition<Row>, filters: readonly FilterCondition[], selected: readonly string[]): FieldOption[] {
  const context = filterDependencyContext(field.dependsOn, filters)
  const allowed = allowedFilterValues(field)
  const options = context === null ? field.options : optionsForContext(field, context)
  const offered = allowed === null ? options : options.filter(option => allowed.has(option.value))
  const listed = new Set(offered.map(option => option.value))
  const stale = selected.filter(value => !listed.has(value)).map(value => field.options.find(option => option.value === value) ?? {value, label: value})
  return stale.length === 0 ? offered : [...offered, ...stale]
}

export interface FilterChipContext<Row> {
  /** The filters of the state; they narrow the chips of a field that depends on another (R-04). Default: none. */
  filters?: readonly FilterCondition[]
  /** What narrows the chips of a dependent field instead of `filters`: the base filters of the view beside them. */
  dependencyFilters?: readonly FilterCondition[]
  rows: readonly Row[]
  /** BCP-47 locale the chips of a reference field are ordered in. */
  locale: string
  labels: FilterChipLabels
  /** Record ids the app counts for a reference field; they are its chips when neither `options` nor rows name any. */
  countedIds?: string[]
  referenceLabel?: (id: string) => string | undefined
}

function dateChipCondition(fieldId: string, chip: DateFilterChip): FilterCondition {
  if (chip === 'overdue') return {field: fieldId, operator: 'lt', values: ['@today']}
  if (chip === 'none') return {field: fieldId, operator: 'empty', values: []}
  return {field: fieldId, operator: 'between', values: [`@${chip}`]}
}

function referenceChips<Row>(field: FieldDefinition<Row>, context: FilterChipContext<Row>): FieldReference[] {
  const allowed = allowedFilterValues(field)
  const listed = referenceCandidates(field, context)
  return allowed === null ? listed : listed.filter(reference => allowed.has(reference.id))
}

function referenceCandidates<Row>(field: FieldDefinition<Row>, context: FilterChipContext<Row>): FieldReference[] {
  if ((field.type === 'reference' || field.type === 'person') && field.options !== undefined) return field.options
  const inRows = referencesInRows(field, context.rows)
  const known = new Set(inRows.map(reference => reference.id))
  const counted = (context.countedIds ?? [])
    .filter(id => id !== '' && !known.has(id))
    .map(id => ({id, label: context.referenceLabel?.(id) ?? id}))
  return [...inRows, ...counted].sort((a, b) => a.label.localeCompare(b.label, context.locale))
}

/**
 * The chips of a field's filter, or `null` when the field does not show its filter as chips: it does not declare
 * `filterAs: 'chips'` and is no yes/no field shown as a toggle, it has no value to offer, or it has more than
 * `MAX_FILTER_CHIPS`.
 */
export function filterChipSet<Row>(field: FieldDefinition<Row>, context: FilterChipContext<Row>): FilterChipSet | null {
  if (field.filterable === false || filterPresentationOf(field) === 'menu') return null
  let set: FilterChipSet
  switch (field.type) {
    case 'select':
    case 'multiSelect': {
      const priority = fieldRoleOf(field) === 'priority'
      const filters = context.filters ?? []
      const selected = filters.flatMap(condition => (condition.field === field.id && condition.operator === 'in' ? condition.values : []))
      set = {
        kind: 'many',
        max: maxFilterValues(field),
        chips: filterOptionsOf(field, context.dependencyFilters ?? filters, selected).map(option => ({
          key: option.value,
          label: option.label,
          tone: option.tone,
          tint: option.tint,
          icon: option.icon,
          ...(priority && option.pressure !== undefined ? {pressure: option.pressure} : {}),
          condition: {field: field.id, operator: 'in', values: [option.value]},
        })),
      }
      break
    }
    case 'reference':
    case 'person':
      set = {
        kind: 'many',
        max: maxFilterValues(field),
        chips: referenceChips(field, context).map(reference => ({
          key: reference.id,
          label: reference.label,
          condition: {field: field.id, operator: 'in', values: [reference.id]},
        })),
      }
      break
    case 'boolean': {
      const allowed = allowedFilterValues(field)
      const values = (['true', 'false'] as const).filter(value => allowed === null || allowed.has(value))
      if (fieldRoleOf(field) === 'done' && filterPresentationOf(field) === 'toggle' && values.includes('true') && values.includes('false')) {
        // "Done": off hides the finished rows (`is false`), on shows them.
        set = {
          kind: 'either',
          chips: [{key: 'true', label: field.labels?.true ?? context.labels.done ?? field.label, inverted: true, condition: {field: field.id, operator: 'is', values: ['true']}}],
        }
        break
      }
      if (filterPresentationOf(field) === 'toggle' || values.length === 1) {
        // One chip for the first value the field offers: "true" is named by the field, "false" by its label for it.
        set = {
          kind: 'either',
          chips: values.slice(0, 1).map(value => ({
            key: value,
            label: value === 'true' ? field.label : (field.labels?.false ?? `${field.label}: ${context.labels.no}`),
            condition: {field: field.id, operator: 'is', values: [value]},
          })),
        }
        break
      }
      set = {
        kind: 'either',
        chips: values.map(value => ({
          key: value,
          label: field.labels?.[value] ?? (value === 'true' ? context.labels.yes : context.labels.no),
          condition: {field: field.id, operator: 'is', values: [value]},
        })),
      }
      break
    }
    case 'date': {
      const due = fieldRoleOf(field) === 'due'
      const listed = field.filterChips ?? (field.groupBy === 'due' || due ? DUE_CHIPS : DATE_CHIPS)
      set = {
        kind: 'one',
        chips: [...new Set(listed)].map(chip => ({
          key: chip,
          label: chip === 'overdue' ? context.labels.overdue : chip === 'none' ? context.labels.noDate : (context.labels.presets[chip] ?? chip),
          ...(due ? DUE_CHIP_LOOK[chip] : undefined),
          condition: dateChipCondition(field.id, chip),
        })),
      }
      break
    }
    default:
      return null
  }
  return set.chips.length === 0 || set.chips.length > MAX_FILTER_CHIPS ? null : set
}

function sameCondition(a: FilterCondition, b: FilterCondition): boolean {
  return a.field === b.field && a.operator === b.operator && a.values.length === b.values.length && a.values.every((value, index) => value === b.values[index])
}

/** The value of the field's `in` condition a chip stands for: `ME_TOKEN` when the filter names the current user by it. */
function memberValue(filters: FilterCondition[], chip: FilterChipModel, me: string | undefined): string {
  const value = chip.condition.values[0]!
  if (me === undefined || value !== me) return value
  const set = filters.find(condition => condition.field === chip.condition.field && condition.operator === 'in')
  return set !== undefined && set.values.includes(ME_TOKEN) && !set.values.includes(value) ? ME_TOKEN : value
}

const OVERDUE: DateFilterChip = 'overdue'
const NO_DATE: DateFilterChip = 'none'

/** The periods that contain today. Every day before today together with one of them is every day up to its end. */
const PERIODS_WITH_TODAY = new Set<string>(['today', 'thisWeek', 'thisMonth', 'thisQuarter', 'thisYear', 'last30Days'])

/** Whether `overdue` and the period chip can be set together. */
function combinesWithOverdue(period: string): boolean {
  return PERIODS_WITH_TODAY.has(period)
}

/** What the date chips of a field have set: every day before today, one period, or the rows without a date. */
interface DateChipState {
  overdue: boolean
  /** Key of the period chip, e.g. `thisWeek`. */
  period: string | null
  none: boolean
}

const NO_DATE_CHIPS: DateChipState = {overdue: false, period: null, none: false}

/**
 * Reads the date chips from the conditions of their field. `overdue` and a period that contains today together
 * are one condition "up to the end of that period" (`lte`). Conditions the chips of the set cannot express, `lte`
 * on any other period among them, leave every chip off.
 */
function readDateChips(set: FilterChipSet, fieldConditions: FilterCondition[]): DateChipState {
  if (fieldConditions.length !== 1) return NO_DATE_CHIPS
  const {operator, values} = fieldConditions[0]!
  const has = (key: string) => set.chips.some(chip => chip.key === key)
  const preset = values.length === 1 && values[0]!.startsWith('@') ? values[0]!.slice(1) : null
  if (operator === 'empty') return has(NO_DATE) ? {...NO_DATE_CHIPS, none: true} : NO_DATE_CHIPS
  if (preset === null) return NO_DATE_CHIPS
  if (operator === 'lt') return preset === 'today' && has(OVERDUE) ? {...NO_DATE_CHIPS, overdue: true} : NO_DATE_CHIPS
  if (operator === 'lte') return has(OVERDUE) && has(preset) && combinesWithOverdue(preset) ? {overdue: true, period: preset, none: false} : NO_DATE_CHIPS
  if (operator === 'between' || operator === 'eq') return has(preset) ? {...NO_DATE_CHIPS, period: preset} : NO_DATE_CHIPS
  return NO_DATE_CHIPS
}

/** The one condition a state of the date chips stands for; none when no chip is set. */
function writeDateChips(fieldId: string, state: DateChipState): FilterCondition[] {
  if (state.none) return [{field: fieldId, operator: 'empty', values: []}]
  if (state.overdue && state.period !== null) return [{field: fieldId, operator: 'lte', values: [`@${state.period}`]}]
  if (state.overdue) return [{field: fieldId, operator: 'lt', values: ['@today']}]
  if (state.period !== null) return [{field: fieldId, operator: 'between', values: [`@${state.period}`]}]
  return []
}

/**
 * Whether the chip cannot be switched on: the field's `maxValues` above 1 is reached by the chips that are on. With
 * a limit of 1 a chip takes the place of the one that is on instead.
 */
export function isChipBlocked(set: FilterChipSet, chip: FilterChipModel, filters: FilterCondition[], me?: string): boolean {
  if (set.kind !== 'many' || set.max === undefined || set.max === 1 || isChipActive(set, chip, filters, me)) return false
  const members = filters.find(condition => condition.field === chip.condition.field && condition.operator === 'in')
  return members !== undefined && members.values.length >= set.max
}

/** The condition `is false` on the field: what the switch of a done field states while it is off. */
function isHidingDone(condition: FilterCondition, fieldId: string): boolean {
  return condition.field === fieldId && condition.operator === 'is' && condition.values.length === 1 && condition.values[0] === 'false'
}

/**
 * Whether a control of the set already expresses the condition, so a row of conditions need not repeat it: a pressed
 * chip stands for its own condition; the switch of a done field also stands for `is false`, which is its off state.
 */
export function expressesCondition(set: FilterChipSet, condition: FilterCondition, filters: FilterCondition[], me?: string): boolean {
  const inverted = set.chips.find(chip => chip.inverted === true)
  if (inverted !== undefined) return isHidingDone(condition, inverted.condition.field)
  return set.chips.some(chip => isChipActive(set, chip, filters, me))
}

/** Whether the state carries the filter of the chip. */
export function isChipActive(set: FilterChipSet, chip: FilterChipModel, filters: FilterCondition[], me?: string): boolean {
  const fieldId = chip.condition.field
  if (chip.inverted === true) return !filters.some(condition => isHidingDone(condition, fieldId))
  if (set.kind === 'either') return filters.some(condition => sameCondition(condition, chip.condition))
  if (set.kind === 'one') {
    const state = readDateChips(set, filters.filter(condition => condition.field === fieldId))
    if (chip.key === OVERDUE) return state.overdue
    if (chip.key === NO_DATE) return state.none
    return state.period === chip.key
  }
  const value = memberValue(filters, chip, me)
  return filters.some(condition => condition.field === fieldId && condition.operator === 'in' && condition.values.includes(value))
}

/** The conditions of the chip's field after the chip is switched: on when it is off, off when it is on. */
function switchedConditions(set: FilterChipSet, chip: FilterChipModel, filters: FilterCondition[], me: string | undefined): FilterCondition[] {
  const fieldId = chip.condition.field
  const own = filters.filter(condition => condition.field === fieldId)
  if (set.kind === 'one') {
    const state = readDateChips(set, own)
    if (chip.key === NO_DATE) return writeDateChips(fieldId, {...NO_DATE_CHIPS, none: !state.none})
    if (chip.key === OVERDUE) {
      // Switched on, `overdue` keeps a period it combines with and takes the place of any other.
      const period = state.period !== null && (state.overdue || combinesWithOverdue(state.period)) ? state.period : null
      return writeDateChips(fieldId, {overdue: !state.overdue, period, none: false})
    }
    // The period chips exclude each other; `overdue` stays next to a period it combines with.
    const period = state.period === chip.key ? null : chip.key
    return writeDateChips(fieldId, {overdue: state.overdue && (period === null || combinesWithOverdue(period)), period, none: false})
  }
  // A chip that is switched on names values; "is empty" and "is not empty" on the same field would contradict or repeat it.
  const withoutPresence = (conditions: FilterCondition[]) => conditions.filter(condition => condition.operator !== 'empty' && condition.operator !== 'notEmpty')
  if (set.kind === 'either') {
    // The chips exclude each other: a chip switched on takes the place of the other.
    const others = own.filter(condition => condition.operator !== 'is')
    if (chip.inverted === true) return isChipActive(set, chip, filters, me) ? [...others, {field: chip.condition.field, operator: 'is', values: ['false']}] : others
    return isChipActive(set, chip, filters, me) ? others : [...withoutPresence(others), chip.condition]
  }
  const value = memberValue(filters, chip, me)
  const members = own.find(condition => condition.operator === 'in')
  // The first value takes the place of a "none of" condition; every further one joins the set.
  if (members === undefined) return [...withoutPresence(own).filter(condition => condition.operator !== 'notIn'), chip.condition]
  if (members.values.includes(value)) {
    const values = members.values.filter(entry => entry !== value)
    return own.flatMap(condition => (condition !== members ? [condition] : values.length === 0 ? [] : [{...members, values}]))
  }
  // A field that takes one value at a time switches to the chip; one that has reached its limit stays as it is.
  const values = set.max === 1 ? [value] : set.max !== undefined && members.values.length >= set.max ? members.values : [...members.values, value]
  return withoutPresence(own).map(condition => (condition === members ? {...members, values} : condition))
}

export interface ToggleChipContext {
  /** The filters of the state. */
  filters: FilterCondition[]
  /** The filters of the active view: what the field falls back to when a chip leaves it without a condition. */
  viewFilters?: FilterCondition[]
  /** Id of the current user. */
  me?: string
}

/**
 * Switches the chip. A switch that leaves the field without a condition returns it to the conditions the active
 * view sets for it, so a view that filters the field is not widened by switching a chip off; without such
 * conditions, or when they are what the field carried before the switch, the field ends up without a filter.
 */
export function toggleChip(set: FilterChipSet, chip: FilterChipModel, {filters, viewFilters = [], me}: ToggleChipContext, writer: FilterWriter): void {
  const fieldId = chip.condition.field
  const before = filters.filter(condition => condition.field === fieldId)
  let next = switchedConditions(set, chip, filters, me)
  // A switch that is turned on leaves no condition on purpose: the view's `is false` is what it takes off.
  if (next.length === 0 && chip.inverted !== true) {
    const ofView = viewFilters.filter(condition => condition.field === fieldId)
    if (ofView.length > 0 && !isSameFilterSet(ofView, before)) next = ofView
  }
  writer.setField(fieldId, next)
}
