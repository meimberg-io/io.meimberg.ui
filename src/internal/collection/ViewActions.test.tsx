import {describe, expect, it} from 'vitest'
import {screen, within} from '@testing-library/react'
import {serviceRequestUserViews} from '../../organisms/collection-story-data'
import {Toolbar} from '../../organisms/Toolbar'
import {renderZone} from './test-harness'
import {ViewActions} from './ViewActions'

const actions = () => screen.getByRole('group', {name: 'Changes to the view'})
const names = () => within(actions()).getAllByRole('button').map(button => button.getAttribute('aria-label'))

describe('ViewActions', () => {
  it('renders nothing while the state is the view', () => {
    const {container} = renderZone(<ViewActions />, {initialView: 'open'})
    expect(container).toBeEmptyDOMElement()
  })

  it('offers discarding and saving as a new view on a shipped view, as quiet icon buttons named by their tooltips', () => {
    renderZone(<ViewActions />, {initialView: 'open', initialState: {search: 'printer'}})
    expect(names()).toEqual(['Discard changes', 'Save as new view…'])
    for (const button of within(actions()).getAllByRole('button')) {
      expect(button).toHaveTextContent('')
      expect(button).toHaveAttribute('title', button.getAttribute('aria-label'))
    }
  })

  it('discards the changes', async () => {
    const {user, collection} = renderZone(<ViewActions />, {initialView: 'open', initialState: {search: 'printer'}})
    await user.click(screen.getByRole('button', {name: 'Discard changes'}))
    expect(collection().dirty).toBe(false)
    expect(collection().state.search).toBe('')
    expect(screen.queryByRole('group', {name: 'Changes to the view'})).not.toBeInTheDocument()
  })

  it('saves a view of the user in place', async () => {
    const {user, collection} = renderZone(<ViewActions />, {
      initialView: 'view-urgent',
      initialUserViews: serviceRequestUserViews,
      initialState: {grouping: 'status'},
    })
    expect(names()).toEqual(['Discard changes', 'Save to this view'])
    await user.click(screen.getByRole('button', {name: 'Save to this view'}))
    expect(collection().dirty).toBe(false)
    expect(collection().views.find(view => view.id === 'view-urgent')?.state.grouping).toBe('status')
  })

  it('saves the state of a shipped view as a new view under the name from the form', async () => {
    const {user, collection} = renderZone(<ViewActions />, {initialView: 'open', initialState: {search: 'printer'}})
    await user.click(screen.getByRole('button', {name: 'Save as new view…'}))
    const form = await screen.findByRole('dialog', {name: 'Save as new view…'})
    const submit = within(form).getByRole('button', {name: 'Save view'})
    expect(submit).toBeDisabled()
    await user.type(within(form).getByRole('textbox', {name: 'Name of the view'}), '  Printer requests ')
    await user.click(submit)
    const saved = collection().activeView
    expect(saved?.label).toBe('Printer requests')
    expect(saved?.readonly).toBeUndefined()
    expect(saved?.state.search).toBe('printer')
    expect(collection().dirty).toBe(false)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('submits the form with Enter and leaves it with cancel', async () => {
    const {user, collection} = renderZone(<ViewActions />, {initialView: 'open', initialState: {search: 'printer'}})
    await user.click(screen.getByRole('button', {name: 'Save as new view…'}))
    await user.click(await screen.findByRole('button', {name: 'Cancel'}))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(collection().views).toHaveLength(4)
    await user.click(screen.getByRole('button', {name: 'Save as new view…'}))
    await user.type(await screen.findByRole('textbox', {name: 'Name of the view'}), 'Mine{Enter}')
    expect(collection().activeView?.label).toBe('Mine')
  })

  it('offers only discarding without a place to save views', () => {
    renderZone(<ViewActions />, {initialView: 'open', initialUserViews: null, initialState: {search: 'printer'}})
    expect(names()).toEqual(['Discard changes'])
  })

  it('renders nothing in a list without views and without a place to save one', () => {
    const {container} = renderZone(<ViewActions />, {views: [], initialUserViews: null, initialState: {search: 'printer'}})
    expect(container).toBeEmptyDOMElement()
  })

  it('takes the German labels from the language package', () => {
    renderZone(<ViewActions />, {german: true, initialView: 'open', initialState: {search: 'drucker'}})
    expect(screen.getByRole('group', {name: 'Änderungen an der Ansicht'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Änderungen verwerfen'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Als neue Ansicht speichern…'})).toBeInTheDocument()
  })

  it('stands at the end of the toolbar, after the search and a hairline', () => {
    const {container} = renderZone(<Toolbar />, {initialView: 'open', initialState: {search: 'printer'}})
    const end = container.querySelector<HTMLElement>('[data-slot="end"]')!
    const changes = within(end).getByRole('group', {name: 'Changes to the view'})
    expect(changes.previousElementSibling).toHaveAttribute('data-slot', 'search')
    expect(changes).toHaveClass('border-l')
  })
})
