import {describe, expect, it, vi} from 'vitest'
import {contextKeyOf, FieldOptionLoads, namesUnknownOption} from './field-option-loads'

const NORTH = [{value: 'q1', label: 'Queue north'}]

describe('FieldOptionLoads', () => {
  it('loads once per name and context and shares the load', async () => {
    const loads = new FieldOptionLoads()
    const run = vi.fn(async () => NORTH)
    const key = contextKeyOf({account: 'north'})
    const [first, second] = await Promise.all([loads.load('queue', key, run), loads.load('queue', key, run)])
    expect(first).toEqual(NORTH)
    expect(second).toBe(first)
    await loads.load('queue', key, run)
    expect(run).toHaveBeenCalledTimes(1)
    expect(loads.stateOf('queue', key)).toEqual({status: 'ready', options: NORTH})
    expect(loads.stateOf('queue', contextKeyOf({account: 'south'})).status).toBe('idle')
  })

  it('reports loading, keeps a failure until asked again and then loads again', async () => {
    const loads = new FieldOptionLoads()
    const key = contextKeyOf({})
    const failing = loads.load('queue', key, async () => {
      throw new Error('down')
    })
    expect(loads.stateOf('queue', key).status).toBe('loading')
    await expect(failing).rejects.toThrow('down')
    expect(loads.stateOf('queue', key).status).toBe('error')
    const run = vi.fn(async () => NORTH)
    loads.preload('queue', key, run)
    expect(run).not.toHaveBeenCalled()
    await expect(loads.load('queue', key, run)).resolves.toEqual(NORTH)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('merges the options of every context, stable until a load settles, and tells its listeners', async () => {
    const loads = new FieldOptionLoads()
    const listener = vi.fn()
    loads.subscribe(listener)
    await loads.load('queue', 'a', async () => NORTH)
    await loads.load('queue', 'b', async () => [{value: 'q2', label: 'Queue south'}, {value: 'q1', label: 'Queue north, renamed'}])
    const merged = loads.loadedOf('queue')
    expect(merged.map(option => option.label)).toEqual(['Queue south', 'Queue north, renamed'])
    expect(loads.loadedOf('queue')).toBe(merged)
    expect(listener).toHaveBeenCalledTimes(4)
  })

  it('aborts the loads that run and forgets them, so they run again', async () => {
    const loads = new FieldOptionLoads()
    let signal: AbortSignal | undefined
    const pending = loads.load('queue', 'a', async received => {
      signal = received
      return new Promise<never>(() => {})
    })
    void pending
    loads.abort()
    expect(signal?.aborted).toBe(true)
    expect(loads.stateOf('queue', 'a').status).toBe('idle')
    const run = vi.fn(async (received: AbortSignal) => {
      expect(received.aborted).toBe(false)
      return NORTH
    })
    await loads.load('queue', 'a', run)
    expect(loads.stateOf('queue', 'a').status).toBe('ready')
  })
})

describe('namesUnknownOption', () => {
  it('tells a value, or an entry of a list, that no option names', () => {
    expect(namesUnknownOption(NORTH, 'q1')).toBe(false)
    expect(namesUnknownOption(NORTH, 'q9')).toBe(true)
    expect(namesUnknownOption(NORTH, ['q1', 'q9'])).toBe(true)
    expect(namesUnknownOption(NORTH, ['q1'])).toBe(false)
  })

  it('finds nothing unknown in an empty value', () => {
    expect(namesUnknownOption([], null)).toBe(false)
    expect(namesUnknownOption([], '')).toBe(false)
    expect(namesUnknownOption([], [])).toBe(false)
  })
})
