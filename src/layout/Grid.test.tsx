import {createRef} from 'react'
import {describe, expect, it} from 'vitest'
import {renderWithUi} from '../testing'
import {Grid, GRID_COLUMNS, GRID_COLUMNS_AT} from './Grid'
import {STACK_GAP} from './Stack'

describe('Grid particle', () => {
  it('renders a grid div with gap md by default', () => {
    const {getByTestId} = renderWithUi(<Grid data-testid="g" />)
    const el = getByTestId('g')
    expect(el.tagName).toBe('DIV')
    expect(el).toHaveClass('grid', STACK_GAP.md)
  })

  it('honours `as`', () => {
    const {getByTestId} = renderWithUi(<Grid as="ul" data-testid="g" />)
    expect(getByTestId('g').tagName).toBe('UL')
  })

  it('maps every column count', () => {
    for (const columns of [1, 2, 3, 4, 5, 6, 12] as const) {
      const {getByTestId, unmount} = renderWithUi(<Grid columns={columns} data-testid="g" />)
      expect(getByTestId('g')).toHaveClass(GRID_COLUMNS[columns])
      unmount()
    }
  })

  it('maps gap', () => {
    const {getByTestId} = renderWithUi(<Grid gap="xl" data-testid="g" />)
    expect(getByTestId('g')).toHaveClass(STACK_GAP.xl)
  })

  it('keeps columns at minItemWidth from lg on when it does not stretch, and lets them share the width below', () => {
    const {getByTestId} = renderWithUi(<Grid minItemWidth="16rem" stretch={false} data-testid="g" />)
    const el = getByTestId('g')
    expect(el.style.getPropertyValue('--grid-item')).toBe('16rem')
    expect(el.style.gridTemplateColumns).toBe('')
    expect(el.className).toContain('grid-cols-[repeat(auto-fill,minmax(min(var(--grid-item),100%),1fr))]')
    expect(el.className).toContain('lg:grid-cols-[repeat(auto-fill,min(var(--grid-item),100%))]')
    expect(el.className).not.toContain('justify-between')
  })

  it('sets auto-fill columns inline for minItemWidth and adds no column class', () => {
    const {getByTestId} = renderWithUi(<Grid minItemWidth="12rem" data-testid="g" />)
    const el = getByTestId('g')
    expect(el.style.gridTemplateColumns).toBe('repeat(auto-fill, minmax(min(12rem, 100%), 1fr))')
    expect(el.className).not.toContain('grid-cols')
  })

  it('lets the items fill the row with fill auto-fit', () => {
    const {getByTestId} = renderWithUi(<Grid minItemWidth="9.5rem" fill="auto-fit" data-testid="g" />)
    expect(getByTestId('g').style.gridTemplateColumns).toBe('repeat(auto-fit, minmax(min(9.5rem, 100%), 1fr))')
  })

  it('maps its column table to literal class names', () => {
    expect(GRID_COLUMNS).toEqual({
      1: 'grid-cols-1',
      2: 'grid-cols-2',
      3: 'grid-cols-3',
      4: 'grid-cols-4',
      5: 'grid-cols-5',
      6: 'grid-cols-6',
      12: 'grid-cols-12',
    })
  })

  it('maps a column count per breakpoint', () => {
    const {getByTestId} = renderWithUi(<Grid columns={{base: 2, md: 3, lg: 4}} data-testid="g" />)
    const el = getByTestId('g')
    expect(el).toHaveClass('grid-cols-2', 'md:grid-cols-3', 'lg:grid-cols-4')
    expect(el.className).not.toContain('sm:grid-cols')
    expect(el.className).not.toContain('xl:grid-cols')
  })

  it('takes up to six columns per breakpoint, five included', () => {
    const {getByTestId} = renderWithUi(<Grid columns={{base: 2, md: 3, lg: 5, xl: 6}} data-testid="g" />)
    expect(getByTestId('g')).toHaveClass('grid-cols-2', 'md:grid-cols-3', 'lg:grid-cols-5', 'xl:grid-cols-6')
  })

  it('adds no base class when only larger breakpoints are set', () => {
    const {getByTestId} = renderWithUi(<Grid columns={{sm: 2, xl: 6}} data-testid="g" />)
    expect(getByTestId('g').className.split(' ').filter(name => name.includes('grid-cols'))).toEqual(['sm:grid-cols-2', 'xl:grid-cols-6'])
  })

  it('holds a literal class for every breakpoint and column count', () => {
    for (const breakpoint of ['sm', 'md', 'lg', 'xl'] as const) {
      for (const columns of [1, 2, 3, 4, 5, 6, 12] as const) {
        expect(GRID_COLUMNS_AT[breakpoint][columns]).toBe(`${breakpoint}:grid-cols-${columns}`)
      }
    }
    expect(GRID_COLUMNS_AT.base).toBe(GRID_COLUMNS)
  })

  it('merges className, forwards ref and sets data-slot', () => {
    const ref = createRef<HTMLElement>()
    const {getByTestId} = renderWithUi(<Grid ref={ref} className="p-2" data-testid="g" />)
    const el = getByTestId('g')
    expect(el).toHaveClass('p-2')
    expect(el).toHaveAttribute('data-slot', 'grid')
    expect(ref.current).toBe(el)
  })
})
