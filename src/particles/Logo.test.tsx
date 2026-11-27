import {createRef} from 'react'
import {describe, expect, it} from 'vitest'
import {renderWithUi} from '../testing'
import {Logo, LOGO_MARK} from './Logo'

const Glyph = () => <svg data-testid="glyph" viewBox="0 0 8 8" />

describe('Logo particle', () => {
  it('renders mark and wordmark', () => {
    const {getByTestId, getByText} = renderWithUi(<Logo mark={<Glyph />} wordmark="Acme" />)
    expect(getByTestId('glyph')).toBeTruthy()
    expect(getByText('Acme')).not.toHaveClass('sr-only')
  })

  it('maps size to the mark box', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const {getByTestId, unmount} = renderWithUi(<Logo mark={<Glyph />} size={size} />)
      expect(getByTestId('glyph').parentElement).toHaveClass(LOGO_MARK[size])
      unmount()
    }
    expect(LOGO_MARK).toEqual({sm: 'size-6', md: 'size-8', lg: 'size-10'})
  })

  it('keeps a string wordmark for screen readers when collapsed', () => {
    const {getByText} = renderWithUi(<Logo mark={<Glyph />} wordmark="Acme" collapsed />)
    expect(getByText('Acme')).toHaveClass('sr-only')
  })

  it('drops a non-string wordmark when collapsed', () => {
    const {queryByTestId} = renderWithUi(<Logo mark={<Glyph />} wordmark={<b data-testid="wm">Acme</b>} collapsed />)
    expect(queryByTestId('wm')).toBeNull()
  })

  it('names the mark with `label` when there is no wordmark', () => {
    const {getByRole} = renderWithUi(<Logo mark={<Glyph />} label="Acme" />)
    expect(getByRole('img', {name: 'Acme'})).toBeTruthy()
  })

  it('merges className, forwards ref and sets data-slot', () => {
    const ref = createRef<HTMLDivElement>()
    const {getByTestId} = renderWithUi(<Logo ref={ref} mark={<Glyph />} className="mt-2" data-testid="l" />)
    const el = getByTestId('l')
    expect(el).toHaveClass('mt-2')
    expect(el).toHaveAttribute('data-slot', 'logo')
    expect(ref.current).toBe(el)
  })
})
