import {afterEach, describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import {Table, TableBody, TableCell, TableRow} from './table'

function renderTable() {
  render(
    <Table>
      <TableBody>
        <TableRow>
          <TableCell>Renew support contract</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  )
  return screen.getByRole('table').parentElement!
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Table', () => {
  it('lets the keyboard scroll a table wider than its frame', () => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(() => 600)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => 300)
    const frame = renderTable()
    expect(frame).toHaveAttribute('tabindex', '0')
    expect(frame.className).toContain('focus-visible:ring-2')
  })

  it('keeps a table that fits out of the tab order', () => {
    expect(renderTable()).not.toHaveAttribute('tabindex')
  })
})
