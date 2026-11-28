// @meimberg/ui/collection — the part of the package that is data, types and
// pure functions: field definitions, the state of a collection and its form
// in the address, filtering, searching, sorting, grouping, aggregating,
// paging and the formats of numbers, dates and field values.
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
//   const matching = applySearch(applyFilters(all, fields, snapshot.state.filters, {me, ...days}), fields, snapshot.state.search, {locale})
//   const sorted = sortRows(matching, fields, snapshot.state.sort, {locale})
//   const groups = groupRows(sorted, fields, snapshot.state.grouping, {locale, ...days})
//   const rows = pageRows(sorted, snapshot.page, pageSize)
//
// The root entry `@meimberg/ui` exports the same names next to the components.
export * from './lib/fields'
export * from './lib/collection'
export * from './lib/format'
export {formatDateValue, formatMonthValue, formatTimeValue} from './lib/datetime'
