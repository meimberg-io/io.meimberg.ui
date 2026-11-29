'use client'

// MarkdownRenderer — the one renderer of formatted content: Markdown (GFM:
// tables, task lists, strikethrough) or HTML, e.g. the body of a mail, through
// the same sanitizer, the same safe links and the same typography.
//
// HTML is parsed by the browser's `DOMParser` into an inert document (no
// script runs, no image loads) and then passes `rehype-sanitize` with the
// schema Markdown uses, so scripts, styles, event handlers, forms and unsafe
// URLs are dropped; the content takes the library's typography, never its own
// styles. A server has no `DOMParser`: there, and while the page hydrates, HTML
// renders as an empty block and fills in on the client.
//
// `typography`: `document` reads like a content page, headings at their scale;
// `damped` reads inside a field, a dialog or a panel, body at `body-sm` and
// headings at the same size, only heavier, so no heading of the content
// outranks the labels and titles around it.

import {useMemo, useSyncExternalStore} from 'react'
import ReactMarkdown, {type Options} from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeSanitize, {defaultSchema} from 'rehype-sanitize'
import {cn} from '../lib/cn'

const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    img: [...(defaultSchema.attributes?.img ?? []), 'loading'],
    code: [...(defaultSchema.attributes?.code ?? []), ['className', /^language-/]],
    input: [
      ...(defaultSchema.attributes?.input ?? []),
      'checked',
      'disabled',
      'type',
    ],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: ['http', 'https', 'mailto', 'tel'],
    src: ['http', 'https'],
  },
  clobberPrefix: 'md-',
}

/** Where the content reads; see the header of this file. */
export type MarkdownTypography = 'document' | 'damped'

/** What `value` holds. */
export type MarkdownFormat = 'markdown' | 'html'

export interface MarkdownRendererProps {
  value: string
  /** Default `markdown`. `html` renders sanitized HTML, e.g. a mail body, in the same typography. */
  format?: MarkdownFormat
  /** Default `document`. `damped` for content inside a field, a dialog or a panel. */
  typography?: MarkdownTypography
  className?: string
}

const DOCUMENT_TEXT = cn(
  'prose prose-sm dark:prose-invert max-w-none',
  'prose-headings:font-semibold prose-headings:text-foreground',
  'prose-p:text-foreground prose-li:text-foreground',
  'prose-a:text-primary-text prose-a:no-underline hover:prose-a:underline',
  'prose-code:before:content-none prose-code:after:content-none',
  'prose-code:rounded prose-code:bg-surface-2 prose-code:px-1 prose-code:py-0.5',
  'prose-pre:bg-surface-2 prose-pre:text-foreground prose-pre:border prose-pre:border-border/40',
  'prose-img:rounded-lg prose-img:border prose-img:border-border/40',
  'prose-table:body prose-th:text-foreground',
)

/** The body at `body-sm`, headings at the same size and only heavier, margins fitted to the smaller type. */
const DAMPED_TEXT = cn(
  'body-sm prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-pre:my-2 prose-blockquote:my-2',
  'prose-headings:mt-3 prose-headings:mb-1 prose-headings:text-[length:var(--type-body-sm-size)] prose-headings:leading-[var(--type-body-sm-leading)] prose-headings:font-semibold',
  '[&>:first-child]:mt-0 [&>:last-child]:mb-0',
)

export function MarkdownRenderer({value, format = 'markdown', typography = 'document', className}: MarkdownRendererProps) {
  const client = useSyncExternalStore(subscribeNever, onClient, onServer)
  const html = format === 'html'
  const nodes = useMemo(() => (html && client ? hastOfHtml(value) : null), [html, client, value])
  const rehypePlugins: Plugins = nodes === null ? [[rehypeSanitize, sanitizeSchema]] : [[rehypeReplaceTree, nodes], [rehypeSanitize, sanitizeSchema]]
  return (
    <div data-slot="markdown" data-format={format} data-typography={typography} className={cn(DOCUMENT_TEXT, typography === 'damped' && DAMPED_TEXT, className)}>
      {html && nodes === null ? null : (
        <ReactMarkdown remarkPlugins={html ? [] : [remarkGfm]} rehypePlugins={rehypePlugins} urlTransform={transformUrl}>
          {html ? '' : value || ''}
        </ReactMarkdown>
      )}
    </div>
  )
}

