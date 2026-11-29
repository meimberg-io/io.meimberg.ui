// The options `loadOptionsFor` loaded, per field name and per context, for one
// form (or one input without a form): every input of a field, its chip and the
// form itself share one load per context, and the options stay once their
// input has gone, so a value reads by its label wherever it stands.
//
// A failed load is not kept as a result: the next request loads again. An
// aborted load leaves no trace.

import type {FieldDefinition, FieldOption} from '../lib/fields'
import type {FieldOptionsStatus} from '../lib/record-components'

interface LoadEntry {
  status: 'loading' | 'ready' | 'error'
  options: readonly FieldOption[]
  promise: Promise<readonly FieldOption[]> | null
}

const NO_OPTIONS: readonly FieldOption[] = []

/**
 * Whether a value of a `select` (one value) or `multiSelect` (a list) names a value none of `options` holds, so it
 * would read by its id. An empty value names none.
 */
export function namesUnknownOption(options: readonly FieldOption[], value: unknown): boolean {
  const values = Array.isArray(value) ? value : value === null || value === undefined || value === '' ? [] : [value]
  if (values.length === 0) return false
  const known = new Set(options.map(option => option.value))
  return values.some(entry => !known.has(String(entry)))
}

/** The key of a context: the same for contexts that read the same. */
export function contextKeyOf(context: Readonly<Record<string, unknown>>): string {
  return JSON.stringify(context)
}

export class FieldOptionLoads {
  private readonly entries = new Map<string, Map<string, LoadEntry>>()
  private readonly listeners = new Set<() => void>()
  private readonly merged = new Map<string, {version: number; options: readonly FieldOption[]}>()
  private controller = new AbortController()
  private version = 0

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Changes whenever a load starts or settles. */
  readonly snapshot = (): number => this.version

  /** The status and options of `name` for the context `key`. */
  stateOf(name: string, key: string): {status: FieldOptionsStatus; options: readonly FieldOption[]} {
    const entry = this.entries.get(name)?.get(key)
    return entry === undefined ? {status: 'idle', options: NO_OPTIONS} : {status: entry.status, options: entry.options}
  }

  /** Every option loaded for `name`, over all its contexts; a later one of a value wins. Stable between changes. */
  loadedOf(name: string): readonly FieldOption[] {
    const cached = this.merged.get(name)
    if (cached !== undefined && cached.version === this.version) return cached.options
    const byValue = new Map<string, FieldOption>()
    for (const entry of this.entries.get(name)?.values() ?? []) {
      for (const option of entry.options) {
        byValue.delete(option.value)
        byValue.set(option.value, option)
      }
    }
    const options = byValue.size === 0 ? NO_OPTIONS : [...byValue.values()]
    const same = cached !== undefined && cached.options.length === options.length && cached.options.every((option, index) => option === options[index])
    const result = same ? cached.options : options
    this.merged.set(name, {version: this.version, options: result})
    return result
  }

  /**
   * The options of `name` for the context `key`: the load that runs or ran for it, else a new one through `run`,
   * which receives the signal that aborts it. A load that failed runs again.
   */
  load(name: string, key: string, run: (signal: AbortSignal) => Promise<FieldOption[]>): Promise<readonly FieldOption[]> {
    let byKey = this.entries.get(name)
    const current = byKey?.get(key)
    if (current !== undefined && current.status === 'ready') return Promise.resolve(current.options)
    if (current !== undefined && current.promise !== null) return current.promise
    if (byKey === undefined) {
      byKey = new Map()
      this.entries.set(name, byKey)
    }
    const entry: LoadEntry = {status: 'loading', options: current?.options ?? NO_OPTIONS, promise: null}
    const signal = this.controller.signal
    const promise = (async () => run(signal))()
    entry.promise = promise.then(
      options => {
        if (this.entries.get(name)?.get(key) === entry) {
          entry.status = 'ready'
          entry.options = options
          entry.promise = null
          this.changed()
        }
        return options
      },
      (error: unknown) => {
        if (this.entries.get(name)?.get(key) === entry) {
          entry.status = 'error'
          entry.promise = null
          this.changed()
        }
        throw error
      },
    )
    byKey.set(key, entry)
    this.changed()
    return entry.promise
  }

  /**
   * Starts the load of `name` for `key` unless one ran for it, the failed ones included, so a load that keeps failing
   * is not asked again and again; its failure stands in `stateOf`, and an input asks again on opening or retry.
   */
  preload(name: string, key: string, run: (signal: AbortSignal) => Promise<FieldOption[]>): void {
    if (this.stateOf(name, key).status !== 'idle') return
    this.load(name, key, run).catch(() => {})
  }

  /** Aborts every load that runs and forgets it; what has loaded stays. */
  abort(): void {
    this.controller.abort()
    this.controller = new AbortController()
    let dropped = false
    for (const byKey of this.entries.values()) {
      for (const [key, entry] of byKey) {
        if (entry.status !== 'loading') continue
        byKey.delete(key)
        dropped = true
      }
    }
    if (dropped) this.changed()
  }

  private changed() {
    this.version += 1
    for (const listener of [...this.listeners]) listener()
  }
}

/** `field` with the options it created through `create` or loaded through `loadOptionsFor`, so its values read by their labels. */
export function withCreatedOptions<Row>(field: FieldDefinition<Row>, created: readonly FieldOption[]): FieldDefinition<Row> {
  if ((field.type !== 'multiSelect' && field.type !== 'select') || created.length === 0) return field
  const known = new Set(field.options.map(option => option.value))
  const extra = created.filter(option => !known.has(option.value))
  return extra.length === 0 ? field : {...field, options: [...field.options, ...extra]}
}
