import {describe, expect, it} from 'vitest'
import {
  fieldOrderOfSections,
  historyDays,
  idAfter,
  RECORD_TAB_THRESHOLD,
  recordPaging,
  recordSectionLayout,
  SEPARATOR,
  sectionOfField,
  type RecordArea,
  tabOfSection,
  type RecordHistoryEntry,
  type RecordSection,
} from './record'

function sections(count: number, tabs: Record<number, string> = {}): RecordSection[] {
  return Array.from({length: count}, (_, index) => ({id: `s${index + 1}`, title: `Abschnitt ${index + 1}`, fields: [`f${index + 1}`], tab: tabs[index + 1]}))
}

describe('recordSectionLayout (R-16)', () => {
  it('stacks up to seven sections', () => {
    expect(RECORD_TAB_THRESHOLD).toBe(8)
    expect(recordSectionLayout(sections(7))).toEqual({kind: 'stack'})
  })

  it('shows tabs from the eighth section on, one per section without a tab label', () => {
    const layout = recordSectionLayout(sections(8))
    expect(layout.kind).toBe('tabs')
    expect(layout.kind === 'tabs' && layout.tabs.map(tab => [tab.id, tab.label, tab.sectionIds])).toEqual(
      Array.from({length: 8}, (_, index) => [`s${index + 1}`, `Abschnitt ${index + 1}`, [`s${index + 1}`]]),
    )
  })

  it('groups sections that share a tab label where the first of them stands', () => {
    const layout = recordSectionLayout(sections(9, {2: 'Daten', 3: 'Bearbeitung', 5: 'Daten', 9: 'Bearbeitung'}))
    expect(layout.kind === 'tabs' && layout.tabs.map(tab => [tab.id, tab.label, tab.sectionIds])).toEqual([
      ['s1', 'Abschnitt 1', ['s1']],
      ['s2', 'Daten', ['s2', 's5']],
      ['s3', 'Bearbeitung', ['s3', 's9']],
      ['s4', 'Abschnitt 4', ['s4']],
      ['s6', 'Abschnitt 6', ['s6']],
      ['s7', 'Abschnitt 7', ['s7']],
      ['s8', 'Abschnitt 8', ['s8']],
    ])
  })

  it('throws for a duplicate section id', () => {
    expect(() => recordSectionLayout([...sections(2), {id: 's1', title: 'Doppelt', content: null}])).toThrow('Duplicate section id "s1"')
  })

  it('finds the section and the tab of a field, also for a field inside a placed one', () => {
    const page: RecordSection[] = [
      {id: 'basis', title: 'Basis', fields: ['title', {field: 'customer'}]},
      {id: 'positions', title: 'Positionen', fields: ['positions']},
      {id: 'notes', title: 'Notizen', content: null},
    ]
    expect(sectionOfField(page, 'customer')).toBe('basis')
    expect(sectionOfField(page, 'positions.2.amount')).toBe('positions')
    expect(sectionOfField(page, 'missing')).toBeNull()
    expect(fieldOrderOfSections(page)).toEqual(['title', 'customer', 'positions'])
    const layout = recordSectionLayout(sections(9, {9: 'Abschnitt 1'}))
    expect(tabOfSection(layout, 's9')).toBe('s9')
    expect(tabOfSection(recordSectionLayout(sections(9, {1: 'A', 9: 'A'})), 's9')).toBe('s1')
    expect(tabOfSection({kind: 'stack'}, 's1')).toBeNull()
  })
})

describe('recordPaging (R-15)', () => {
  const ids = ['a', 'b', 'c']

  it('places the record and names its neighbours with their addresses', () => {
    expect(recordPaging(ids, 'b', {href: id => `/tickets/${id}`})).toEqual({
      position: 2,
      total: 3,
      previous: {id: 'a', href: '/tickets/a'},
      next: {id: 'c', href: '/tickets/c'},
    })
  })

  it('has no neighbour at the ends and no addresses without href', () => {
    expect(recordPaging(ids, 'a')).toEqual({position: 1, total: 3, previous: null, next: {id: 'b'}})
    expect(recordPaging(ids, 'c')?.next).toBeNull()
  })

  it('counts within the whole list for one page of it', () => {
    expect(recordPaging(ids, 'c', {offset: 50, total: 120})).toMatchObject({position: 53, total: 120})
    expect(recordPaging(ids, 'c', {offset: 50, total: 10})?.total).toBe(53)
  })

  it('is null for a record the list does not hold', () => {
    expect(recordPaging(ids, 'x')).toBeNull()
  })
})

describe('idAfter (work-through)', () => {
  const ids = ['a', 'b', 'c', 'd']

  it('opens the next entry, else the previous one', () => {
    expect(idAfter(ids, 'b')).toBe('c')
    expect(idAfter(ids, 'd')).toBe('c')
    expect(idAfter(['a'], 'a')).toBeNull()
  })

  it('skips entries that left the list with the action', () => {
    expect(idAfter(ids, 'b', ['a', 'd'])).toBe('d')
    expect(idAfter(ids, 'd', ['b'])).toBe('b')
  })

  it('falls back to the first remaining entry for an unknown current one', () => {
    expect(idAfter(ids, 'x', ['c', 'd'])).toBe('c')
  })
})