type Plugins = NonNullable<Options['rehypePlugins']>

// react-markdown's default filter: absolute URLs only with a safe scheme
// (http, https, mailto, tel); relative URLs are same-origin and pass through.
const SAFE_URL = /^(https?:|mailto:|tel:|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i

function transformUrl(url: string): string {
  return SAFE_URL.test(url) ? url : ''
}

const subscribeNever = () => () => {}
const onClient = () => true
const onServer = () => false

// --- HTML into the tree the sanitizer reads ----------------------------------

interface HastText {
  type: 'text'
  value: string
}

interface HastElement {
  type: 'element'
  tagName: string
  properties: Record<string, string | boolean | string[]>
  children: HastNode[]
}

type HastNode = HastText | HastElement

/**
 * Elements dropped with their content: they hold code, styles, metadata or controls, never text to read. Other
 * elements the sanitizer does not allow, e.g. `form` or `button`, give way to their content.
 */
const DROPPED = new Set(['script', 'style', 'template', 'noscript', 'title', 'head', 'meta', 'link', 'base', 'iframe', 'object', 'embed', 'svg', 'math', 'input', 'select', 'textarea'])

const BOOLEAN_PROPERTIES = new Set(['checked', 'disabled', 'open', 'reversed', 'hidden'])

/**
 * The hast property of an attribute the sanitizer may keep, e.g. `colspan` → `colSpan`, `aria-describedby` →
 * `ariaDescribedBy`; `undefined` for any other attribute, which the sanitizer would drop anyway.
 */
const PROPERTY_OF: ReadonlyMap<string, string> = (() => {
  const properties = new Map<string, string>([
    ['class', 'className'],
    ['for', 'htmlFor'],
  ])
  for (const allowed of Object.values(sanitizeSchema.attributes ?? {})) {
    for (const entry of allowed ?? []) {
      const property = typeof entry === 'string' ? entry : entry[0]
      if (typeof property === 'string' && !properties.has(property.toLowerCase())) properties.set(property.toLowerCase(), property)
    }
  }
  return properties
})()

function propertyOf(attribute: string): string | undefined {
  return PROPERTY_OF.get(attribute.toLowerCase().replace(/-/g, ''))
}

/** The nodes of an HTML fragment as hast, parsed into an inert document. */
function hastOfHtml(html: string): HastNode[] {
  if (typeof DOMParser === 'undefined') return []
  const document = new DOMParser().parseFromString(html, 'text/html')
  return childrenOf(document.body)
}

function childrenOf(parent: Node): HastNode[] {
  const children: HastNode[] = []
  parent.childNodes.forEach(child => {
    const node = hastOf(child)
    if (node !== null) children.push(node)
  })
  return children
}

function hastOf(node: Node): HastNode | null {
  if (node.nodeType === Node.TEXT_NODE) return {type: 'text', value: node.nodeValue ?? ''}
  if (node.nodeType !== Node.ELEMENT_NODE) return null
  const element = node as Element
  const tagName = element.tagName.toLowerCase()
  if (DROPPED.has(tagName)) return null
  const properties: HastElement['properties'] = {}
  for (const {name, value} of Array.from(element.attributes)) {
    const property = propertyOf(name)
    if (property === undefined) continue
    properties[property] = property === 'className' ? value.split(/\s+/).filter(Boolean) : BOOLEAN_PROPERTIES.has(property) ? true : value
  }
  return {type: 'element', tagName, properties, children: childrenOf(element)}
}

/** A rehype plugin that puts `nodes` in place of the (empty) tree the Markdown of an HTML value produced. */
function rehypeReplaceTree(nodes: HastNode[]) {
  return (tree: {children: unknown[]}) => {
    tree.children = nodes
  }
}
