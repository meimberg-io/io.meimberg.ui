import {useState} from 'react'

/**
 * State that is controlled when `value` is given and held internally
 * otherwise. `onChange` is called in both cases.
 */
export function useControllable<T>(
  value: T | undefined,
  onChange: ((next: T) => void) | undefined,
  initial: T,
): [T, (next: T) => void] {
  const [internal, setInternal] = useState<T>(initial)
  const current = value !== undefined ? value : internal
  const set = (next: T) => {
    if (value === undefined) setInternal(next)
    onChange?.(next)
  }
  return [current, set]
}
