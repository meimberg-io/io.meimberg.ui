'use client'

// Which pinned filters stand visible in a toolbar of the collection. The
// toolbar reports the fields whose control or chips it shows; the filter row
// leaves out what is visible there already. Without a toolbar nothing is
// reported, and the filter row shows every condition.

import {createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode} from 'react'

interface ShownFilters {
  fields: ReadonlySet<string>
  report: (fields: readonly string[]) => void
}

const NONE: ReadonlySet<string> = new Set()

const ShownFiltersContext = createContext<ShownFilters | null>(null)

export function ShownFiltersProvider({children}: {children: ReactNode}) {
  const [fields, setFields] = useState<ReadonlySet<string>>(NONE)
  const report = useCallback((next: readonly string[]) => {
    setFields(current => (current.size === next.length && next.every(id => current.has(id)) ? current : new Set(next)))
  }, [])
  const value = useMemo(() => ({fields, report}), [fields, report])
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
