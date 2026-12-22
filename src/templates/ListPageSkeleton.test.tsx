import {readFileSync} from 'node:fs'
import path from 'node:path'
import {describe, expect, it} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {ListPageSkeleton} from './ListPageSkeleton'

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe('ListPageSkeleton', () => {
  it('shows the page header as a page does, the zones of a list page as placeholders and a status for them', () => {
    render(<ListPageSkeleton title="Requests" description="All open requests" views={3} />)
    expect(screen.getByRole('heading', {level: 1, name: 'Requests'})).toBeInTheDocument()
    expect(screen.getByText('All open requests')).toBeInTheDocument()
    expect(slot('view-tabs')!.children).toHaveLength(3)
    for (const name of ['view-tabs', 'toolbar', 'content', 'list-footer']) expect(slot(name)).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Loading the list')
  })

  it('leaves the view tabs out by default and the footer on request', () => {
    render(<ListPageSkeleton title="Requests" footer={false} />)
    expect(slot('view-tabs')).toBeNull()
    expect(slot('list-footer')).toBeNull()
    expect(slot('toolbar')).not.toBeNull()
  })

  it('shows a table with a header row and the rows it is given, and cards below md', () => {
    render(<ListPageSkeleton title="Requests" rows={3} columns={4} />)
    const content = slot('content')!
    expect(slot('list-page-skeleton')).toHaveAttribute('data-view-type', 'table')
    const table = content.firstElementChild!
    expect(table.children).toHaveLength(4)
    expect(table.children[1]!.children).toHaveLength(4)
    expect(content.querySelectorAll('[data-slot="card"]').length).toBe(3)
  })

  it.each([
    ['list', 5, '.min-h-row'],
    ['tiles', 4, '[data-slot="tile"]'],
    ['flow', 7, '.rounded-full'],
  ] as const)('shows the loading state of the view type %s', (viewType, rows, selector) => {
    render(<ListPageSkeleton title="Requests" viewType={viewType} rows={rows} />)
    expect(slot('content')!.querySelectorAll(selector)).toHaveLength(rows)
  })

  it('fills its container as a list page does, and grows with layout flow', () => {
    const {unmount} = render(<ListPageSkeleton title="Requests" />)
    expect(slot('list-page-frame')).not.toBeNull()
    expect(slot('content')!.className).toContain('md:flex-1')
    unmount()
    render(<ListPageSkeleton title="Requests" layout="flow" />)
    expect(slot('list-page-frame')).toBeNull()
    expect(slot('content')!.className).not.toContain('md:flex-1')
  })

  it('says it is loading in the language of the app', () => {
    render(
      <UiI18nProvider {...de}>
        <ListPageSkeleton title="Anfragen" />
      </UiI18nProvider>,
    )
    expect(within(slot('list-page-skeleton')!).getByRole('status')).toHaveTextContent('Liste lädt')
  })

  it('stands a facet column beside the page and a tile of its own form in the grid', () => {
    render(<ListPageSkeleton title="Documents" viewType="tiles" rows={2} tile={<div data-testid="own-tile" />} facets="panel" />)
    expect(screen.getAllByTestId('own-tile')).toHaveLength(2)
    const column = slot('facet-column')
    expect(column).toHaveAttribute('data-surface', 'panel')
    expect(column?.querySelectorAll('[data-slot="facet-section-skeleton"]')).toHaveLength(3)
    expect(column?.parentElement).toHaveAttribute('aria-hidden', 'true')
  })

  it('is no client module of its own, so a server component such as loading.tsx renders it', () => {
    const source = readFileSync(path.resolve(process.cwd(), 'src/templates/ListPageSkeleton.tsx'), 'utf8')
    expect(source).not.toMatch(/^\s*['"]use client['"]/m)
    expect(source).not.toMatch(/\buse[A-Z]\w*\(/)
  })
})
