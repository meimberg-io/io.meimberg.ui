import {describe, expect, it} from 'vitest'
import {screen, within} from '@testing-library/react'
import {renderZone} from '../internal/collection/test-harness'
import {formatCurrency, formatDuration} from '../lib/format'
import {defineFields} from '../lib/fields'
import {serviceRequests, type ServiceRequest} from './collection-story-data'
import {ListFooter} from './ListFooter'

const sum = (rows: ServiceRequest[], key: 'estimate' | 'cost') => rows.reduce((total, row) => total + row[key], 0)
const count = (container: HTMLElement) => container.querySelector('[data-slot="count"]')?.textContent
const totals = () => within(screen.getByRole('list', {name: 'Totals'})).getAllByRole('listitem').map(item => item.textContent)

describe('ListFooter', () => {
  describe('row count', () => {
    it('counts the rows', () => {
      const {container} = renderZone(<ListFooter />)
      expect(count(container)).toBe('60 rows')
    })

    it('names both numbers when filters or the search reduce the rows', () => {
      const {container} = renderZone(<ListFooter />, {initialView: 'open'})
      expect(count(container)).toBe('48 of 60 rows')
    })

    it('uses the singular for one row', () => {
      const {container} = renderZone(<ListFooter />, {rows: serviceRequests.slice(0, 1)})
      expect(count(container)).toBe('1 row')
    })

    it('follows the state', async () => {
      const {container, collection} = renderZone(<ListFooter />)
      collection().setSearch('toner')
      const matching = serviceRequests.filter(row => row.title.toLowerCase().includes('toner')).length
      expect(await screen.findByText(`${matching} of 60 rows`)).toBeInTheDocument()
      expect(count(container)).toBe(`${matching} of 60 rows`)
    })
  })

  describe('aggregates', () => {
    it('sums the fields that declare an aggregate over the filtered rows', () => {
      renderZone(<ListFooter />, {initialView: 'open'})
      const open = serviceRequests.filter(row => row.status !== 'done')
      expect(totals()).toEqual([
        `Estimate (Sum)${formatDuration(sum(open, 'estimate'), {locale: 'en-US'})}`,
        `Cost (Sum)${formatCurrency(sum(open, 'cost'), {locale: 'en-US', currency: 'EUR'})}`,
      ])
    })

    it('leaves out the aggregate of a hidden column', () => {
      renderZone(<ListFooter />, {initialState: {columns: ['title', 'cost']}})
      expect(totals()).toEqual([`Cost (Sum)${formatCurrency(sum(serviceRequests, 'cost'), {locale: 'en-US', currency: 'EUR'})}`])
    })

    it('formats every kind of aggregate like its field', () => {
      const fields = defineFields<ServiceRequest>([
        {id: 'estimate', label: 'Estimate', type: 'duration', aggregate: 'average', display: 'decimal'},
        {id: 'cost', label: 'Cost', type: 'currency', currency: 'EUR', aggregate: 'max'},
        {id: 'requests', label: 'Requests', type: 'number', aggregate: 'count', value: () => 1},
        {id: 'weight', label: 'Weight', type: 'number', unit: 'kg', aggregate: 'min', value: row => row.estimate / 10},
        {id: 'title', label: 'Title', type: 'text'},
      ])
      renderZone(<ListFooter />, {fields, views: [], rows: serviceRequests.slice(0, 3)})
      expect(totals()).toEqual(['Estimate (Average)0.83', 'Cost (Maximum)€354.50', 'Requests (Count)3', 'Weight (Minimum)1.5 kg'])
    })

    it('can be switched off, and is left out when no field declares an aggregate', () => {
      const {unmount} = renderZone(<ListFooter showAggregates={false} />)
      expect(screen.queryByRole('list', {name: 'Totals'})).not.toBeInTheDocument()
      unmount()
      renderZone(<ListFooter />, {fields: defineFields<ServiceRequest>([{id: 'title', label: 'Title', type: 'text'}]), views: []})
      expect(screen.queryByRole('list', {name: 'Totals'})).not.toBeInTheDocument()
    })
  })

  describe('paging', () => {
    it('has no paging without a page size', () => {
      renderZone(<ListFooter />)
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    })

    it('pages through the rows', async () => {
      const {user, collection} = renderZone(<ListFooter pageSize={25} />)
      const paging = screen.getByRole('navigation', {name: 'Pages'})
      expect(within(paging).getByText('Page 1 of 3')).toBeInTheDocument()
      expect(within(paging).getByRole('button', {name: 'Previous page'})).toBeDisabled()

      await user.click(within(paging).getByRole('button', {name: 'Next page'}))
      expect(collection().snapshot.page).toBe(2)
      await user.click(within(paging).getByRole('button', {name: 'Next page'}))
      expect(collection().snapshot.page).toBe(3)
      expect(within(paging).getByText('Page 3 of 3')).toBeInTheDocument()
      expect(within(paging).getByRole('button', {name: 'Next page'})).toBeDisabled()

      await user.click(within(paging).getByRole('button', {name: 'Previous page'}))
      expect(collection().snapshot.page).toBe(2)
    })

    it('counts the pages of the filtered rows and shows one page for an empty list', async () => {
      const {collection} = renderZone(<ListFooter pageSize={25} />, {initialView: 'open'})
      expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
      collection().setSearch('no such request')
      expect(await screen.findByText('0 of 60 rows')).toBeInTheDocument()
      expect(screen.getByText('Page 1 of 1')).toBeInTheDocument()
    })
  })

  describe('server mode', () => {
    const server = {mode: 'server' as const, rows: serviceRequests.slice(0, 25), total: 1284}

    it('takes the count from the collection and the sums from the prop', () => {
      const {container} = renderZone(<ListFooter pageSize={25} totals={{estimate: 600, cost: 1500.5}} />, server)
      expect(count(container)).toBe('1,284 rows')
      expect(totals()).toEqual(['Estimate (Sum)10:00', 'Cost (Sum)€1,500.50'])
      expect(screen.getByText('Page 1 of 52')).toBeInTheDocument()
    })

    it('shows no sum the server did not send', () => {
      renderZone(<ListFooter totals={{cost: 12, estimate: null}} />, server)
      expect(totals()).toEqual(['Cost (Sum)€12.00'])
    })

    it('writes the page for the server to answer', async () => {
      const {user, collection} = renderZone(<ListFooter pageSize={25} />, {...server, initialPage: 51})
      await user.click(screen.getByRole('button', {name: 'Next page'}))
      expect(collection().snapshot.page).toBe(52)
      expect(screen.getByRole('button', {name: 'Next page'})).toBeDisabled()
    })
  })

  it('takes the German labels and number formats from the language package', () => {
    const {container} = renderZone(<ListFooter pageSize={25} />, {german: true, initialView: 'open'})
    expect(count(container)).toBe('48 von 60 Zeilen')
    expect(screen.getByRole('list', {name: 'Summen'})).toHaveTextContent('Cost (Summe)')
    expect(screen.getByRole('list', {name: 'Summen'})).toHaveTextContent('€')
    expect(within(screen.getByRole('navigation', {name: 'Seiten'})).getByText('Seite 1 von 2')).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Nächste Seite'})).toBeInTheDocument()
  })
})
