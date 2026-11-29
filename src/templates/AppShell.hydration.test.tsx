// The frame hydrates server HTML whose streamed Suspense boundaries may still be dehydrated: nothing in the frame
// may update React state while they are, or React renders them on the client and drops the server HTML.

import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, Suspense, use, type ReactNode} from 'react'
import {hydrateRoot} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import {UiProviders} from '../providers'
import {AppShell} from './AppShell'

const never = new Promise<string>(() => {})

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

describe('AppShell hydration', () => {
  afterEach(() => {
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
      hydrateRoot(container, <Page value={never} />, {onRecoverableError: recoverable})
    })

    expect(recoverable).not.toHaveBeenCalled()
    expect(container.querySelector('main p')).toBe(serverParagraph)
    expect(container.querySelector('main')).toHaveAttribute('tabindex', '0')
  })
})
