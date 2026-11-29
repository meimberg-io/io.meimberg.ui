import {afterEach, describe, expect, it, vi} from 'vitest'
import {hasActiveLeaveGuard, isLeavingClick, registerLeaveGuard, requestLeave, type LeaveClick} from './leave-guard'

const cleanups: Array<() => void> = []

function guard(active: boolean, answer: boolean) {
  const confirm = vi.fn(async () => answer)
  cleanups.push(registerLeaveGuard({active: () => active, confirm}))
  return confirm
}

afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()?.()
})

describe('leave guards', () => {
  it('lets the user leave at once without an active guard', async () => {
    const idle = guard(false, false)
    expect(hasActiveLeaveGuard()).toBe(false)
    expect(await requestLeave()).toBe(true)
    expect(idle).not.toHaveBeenCalled()
  })

  it('asks the latest active guard first and stops at the first that keeps the user', async () => {
    const first = guard(true, true)
    const second = guard(true, false)
    expect(hasActiveLeaveGuard()).toBe(true)
    expect(await requestLeave()).toBe(false)
    expect(second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })

  it('leaves once every active guard agrees', async () => {
    const first = guard(true, true)
    const second = guard(true, true)
    expect(await requestLeave()).toBe(true)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('forgets a guard once it is removed', async () => {
    const remove = registerLeaveGuard({active: () => true, confirm: async () => false})
    remove()
    expect(await requestLeave()).toBe(true)
  })
})

describe('isLeavingClick', () => {
  const click: LeaveClick = {button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false}
  const link = (href: string, target = '', hasDownload = false) => ({href, target, hasDownload})
  const current = 'https://app.test/tickets/42?tab=history'

  it('asks for a plain click to another page of the app', () => {
    expect(isLeavingClick(click, link('https://app.test/tickets'), current)).toBe(true)
    expect(isLeavingClick(click, link('https://app.test/tickets/42?tab=files'), current)).toBe(true)
    expect(isLeavingClick(click, link('https://app.test/tickets/42', '_self'), current)).toBe(true)
  })

  it('does not ask for a jump within the page, a new tab, a download or another origin', () => {
    expect(isLeavingClick(click, link('https://app.test/tickets/42?tab=history#files'), current)).toBe(false)
    expect(isLeavingClick({...click, metaKey: true}, link('https://app.test/tickets'), current)).toBe(false)
    expect(isLeavingClick({...click, button: 1}, link('https://app.test/tickets'), current)).toBe(false)
    expect(isLeavingClick(click, link('https://app.test/tickets', '_blank'), current)).toBe(false)
    expect(isLeavingClick(click, link('https://app.test/files/1.pdf', '', true), current)).toBe(false)
    expect(isLeavingClick(click, link('https://other.test/'), current)).toBe(false)
    expect(isLeavingClick({...click, defaultPrevented: true}, link('https://app.test/tickets'), current)).toBe(false)
    expect(isLeavingClick(click, link('not a url'), current)).toBe(false)
  })
})
