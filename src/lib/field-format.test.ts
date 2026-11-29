// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {findFieldOption, formatFieldAggregate, formatFieldText} from './collection'
import {fieldFilesOf, isMissingFieldValue, richTextPlainText, richTextValueText} from './field-format'
import {defineFields} from './fields'
import {EMPTY_VALUE} from './format'

const fields = defineFields<Record<string, unknown>>([
  {id: 'name', label: 'Name', type: 'text'},
  {id: 'count', label: 'Count', type: 'number', unit: 'pcs', aggregate: 'count'},
  {id: 'price', label: 'Price', type: 'currency', currency: 'EUR', aggregate: 'sum'},
  {id: 'time', label: 'Time', type: 'duration', aggregate: rows => rows.length * 45},
  {id: 'day', label: 'Day', type: 'date'},
  {id: 'state', label: 'State', type: 'select', options: [{value: 'ok', label: 'Okay'}]},
  {id: 'who', label: 'Who', type: 'person'},
  {id: 'flag', label: 'Flag', type: 'boolean'},
  {id: 'notes', label: 'Notes', type: 'richText'},
  {id: 'files', label: 'Files', type: 'files'},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: [{value: 'urgent', label: 'Urgent'}], create: label => ({value: label, label})},
])
const field = (id: string) => fields.find(entry => entry.id === id)!

describe('formatFieldText', () => {
  it('needs nothing but the locale', () => {
    expect(formatFieldText(field('name'), 'First', {locale: 'en-US'})).toBe('First')
    expect(formatFieldText(field('count'), 12, {locale: 'en-US'})).toBe('12 pcs')
    expect(formatFieldText(field('price'), 1234.5, {locale: 'de-DE'})).toBe('1.234,50\u00a0€')
    expect(formatFieldText(field('day'), '2026-05-19', {locale: 'de-DE'})).toBe('19.05.2026')
    expect(formatFieldText(field('state'), 'ok', {locale: 'en-US'})).toBe('Okay')
    expect(formatFieldText(field('who'), {id: 'p', label: 'Ada Example'}, {locale: 'en-US'})).toBe('Ada Example')
  })

  it('words a boolean in English unless it is given labels', () => {
    expect(formatFieldText(field('flag'), true, {locale: 'en-US'})).toBe('Yes')
    expect(formatFieldText(field('flag'), false, {locale: 'de-DE', labels: {no: 'Nein'}})).toBe('Nein')
    expect(formatFieldText(field('flag'), true, {locale: 'de-DE', labels: {no: 'Nein'}})).toBe('Yes')
  })

  it('shows the placeholder for a missing value', () => {
    for (const value of [null, undefined, '', Number.NaN, []]) {
      expect(isMissingFieldValue(value)).toBe(true)
      expect(formatFieldText(field('name'), value, {locale: 'en-US'})).toBe(EMPTY_VALUE)
    }
    expect(isMissingFieldValue(0)).toBe(false)
    expect(isMissingFieldValue(false)).toBe(false)
  })

  it('applies the view option for durations', () => {
    expect(formatFieldText(field('time'), 90, {locale: 'en-US'})).toBe('1:30')
    expect(formatFieldText(field('time'), 90, {locale: 'en-US', durationDisplay: 'decimal'})).toBe('1.50')
  })
})

describe('formatFieldAggregate', () => {
  it('formats a sum like the field, a count as a number, and the result of a function like the field', () => {
    expect(formatFieldAggregate(field('price'), 300, {locale: 'en-US'})).toBe('€300.00')
    expect(formatFieldAggregate(field('count'), 3, {locale: 'en-US'})).toBe('3')
    expect(formatFieldAggregate(field('time'), 90, {locale: 'en-US'})).toBe('1 hr 30 min')
    // The field's or the view's display wins over the named units.
    expect(formatFieldAggregate(field('time'), 90, {locale: 'en-US', durationDisplay: 'hm'})).toBe('1:30')
    expect(formatFieldAggregate(field('price'), null, {locale: 'en-US'})).toBe(EMPTY_VALUE)
  })
})

