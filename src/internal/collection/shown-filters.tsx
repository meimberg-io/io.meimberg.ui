'use client'

// Which pinned filters stand visible in a toolbar of the collection. The
// toolbar reports the fields whose control or chips it shows; the filter row
// leaves out what is visible there already. Without a toolbar nothing is
// reported, and the filter row shows every condition.
//
// A toolbar also says that it shows the set conditions itself, in the secondary
// area of its card (E-12); a `FilterRow` of the collection then renders nothing,
// so no condition stands twice.

import {createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode} from 'react'

interface ShownFilters {
  fields: ReadonlySet<string>
  report: (fields: readonly string[]) => void
  /** Whether a toolbar shows the set conditions in its own secondary area. */
  conditionsInToolbar: boolean
  /** A toolbar that shows them reports `1` when it mounts and `-1` when it unmounts. */
  reportConditions: (delta: 1 | -1) => void
}

const NONE: ReadonlySet<string> = new Set()

const ShownFiltersContext = createContext<ShownFilters | null>(null)

export function ShownFiltersProvider({children}: {children: ReactNode}) {
  const [fields, setFields] = useState<ReadonlySet<string>>(NONE)
  const report = useCallback((next: readonly string[]) => {
    setFields(current => (current.size === next.length && next.every(id => current.has(id)) ? current : new Set(next)))
  }, [])
  const [toolbars, setToolbars] = useState(0)
  const reportConditions = useCallback((delta: 1 | -1) => setToolbars(current => current + delta), [])
  const value = useMemo(() => ({fields, report, conditionsInToolbar: toolbars > 0, reportConditions}), [fields, report, toolbars, reportConditions])
  return <ShownFiltersContext.Provider value={value}>{children}</ShownFiltersContext.Provider>
}

/** The fields whose pinned filter stands visible in a toolbar. */
export function useShownFilterFields(): ReadonlySet<string> {
  return useContext(ShownFiltersContext)?.fields ?? NONE
}

/** Reports the fields whose pinned filter the calling toolbar shows; nothing once it unmounts. */
export function useReportShownFilterFields(fields: readonly string[]): void {
  const report = useContext(ShownFiltersContext)?.report
  const key = fields.join('\n')
  useLayoutEffect(() => {
    if (report === undefined) return
    report(key === '' ? [] : key.split('\n'))
    return () => report([])
  }, [report, key])
}

/** Whether a toolbar of the collection shows the set conditions in its own secondary area. */
export function useConditionsInToolbar(): boolean {
  return useContext(ShownFiltersContext)?.conditionsInToolbar ?? false
}

/** Says that the calling toolbar shows the set conditions itself; undone once it unmounts. */
export function useReportConditionsInToolbar(): void {
  const report = useContext(ShownFiltersContext)?.reportConditions
  useLayoutEffect(() => {
    if (report === undefined) return
    report(1)
    return () => report(-1)
  }, [report])
}

const InToolbarContext = createContext(false)

/** Marks what renders inside a toolbar's card, synchronously, so the first render of the server and the client agree. */
export function InToolbar({children}: {children: ReactNode}) {
  return <InToolbarContext.Provider value>{children}</InToolbarContext.Provider>
}

/** Whether the caller renders inside a toolbar, whose secondary area shows the chosen tags. */
export function useInToolbar(): boolean {
  return useContext(InToolbarContext)
}
