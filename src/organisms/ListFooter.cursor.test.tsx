import {describe, expect, it} from 'vitest'
import {screen} from '@testing-library/react'
import {renderZone} from '../internal/collection/test-harness'
import {ListFooter} from './ListFooter'

describe('ListFooter with cursor paging', () => {
  it('offers "Load more" while a next cursor exists and counts what is loaded', async () => {
    const {user, collection} = renderZone(<ListFooter />, {mode: 'server', views: [], nextCursor: 'c-40'})
    expect(screen.getByText('60 rows loaded')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', {name: 'Pages'})).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Load more'}))
    expect(collection().snapshot.after).toBe('c-40')
  })

  it('counts every row once the last ones are loaded', () => {
    const {collection} = renderZone(<ListFooter />, {mode: 'server', views: [], nextCursor: null, german: true})
    expect(screen.getByText('60 Zeilen')).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Weitere laden'})).not.toBeInTheDocument()
    expect(collection().startsAfter).toBeNull()
  })

  it('shows "Show from the start" when the rows start after a cursor', async () => {
    const {user, collection} = renderZone(<ListFooter />, {mode: 'server', views: [], nextCursor: null, initialAfter: 'c-20'})
    await user.click(screen.getByRole('button', {name: 'Show from the start'}))
    expect(collection().snapshot.after).toBeUndefined()
  })
})
