import {describe, expect, it} from 'vitest'
import {screen} from '@testing-library/react'
import {renderToString} from 'react-dom/server'
import {renderWithUi} from '../testing'
import {notFoundState as notFoundStateDe} from '../i18n/de/notFoundState'
import {NotFoundState} from './NotFoundState'

describe('NotFoundState', () => {
  it('says the page does not exist and leads to the start', () => {
    renderWithUi(<NotFoundState />)
    expect(screen.getByRole('heading', {level: 2, name: 'Page not found'})).toBeInTheDocument()
    expect(screen.getByRole('link', {name: 'Go to start'})).toHaveAttribute('href', '/')
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
  })

  it('leads where `homeHref` says, or takes the actions of the app', () => {
    const {unmount} = renderWithUi(<NotFoundState homeHref="/overview" />)
    expect(screen.getByRole('link', {name: 'Go to start'})).toHaveAttribute('href', '/overview')
    unmount()
    renderWithUi(<NotFoundState actions={[{id: 'list', label: 'Back to the tickets', href: '/tickets'}]} />)
    expect(screen.getByRole('link', {name: 'Back to the tickets'})).toHaveAttribute('href', '/tickets')
    expect(screen.queryByRole('link', {name: 'Go to start'})).not.toBeInTheDocument()
  })

  it('stands alone as a single card outside the frame', () => {
    renderWithUi(<NotFoundState standalone />)
    expect(screen.getByRole('main')).toHaveAttribute('data-slot', 'not-found-state')
    expect(screen.getByRole('heading', {level: 1, name: 'Page not found'})).toBeInTheDocument()
  })

  it('speaks the language of the app and renders on the server', () => {
    renderWithUi(<NotFoundState />, {messages: {notFoundState: notFoundStateDe}})
    expect(screen.getByRole('link', {name: 'Zur Startseite'})).toBeInTheDocument()
    expect(renderToString(<NotFoundState />)).toContain('Page not found')
  })
})
