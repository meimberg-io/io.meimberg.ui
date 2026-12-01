// The frame hydrates server HTML while the RSC payload still streams in: what an app passes into it may arrive as a
// lazy reference that resolves in the middle of hydration, and streamed Suspense boundaries below it may still be
// dehydrated.

import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, startTransition, Suspense, use, type ReactNode} from 'react'
import {hydrateRoot, type Root} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import {UiProviders} from '../providers'
import {AppShell} from './AppShell'
import {SubNavLayout} from './SubNavLayout'

const never = new Promise<string>(() => {})

/** The roots a test hydrated. Unmounted after it, so React's scheduler has no work left once the environment is gone. */
const roots: Root[] = []

function unmountRoots() {
  act(() => {
    for (const root of roots.splice(0)) root.unmount()
  })
}

function Streamed({value}: {value: Promise<string> | string}) {
  return <p>{typeof value === 'string' ? value : use(value)}</p>
}

function Page({value}: {value: Promise<string> | string}): ReactNode {
  return (
    <UiProviders>
      <AppShell sidebar={null}>
        <Suspense fallback={<p>loading</p>}>
          <Streamed value={value} />
        </Suspense>
      </AppShell>
    </UiProviders>
  )
}

/**
 * A node as React's RSC client hands out a row that has not arrived yet: a lazy reference to a chunk that carries
 * its status. The chunk arrives in the microtask after React first reads it, that is while React yields during
 * hydration, so React replays the fiber that suspended on it.
 */
function deferredRow(node: ReactNode): ReactNode {
  interface Chunk {
    status: 'pending' | 'fulfilled'
    listeners: (() => void)[]
    then: (onFulfilled: () => void) => void
  }
  const chunk: Chunk = {
    status: 'pending',
    listeners: [],
    then(onFulfilled) {
      if (this.status === 'fulfilled') onFulfilled()
      else this.listeners.push(onFulfilled)
    },
  }
  return {
    $$typeof: Symbol.for('react.lazy'),
    _payload: chunk,
    _init: (pending: Chunk) => {
      if (pending.status === 'fulfilled') return node
      queueMicrotask(() => {
        pending.status = 'fulfilled'
        for (const listener of pending.listeners) listener()
      })
      throw pending
    },
  } as unknown as ReactNode
}

/** Hydrates `client` over the server HTML of `server` as Next does, in a transition, and collects hydration errors. */
async function hydrate(server: ReactNode, client: ReactNode) {
  const container = document.createElement('div')
  container.innerHTML = renderToString(server)
  document.body.append(container)
  const errors: string[] = []
  startTransition(() => {
    roots.push(hydrateRoot(container, client, {onRecoverableError: error => errors.push(String(error).slice(0, 120))}))
  })
  await new Promise(resolve => setTimeout(resolve, 50))
  return {container, errors}
}

const content = (value: Promise<string> | string) => (
  <Suspense fallback={<p>loading</p>}>
    <Streamed value={value} />
  </Suspense>
)

describe('AppShell hydration', () => {
  afterEach(() => {
    unmountRoots()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('keeps a dehydrated Suspense boundary of the server while the main area turns out to scroll', async () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(<Page value="from the server" />)
    document.body.append(container)
    const serverParagraph = container.querySelector('main p')
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(2000)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(700)
    const recoverable = vi.fn()

    // The client still waits for the data, so the boundary stays dehydrated.
    await act(async () => {
      roots.push(hydrateRoot(container, <Page value={never} />, {onRecoverableError: recoverable}))
    })

    expect(recoverable).not.toHaveBeenCalled()
    expect(container.querySelector('main p')).toBe(serverParagraph)
    expect(container.querySelector('main')).toHaveAttribute('tabindex', '0')
  })

  it('hydrates slots whose RSC rows arrive while it hydrates', async () => {
    const frame = (slot: (node: ReactNode) => ReactNode, value: Promise<string> | string) => (
      <UiProviders>
        <AppShell
          sidebar={slot(<nav>sidebar</nav>)}
          headerStart={slot(<span>start</span>)}
        >
          {slot(content(value))}
        </AppShell>
      </UiProviders>
    )

    const {container, errors} = await hydrate(frame(node => node, 'from the server'), frame(deferredRow, never))

    expect(errors).toEqual([])
    expect(container.querySelector('main p')).toHaveTextContent('from the server')
  })
})

describe('SubNavLayout hydration', () => {
  afterEach(() => {
    unmountRoots()
    document.body.innerHTML = ''
  })

  it('hydrates content whose RSC row arrives while it hydrates', async () => {
    const layout = (children: ReactNode) => (
      <UiProviders>
        <SubNavLayout items={[{label: 'Profile', href: '/settings/profile'}]} currentPath="/settings/profile">
          {children}
        </SubNavLayout>
      </UiProviders>
    )

    const {errors} = await hydrate(layout(content('from the server')), layout(deferredRow(content(never))))

    expect(errors).toEqual([])
  })
})