describe('findFieldOption', () => {
  it('finds the option of a select value', () => {
    expect(findFieldOption(field('state'), 'ok')?.label).toBe('Okay')
    expect(findFieldOption(field('state'), 'gone')).toBeUndefined()
    expect(findFieldOption(field('name'), 'ok')).toBeUndefined()
  })
})

describe('richTextPlainText', () => {
  it('keeps the text of headings, lists, quotes and emphasis in one line', () => {
    const markdown = [
      '# Site visit',
      '',
      'The **pump** in _hall 2_ is ~~fine~~ *leaking*.',
      '',
      '- [x] Check the valve',
      '- [ ] Order ***seals***',
      '1. Report',
      '',
      '> Call the site lead',
      '> > before noon',
      '',
      '---',
      'Subtitle',
      '========',
    ].join('\n')
    expect(richTextPlainText(markdown)).toBe(
      'Site visit The pump in hall 2 is fine leaking. Check the valve Order seals Report Call the site lead before noon Subtitle',
    )
  })

  it('keeps the text of links and the alternative text of images, and drops reference definitions', () => {
    expect(richTextPlainText('See [the manual](https://example.com/m "Manual") and ![wiring plan](plan.png).')).toBe(
      'See the manual and wiring plan.',
    )
    expect(richTextPlainText('Read [the guide][guide].\n\n[guide]: https://example.com/guide')).toBe('Read the guide.')
    expect(richTextPlainText('Mail <ops@example.com> or open <https://example.com>')).toBe('Mail ops@example.com or open https://example.com')
  })

  it('keeps code literally and an escaped character as it is', () => {
    expect(richTextPlainText('Run `make *check*` now')).toBe('Run make *check* now')
    expect(richTextPlainText('```sh\npnpm **test**\n```\nDone')).toBe('pnpm **test** Done')
    expect(richTextPlainText('Price \\*not italic\\* and 5 * 3 * 2')).toBe('Price *not italic* and 5 * 3 * 2')
  })

  it('leaves underscores inside words alone', () => {
    expect(richTextPlainText('Set max_retry_count to 3')).toBe('Set max_retry_count to 3')
  })

  it('reads a table as its cells and drops HTML tags and comments', () => {
    expect(richTextPlainText('| Part | Count |\n| --- | ---: |\n| Seal | 4 |')).toBe('Part Count Seal 4')
    expect(richTextPlainText('Line<br>next <span class="x">word</span><!-- note --> &amp; &lt;tag&gt; &#8364;')).toBe('Line next word & <tag> €')
  })

  it('gives an empty text for Markdown without text', () => {
    expect(richTextPlainText('')).toBe('')
    expect(richTextPlainText('  \n\n---\n')).toBe('')
    expect(richTextValueText(42)).toBe('')
  })
})

describe('fieldFilesOf', () => {
  it('keeps the entries with a name', () => {
    const file = {id: 'f1', name: 'Offer.pdf'}
    expect(fieldFilesOf([file, null, {id: 'x'}, 'name.txt'])).toEqual([file])
    expect(fieldFilesOf('Offer.pdf')).toEqual([])
  })
})

describe('formatFieldText of the S-04 types', () => {
  it('shows rich text as its plain text and Markdown without text as missing', () => {
    expect(formatFieldText(field('notes'), '**Call** the [lead](x)\n\nfirst', {locale: 'en-US'})).toBe('Call the lead first')
    expect(formatFieldText(field('notes'), '---', {locale: 'en-US'})).toBe(EMPTY_VALUE)
  })

  it('names the files', () => {
    const files = [{id: 'a', name: 'Offer.pdf'}, {id: 'b', name: 'Photo.jpg'}]
    expect(formatFieldText(field('files'), files, {locale: 'en-US'})).toBe('Offer.pdf, Photo.jpg')
    expect(formatFieldText(field('files'), [], {locale: 'en-US'})).toBe(EMPTY_VALUE)
  })

  it('shows a tag that is no option by its value', () => {
    expect(formatFieldText(field('tags'), ['urgent', 'night shift'], {locale: 'en-US'})).toBe('Urgent, night shift')
  })
})
