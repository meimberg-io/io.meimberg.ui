// @meimberg/ui/collection — the part of the package that is data, types and
// pure functions: field definitions, the state of a collection and its form
// in the address, filtering, searching, sorting, grouping, aggregating,
// paging, the formats of numbers, dates and field values, and the data of
// forms and record pages: validation, errors, save results, paging and history.
//
// No module behind this entry is a client module or imports React, so a
// server component, a route handler or a script reads the state of a list
// with the same code the client uses. `today` is the user's day and
// `weekStartsOn` the first day of the week of the user's date locale
// (`weekStartOf(dateLocale)`), the two things the client reads from its own
// clock and locale:
//
//   const snapshot = parseCollection(await searchParams, {fields, views, viewTypes})
//   const days = {today, weekStartsOn: weekStartOf(dateLocale)}
//   const filters = appliedFilters(snapshot, views)
//   const matching = applySearch(applyFilters(all, fields, filters, {me, ...days}), fields, snapshot.state.search, {locale})
//   const sorted = sortRows(matching, fields, snapshot.state.sort, {locale})
//   const groups = groupRows(sorted, fields, snapshot.state.grouping, {locale, ...days})
//   const rows = pageRows(sorted, snapshot.page, pageSize)
//
// A server action of a form validates and answers with the same functions the
// form reads on the client (`validateSchema`, `formErrorsFromIssues`,
// `formErrorsFor`, `FormSaveResult`), and a record page reads its place in the
// list with `recordPaging`:
//
//   const parsed = await validateSchema(schema, {...formValuesOf(fields, current), [name]: value})
//   if (!parsed.ok) return {ok: false, ...formErrorsFor(formErrorsFromIssues(parsed.issues), name)}
//   return {ok: true, record: await update(id, {[name]: value})}
//
// The root entry `@meimberg/ui` exports the same names next to the components.
export * from './lib/fields'
export {CONTEXT_TINTS, PRESSURES, dueDaysOf, dueStatusOf} from './lib/visual-language'
export type {ContextTint, DueOptions, DueStatus, Pressure} from './lib/visual-language'
export * from './lib/collection'
export * from './lib/format'
export {dayStartInstant, formatDateTimeValue, formatDateValue, formatMonthValue, formatTimeValue, zonedDayOf, zonedInstantOf, zonedTimeOf} from './lib/datetime'
export * from './exports/record-data'
