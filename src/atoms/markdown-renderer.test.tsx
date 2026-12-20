import {describe, expect, it} from 'vitest'
import {render, screen} from '@testing-library/react'
import {renderToString} from 'react-dom/server'
import {axeFindings} from '../internal/axe'
import {MarkdownRenderer} from './markdown-renderer'

describe('MarkdownRenderer', () => {
  it('renders empty when value is empty', () => {
    const {container} = render(<MarkdownRenderer value='' />)
    expect(container.querySelector('h1, h2, p')).toBeNull()
  })

  it('renders headings', () => {
    render(<MarkdownRenderer value='# Title' />)
    expect(screen.getByRole('heading', {level: 1, name: 'Title'})).toBeInTheDocument()
  })

  it('renders paragraphs', () => {
    render(<MarkdownRenderer value='Hello world' />)
    expect(screen.getByText('Hello world')).toBeInTheDocument()
  })

  it('renders external links with safe href', () => {
    render(<MarkdownRenderer value='[link](https://example.test)' />)
    const link = screen.getByRole('link', {name: 'link'})
    expect(link).toHaveAttribute('href', 'https://example.test')
  })

  it('strips javascript: URLs (sanitization)', () => {
    render(<MarkdownRenderer value='[bad](javascript:alert(1))' />)
    const link = screen.queryByRole('link')
    // rehype-sanitize keeps the anchor but neutralizes the href.
    if (link) {
      expect(link.getAttribute('href') ?? '').not.toContain('javascript:')
    }
  })

  it('renders GFM tables', () => {
    render(<MarkdownRenderer value={'| a | b |\n| - | - |\n| 1 | 2 |'} />)
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('renders task list items', () => {
    render(<MarkdownRenderer value={'- [ ] todo\n- [x] done'} />)
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes.length).toBe(2)
    expect(checkboxes[0]).not.toBeChecked()
    expect(checkboxes[1]).toBeChecked()
  })

  it('names each task checkbox after the text of its item and keeps it read-only', async () => {
    const {container} = render(<MarkdownRenderer value={'- [x] Collect *sample* data\n- [ ] Get a review\n  - [ ] Nested step'} />)
    expect(screen.getByRole('checkbox', {name: 'Collect sample data'})).toBeDisabled()
    expect(screen.getByRole('checkbox', {name: 'Get a review'})).toBeDisabled()
    expect(screen.getByRole('checkbox', {name: 'Nested step'})).toBeDisabled()
    expect((await axeFindings(container)).map(finding => finding.id)).toEqual([])
  })

  it('names the task checkbox of a loose list item, whose text stands in a paragraph', () => {
    render(<MarkdownRenderer value={'- [ ] First\n\n- [x] Second'} />)
    expect(screen.getByRole('checkbox', {name: 'First'})).not.toBeChecked()
    expect(screen.getByRole('checkbox', {name: 'Second'})).toBeChecked()
  })

  it('keeps relative URLs', () => {
    render(<MarkdownRenderer value='![alt](/files/123) [doc](docs/intro)' />)
    expect(screen.getByRole('img')).toHaveAttribute('src', '/files/123')
    expect(screen.getByText('doc').closest('a')).toHaveAttribute('href', 'docs/intro')
  })

  it('drops unsafe schemes', () => {
    render(<MarkdownRenderer value='[x](javascript:alert(1))' />)
    expect(screen.getByText('x').closest('a')?.getAttribute('href') ?? '').toBe('')
  })

  it('keeps in-page anchors', () => {
    render(<MarkdownRenderer value='[top](#top)' />)
    expect(screen.getByRole('link', {name: 'top'}).getAttribute('href')).toContain('#')
  })

  it('reads like a document by default and damped on request', () => {
    const {container, rerender} = render(<MarkdownRenderer value='# Title' />)
    const root = container.firstElementChild!
    expect(root).toHaveAttribute('data-typography', 'document')
    expect(root.className).not.toContain('prose-headings:text-[length:var(--type-body-size)]')
    rerender(<MarkdownRenderer value='# Title' typography='damped' />)
    expect(root).toHaveAttribute('data-typography', 'damped')
    expect(root.className).toContain('body')
    expect(root.className).toContain('prose-headings:text-[length:var(--type-body-size)]')
  })
})

describe('MarkdownRenderer with HTML', () => {
  it('renders the elements of an HTML value', () => {
    render(<MarkdownRenderer format='html' value='<h2>Order shipped</h2><p>Hello <strong>Ada</strong>,</p><ul><li>Valve</li><li>Gasket</li></ul>' />)
    expect(screen.getByRole('heading', {level: 2, name: 'Order shipped'})).toBeInTheDocument()
    expect(screen.getByText('Ada').tagName).toBe('STRONG')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('drops scripts, styles, event handlers and inline styles', () => {
    const {container} = render(
      <MarkdownRenderer
        format='html'
        value={'<style>p{color:red}</style><script>window.hacked = true</script><p style="color:red" onclick="alert(1)">Text</p><img src="x" onerror="alert(1)">'}
      />,
    )
    expect(container.querySelector('script, style')).toBeNull()
    expect(container.textContent).not.toContain('color:red')
    expect(container.textContent).not.toContain('hacked')
    const paragraph = screen.getByText('Text')
    expect(paragraph).not.toHaveAttribute('style')
    expect(paragraph).not.toHaveAttribute('onclick')
    expect(container.querySelector('[onerror]')).toBeNull()
    expect((window as unknown as {hacked?: boolean}).hacked).toBeUndefined()
  })

  it('neutralizes unsafe links and keeps safe ones', () => {
    render(<MarkdownRenderer format='html' value={'<a href="javascript:alert(1)">bad</a> <a href="https://example.test/order/7">order</a> <a href="mailto:ada@example.test">mail</a>'} />)
    expect(screen.getByText('bad').getAttribute('href') ?? '').not.toContain('javascript:')
    expect(screen.getByRole('link', {name: 'order'})).toHaveAttribute('href', 'https://example.test/order/7')
    expect(screen.getByRole('link', {name: 'mail'})).toHaveAttribute('href', 'mailto:ada@example.test')
  })

  it('keeps tables, line breaks and the attributes the sanitizer allows', () => {
    const {container} = render(<MarkdownRenderer format='html' value={'<p>One<br>Two</p><table><tbody><tr><td colspan="2" class="x">Total</td></tr></tbody></table>'} />)
    expect(container.querySelector('br')).not.toBeNull()
    const cell = screen.getByRole('cell', {name: 'Total'})
    expect(cell).toHaveAttribute('colspan', '2')
    expect(cell).not.toHaveAttribute('class')
  })

  it('drops forms and their controls but keeps their text', () => {
    const {container} = render(<MarkdownRenderer format='html' value={'<form action="https://example.test"><p>Reply below</p><input name="secret"><button>Send</button></form>'} />)
    expect(container.querySelector('form, input, button')).toBeNull()
    expect(screen.getByText('Send')).toBeInTheDocument()
    expect(screen.getByText('Reply below')).toBeInTheDocument()
  })

  it('renders an empty block on the server and fills in on the client', () => {
    const html = renderToString(<MarkdownRenderer format='html' value='<p>Body</p>' />)
    expect(html).toContain('data-format="html"')
    expect(html).not.toContain('Body')
    render(<MarkdownRenderer format='html' value='<p>Body</p>' />)
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('takes the damped typography like Markdown', () => {
    const {container} = render(<MarkdownRenderer format='html' typography='damped' value='<h1>Big</h1>' />)
    expect(container.firstElementChild!.className).toContain('prose-headings:text-[length:var(--type-body-size)]')
    expect(screen.getByRole('heading', {level: 1, name: 'Big'})).toBeInTheDocument()
  })
})
