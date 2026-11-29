import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithUi } from '../testing'
import { RouteErrorState } from './route-error-state'

describe('RouteErrorState', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    // Component logs the error via console.error in a useEffect by design;
    // silence it in tests so the suite output stays clean.
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    errorSpy.mockRestore()
  })

  it('renders the default title and description', () => {
    renderWithUi(
      <RouteErrorState error={new Error('boom')} reset={vi.fn()} />,
    )
    expect(screen.getByRole('heading', { name: /Something went wrong/ })).toBeInTheDocument()
    expect(screen.getByText(/The page could not be loaded/)).toBeInTheDocument()
    expect(errorSpy).toHaveBeenCalledWith(expect.any(Error))
  })

  it('calls reset when the action button is clicked', async () => {
    const reset = vi.fn()
    renderWithUi(
      <RouteErrorState error={new Error('boom')} reset={reset} />,
    )
    await userEvent.click(screen.getByRole('button', { name: /Try again/ }))
    expect(reset).toHaveBeenCalledOnce()
  })

  it('overrides labels via the labels prop', () => {
    renderWithUi(
      <RouteErrorState error={new Error('boom')} reset={vi.fn()} labels={{ title: 'Oops', retry: 'Reload' }} />,
    )
    expect(screen.getByRole('heading', { name: 'Oops' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })

  it('merges className on the root', () => {
    renderWithUi(
      <RouteErrorState error={new Error('boom')} reset={vi.fn()} className='py-8' />,
    )
    const root = screen.getByRole('heading').parentElement!
    expect(root.className).toContain('py-8')
    expect(root.className).not.toContain('py-16')
  })

  it('stands alone as a single card outside the frame', async () => {
    const reset = vi.fn()
    renderWithUi(<RouteErrorState error={new Error('boom')} reset={reset} standalone />)
    expect(screen.getByRole('main')).toHaveAttribute('data-slot', 'route-error-state')
    expect(screen.getByRole('heading', { level: 1, name: /Something went wrong/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Try again/ }))
    expect(reset).toHaveBeenCalledOnce()
  })
})
