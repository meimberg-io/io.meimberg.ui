import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {renderZone} from '../internal/collection/test-harness'
import {serviceRequestUserViews} from '../organisms/collection-story-data'
import {ViewTabs} from './ViewTabs'

const tab = (name: string | RegExp) => screen.getByRole('tab', {name})

describe('ViewTabs with the default view of the user', () => {
  it('offers "Default view" on the active tab of a shipped view, and reports the choice', async () => {
    const onUserDefaultViewChange = vi.fn()
    const {user} = renderZone(<ViewTabs />, {initialView: 'open', onUserDefaultViewChange})
    await user.click(tab(/^Open/))
    const item = await screen.findByRole('menuitemcheckbox', {name: 'Default view'})
    expect(item).toHaveAttribute('aria-checked', 'false')
    expect(screen.queryByRole('menuitem', {name: 'Rename'})).not.toBeInTheDocument()
    await user.click(item)
    expect(onUserDefaultViewChange).toHaveBeenCalledWith('open')
  })

  it('checks the item on the view that is the default', async () => {
    const {user} = renderZone(<ViewTabs />, {initialView: 'open', userDefaultView: 'open', onUserDefaultViewChange: vi.fn()})
    await user.click(tab(/^Open/))
    const item = await screen.findByRole('menuitemcheckbox', {name: 'Default view'})
    expect(item).toHaveAttribute('aria-checked', 'true')
    expect(item).toHaveAttribute('aria-disabled', 'true')
  })

  it('stands beside rename and delete on a view of the user, in German as "Als Standard"', async () => {
    const {user} = renderZone(<ViewTabs />, {
      initialUserViews: serviceRequestUserViews,
      initialView: 'view-urgent',
      onUserDefaultViewChange: vi.fn(),
      german: true,
    })
    await user.click(tab(/^Urgent and high/))
    expect(await screen.findByRole('menuitemcheckbox', {name: 'Als Standard'})).toBeInTheDocument()
    expect(screen.getByRole('menuitem', {name: 'Umbenennen'})).toBeInTheDocument()
  })

  it('keeps a shipped tab a plain tab without a place to store the default', () => {
    renderZone(<ViewTabs />, {initialView: 'open'})
    expect(tab(/^Open/)).not.toHaveAttribute('aria-haspopup')
  })
})
