import {afterEach, describe, expect, it, vi} from 'vitest'
import {act} from '@testing-library/react'
import type {ReactElement} from 'react'
import {hydrateRoot} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import {StoryCollection} from '../organisms/collection-story-data'
import {DataTable} from '../organisms/DataTable'
import {Toolbar} from '../organisms/Toolbar'
import {getWorkOrderId, makeWorkOrders, workOrderFields} from './data-table/story-data'

function screenWidth(narrow: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    query => ({media: query, matches: narrow, addEventListener: () => {}, removeEventListener: () => {}}) as unknown as MediaQueryList,
  )
}

/** Hydrates the server HTML of `element`; `before` is what `pick` found in the server HTML. */
async function hydrate(element: ReactElement, pick: (container: HTMLElement) => Element | null) {
  const html = renderToString(element)
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.appendChild(container)
  const recoverable = vi.fn()
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  const before = pick(container)
  let root: ReturnType<typeof hydrateRoot>
  await act(async () => {
    root = hydrateRoot(container, element, {onRecoverableError: recoverable})
  })
  return {
    container,
    before,
    recoverable,
    errors,
    async unmount() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

const rows = makeWorkOrders(3)
const table = <DataTable fields={workOrderFields} rows={rows} getRowId={getWorkOrderId} aria-label="Orders" className="md:flex" />

afterEach(() => {
  vi.restoreAllMocks()
})

describe('narrow and wide form by the width of the screen', () => {
  it('server-renders both forms of the table, each hidden by CSS outside its widths', () => {
    const html = renderToString(table)
    const container = document.createElement('div')
    container.innerHTML = html
    const forms = container.querySelectorAll<HTMLElement>('[data-slot="data-table"]')
    expect(forms).toHaveLength(2)
    const [cards, wide] = [...forms]
    expect(cards!.querySelector('table')).toBeNull()
    expect(cards!.className.split(' ')).toContain('md:hidden!')
    expect(wide!.querySelector('table')).not.toBeNull()
    expect(wide!.className.split(' ')).toEqual(expect.arrayContaining(['max-md:hidden!', 'md:flex']))
  })

  it('keeps the table it hydrated on a wide screen and drops the cards', async () => {
    screenWidth(false)
    const view = await hydrate(table, container => container.querySelector('table'))
    expect(view.container.querySelectorAll('[data-slot="data-table"]')).toHaveLength(1)
    expect(view.container.querySelector('table')).toBe(view.before)
    expect(view.container.querySelector('[data-slot="data-table"]')!.className.split(' ')).not.toContain('max-md:hidden!')
    expect(view.recoverable).not.toHaveBeenCalled()
    expect(view.errors).not.toHaveBeenCalled()
    await view.unmount()
  })

  it('keeps the cards it hydrated on a narrow screen and drops the table', async () => {
    screenWidth(true)
    const view = await hydrate(table, container => container.querySelector('[data-slot="data-table"]'))
    expect(view.container.querySelectorAll('[data-slot="data-table"]')).toHaveLength(1)
    expect(view.container.querySelector('table')).toBeNull()
    expect(view.container.querySelector('[data-slot="data-table"]')).toBe(view.before)
    expect(view.recoverable).not.toHaveBeenCalled()
    expect(view.errors).not.toHaveBeenCalled()
    await view.unmount()
  })

  it('renders one form at once on the client', async () => {
    screenWidth(true)
    const container = document.createElement('div')
    document.body.appendChild(container)
    const {createRoot} = await import('react-dom/client')
    const root = createRoot(container)
    await act(async () => root.render(table))
    expect(container.querySelectorAll('[data-slot="data-table"]')).toHaveLength(1)
    expect(container.querySelector('table')).toBeNull()
    await act(async () => root.unmount())
    container.remove()
  })

  it('server-renders both forms of the toolbar and hydrates to the narrow one on a phone', async () => {
    const toolbar = (
      <StoryCollection>
        <Toolbar aria-label="Requests" />
      </StoryCollection>
    )
    const container = document.createElement('div')
    container.innerHTML = renderToString(toolbar)
    const forms = [...container.querySelectorAll<HTMLElement>('[data-slot="toolbar"]')]
    expect(forms).toHaveLength(2)
    expect(forms[0]!.className.split(' ')).toContain('md:hidden!')
    expect(forms[1]!.className.split(' ')).toContain('max-md:hidden!')

    screenWidth(true)
    const view = await hydrate(toolbar, container => container.querySelector('[data-slot="toolbar"]'))
    const shown = view.container.querySelectorAll<HTMLElement>('[data-slot="toolbar"]')
    expect(shown).toHaveLength(1)
    expect(shown[0]).toBe(view.before)
    expect(shown[0]!.className.split(' ')).not.toContain('md:hidden!')
    expect(view.recoverable).not.toHaveBeenCalled()
    expect(view.errors).not.toHaveBeenCalled()
    await view.unmount()
  })
})