describe('historyDays', () => {
  const entries: RecordHistoryEntry[] = [
    {id: '1', kind: 'event', at: '2026-11-27T23:30:00Z', text: 'angelegt'},
    {id: '2', kind: 'message', at: '2026-11-28T08:00:00Z', text: 'Hallo'},
    {id: '3', kind: 'change', at: '2026-11-28T08:00:00Z', changes: [{field: 'status', from: 'new', to: 'done'}]},
    {id: '4', kind: 'message', at: '2026-11-29T10:00:00Z', text: 'Fertig'},
  ]

  it('groups by day, newest first, keeping the given order within the same moment', () => {
    expect(historyDays(entries, {timeZone: 'UTC'}).map(day => [day.day, day.entries.map(entry => entry.id)])).toEqual([
      ['2026-11-29', ['4']],
      ['2026-11-28', ['2', '3']],
      ['2026-11-27', ['1']],
    ])
  })

  it('forms the days in the time zone given and sorts oldest first on request', () => {
    expect(historyDays(entries, {timeZone: 'Europe/Berlin', order: 'oldest'}).map(day => [day.day, day.entries.map(entry => entry.id)])).toEqual([
      ['2026-11-28', ['1', '2', '3']],
      ['2026-11-29', ['4']],
    ])
  })
})

describe('recordSectionLayout with areas', () => {
  const areaList = (count: number, tabs: Record<number, string> = {}): RecordArea[] =>
    Array.from({length: count}, (_, index) => ({id: `a${index + 1}`, title: `Bereich ${index + 1}`, tab: tabs[index + 1]}))
  const inAreas = (count: number, areaCount: number): RecordSection[] =>
    sections(count).map((section, index) => ({...section, area: `a${(index % areaCount) + 1}`}))

  it('counts the areas against the threshold, not the sections', () => {
    expect(recordSectionLayout(inAreas(13, 4), RECORD_TAB_THRESHOLD, areaList(4))).toEqual({kind: 'stack'})
    expect(recordSectionLayout(inAreas(8, 7), RECORD_TAB_THRESHOLD, areaList(7))).toEqual({kind: 'stack'})
    expect(recordSectionLayout(inAreas(8, 8), RECORD_TAB_THRESHOLD, areaList(8)).kind).toBe('tabs')
  })

  it('forms a tab from the areas that share a tab label and holds all their sections', () => {
    const layout = recordSectionLayout(inAreas(9, 8), RECORD_TAB_THRESHOLD, areaList(8, {2: 'Daten', 5: 'Daten'}))
    expect(layout.kind === 'tabs' && layout.tabs.map(tab => [tab.id, tab.label, tab.areaIds, tab.sectionIds])).toEqual([
      ['a1', 'Bereich 1', ['a1'], ['s1', 's9']],
      ['a2', 'Daten', ['a2', 'a5'], ['s2', 's5']],
      ['a3', 'Bereich 3', ['a3'], ['s3']],
      ['a4', 'Bereich 4', ['a4'], ['s4']],
      ['a6', 'Bereich 6', ['a6'], ['s6']],
      ['a7', 'Bereich 7', ['a7'], ['s7']],
      ['a8', 'Bereich 8', ['a8'], ['s8']],
    ])
  })

  it('ignores the tab label of a section', () => {
    const own = inAreas(2, 2).map(section => ({...section, tab: 'Ignored'}))
    expect(recordSectionLayout(own, 2, areaList(2)).kind === 'tabs' && (recordSectionLayout(own, 2, areaList(2)) as {tabs: {label: string}[]}).tabs.map(tab => tab.label)).toEqual(['Bereich 1', 'Bereich 2'])
  })

  it('throws for a section without a known area, a duplicate area and a column beyond the area', () => {
    expect(() => recordSectionLayout(sections(1), 8, areaList(1))).toThrow('names no area')
    expect(() => recordSectionLayout([{...sections(1)[0], area: 'x'}], 8, areaList(1))).toThrow('names no area')
    expect(() => recordSectionLayout(inAreas(1, 1), 8, [...areaList(1), ...areaList(1)])).toThrow('Duplicate area id')
    expect(() => recordSectionLayout([{...sections(1)[0], area: 'a1', column: 3}], 8, [{id: 'a1', title: 'A', columns: 2}])).toThrow('column 3')
  })

  it('finds a field placed in a footer and skips separators', () => {
    const list: RecordSection[] = [{id: 's1', title: 'S', fields: ['a', SEPARATOR, 'b'], footer: ['tags']}]
    expect(sectionOfField(list, 'tags')).toBe('s1')
    expect(fieldOrderOfSections(list)).toEqual(['a', 'b', 'tags'])
  })
})
