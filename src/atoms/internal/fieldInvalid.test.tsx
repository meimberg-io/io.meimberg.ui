import {readFileSync} from 'node:fs'
import path from 'node:path'
import {describe, expect, it} from 'vitest'
import type {ReactElement} from 'react'
import {renderWithUi} from '../../testing'
import {RichTextField} from '../../organisms/RichTextField'
import {Combobox} from '../Combobox'
import {CurrencyField} from '../CurrencyField'
import {DatePicker} from '../DatePicker'
import {DateRangePicker} from '../DateRangePicker'
import {DurationField} from '../DurationField'
import {FileField} from '../../molecules/FileField'
import {MonthPicker} from '../MonthPicker'
import {MultiSelect} from '../../molecules/MultiSelect'
import {NumberField} from '../NumberField'
import {PercentField} from '../PercentField'
import {Select} from '../Select'
import {TagInput} from '../../molecules/TagInput'
import {TextField} from '../TextField'
import {TimeField} from '../TimeField'
import {FIELD_INVALID_CLASS, FIELD_INVALID_FRAME_CLASS} from './fieldInvalid'

const noop = () => {}
const items = [{id: 'a', label: 'Alpha'}]
const options = [{value: 'a', label: 'Alpha'}]

const controls: [string, ReactElement][] = [
  ['TextField', <TextField aria-label="Field" aria-invalid />],
  ['TextField as textarea', <TextField as="textarea" aria-label="Field" aria-invalid />],
  ['NumberField', <NumberField aria-label="Field" value={1} onChange={noop} invalid />],
  ['CurrencyField', <CurrencyField aria-label="Field" value={1} currency="EUR" onChange={noop} invalid />],
  ['PercentField', <PercentField aria-label="Field" value={0.5} onChange={noop} invalid />],
  ['DurationField', <DurationField aria-label="Field" value={90} onChange={noop} invalid />],
  ['TimeField', <TimeField aria-label="Field" value="09:30" onChange={noop} invalid />],
  ['Select', <Select aria-label="Field" value={null} onChange={noop} options={options} aria-invalid />],
  ['Select as pill', <Select aria-label="Field" variant="pill" value={null} onChange={noop} options={options} aria-invalid />],
  ['Combobox', <Combobox aria-label="Field" items={items} value={null} onChange={noop} aria-invalid />],
  ['MultiSelect', <MultiSelect aria-label="Field" items={items} value={[]} onChange={noop} aria-invalid />],
  ['DatePicker', <DatePicker aria-label="Field" value={null} onChange={noop} aria-invalid />],
  ['MonthPicker', <MonthPicker aria-label="Field" value={null} onChange={noop} aria-invalid />],
  ['DateRangePicker', <DateRangePicker aria-label="Field" value={{from: null, to: null}} onChange={noop} aria-invalid />],
]

describe('the error state of the input atoms', () => {
  it.each(controls)('%s marks its box with the destructive border and focus ring', (_name, element) => {
    const {container} = renderWithUi(element)
    const invalid = container.querySelector('[aria-invalid="true"]')
    expect(invalid).not.toBeNull()
    for (const name of FIELD_INVALID_CLASS.split(' ')) expect(invalid).toHaveClass(name)
  })

  it('TagInput marks the frame around its input', () => {
    const {container} = renderWithUi(<TagInput aria-label="Tags" value={[]} onChange={noop} options={options} invalid />)
    expect(container.querySelector('input')).toHaveAttribute('aria-invalid', 'true')
    const frame = container.querySelector('[data-slot="tag-input"]')
    expect(frame).toHaveAttribute('data-invalid')
    for (const name of FIELD_INVALID_FRAME_CLASS.split(' ')) expect(frame).toHaveClass(name)
  })

  it('FileField marks its drop area and its list', () => {
    const {container, rerender} = renderWithUi(<FileField aria-label="Files" value={[]} onChange={noop} upload={async files => files.map(file => ({id: file.name, name: file.name, size: file.size}))} invalid />)
    expect(container.querySelector('[data-slot="file-drop"]')).toHaveClass('border-destructive')
    rerender(<FileField aria-label="Files" value={[{id: '1', name: 'offer.pdf', size: 1200}]} onChange={noop} invalid />)
    expect(container.querySelector('ul')).toHaveClass('border-destructive')
  })

  it('RichTextField marks its editor', async () => {
    const {container, findByRole} = renderWithUi(<RichTextField aria-label="Description" value="Text" onChange={noop} invalid />)
    expect(await findByRole('textbox', {name: 'Description'})).toHaveAttribute('aria-invalid', 'true')
    const frame = container.querySelector('[data-slot="markdown-editor"]')
    expect(frame).toHaveAttribute('data-invalid')
    for (const name of FIELD_INVALID_FRAME_CLASS.split(' ')) expect(frame).toHaveClass(name)
  })
})

// --- Contrast of the destructive colour against the field surfaces (WCAG 1.4.11, 3:1) ----------------------------

type Rgba = [number, number, number, number]

function parseHsl(value: string): Rgba {
  const match = /^hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*(?:\/\s*([\d.]+))?\s*\)$/.exec(value.trim())
  if (match === null) throw new Error(`Not an hsl() colour: ${value}`)
  const [h, s, l] = [Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100]
  const a = s * Math.min(l, 1 - l)
  const channel = (n: number) => {
    const k = (n + h / 30) % 12
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return [channel(0), channel(8), channel(4), match[4] === undefined ? 1 : Number(match[4])]
}

function luminance([r, g, b]: Rgba): number {
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

function contrast(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** The custom properties of the first rule whose selector is exactly `selector`. */
function tokensOf(css: string, selector: string): Record<string, string> {
  const start = css.search(new RegExp(`(^|\\n)${selector.replace(/[.]/g, '\\.')}\\s*\\{`))
  if (start < 0) throw new Error(`No rule ${selector}`)
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(match => [match[1], match[2].trim()]))
}

/** The value of `name`, following `var(--other)` references inside the same rule. */
function resolve(tokens: Record<string, string>, name: string): string {
  const value = tokens[name]
  const reference = /^var\((--[\w-]+)\)$/.exec(value ?? '')
  return reference === null ? value : resolve(tokens, reference[1])
}

const TOKENS = path.resolve(process.cwd(), 'src/tokens')
const theme = readFileSync(path.join(TOKENS, 'brand.css'), 'utf8')
const demo = readFileSync(path.join(TOKENS, 'themes/demo.css'), 'utf8')
/** The colour rules of brand.css: the second `:root` holds the colours, the first the radius. */
const neutralLight = (() => {
  const second = theme.indexOf(':root {', theme.indexOf(':root {') + 1)
  return tokensOf(theme.slice(second - 1), ':root')
})()

const themes: [string, Record<string, string>][] = [
  ['neutral light', neutralLight],
  ['neutral dark', tokensOf(theme, '.dark')],
  ['demo light', tokensOf(demo, '.theme-demo')],
  ['demo dark', tokensOf(demo, '.theme-demo.dark')],
]

describe('the destructive border against the field surfaces', () => {
  it.each(themes)('holds 3:1 in the %s theme', (_name, tokens) => {
    const destructive = parseHsl(tokens['--destructive'])
    expect(destructive[3]).toBe(1)
    for (const surface of ['--card', '--background', '--popover', '--field']) {
      const background = parseHsl(resolve(tokens, surface))
      expect(background[3]).toBe(1)
      expect(contrast(destructive, background), `${surface} ${resolve(tokens, surface)}`).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('the field surface', () => {
  it.each(themes)('is lighter and calmer than the tinted surface of a card header in the %s theme', (name, tokens) => {
    const lightness = (token: string) => {
      const [r, g, b] = parseHsl(resolve(tokens, token))
      return (Math.max(r, g, b) + Math.min(r, g, b)) / 2
    }
    expect(tokens['--field'], 'a token of the theme').toBeDefined()
    expect(tokens['--input-hover'], 'a token of the theme').toBeDefined()
    if (name.endsWith('light')) expect(lightness('--field')).toBeGreaterThan(lightness('--surface-2'))
    else expect(lightness('--field')).toBeGreaterThan(lightness('--card'))
  })

  it('has a white fill in the neutral light theme', () => {
    expect(neutralLight['--field']).toBe('hsl(0 0% 100%)')
  })
})

describe('the edge that identifies a field or a check box', () => {
  it.each(themes)('holds 3:1 against the field and the card in the %s theme, stronger under the pointer', (_name, tokens) => {
    for (const line of ['--input', '--control-line']) {
      for (const surface of ['--field', '--card']) {
        const value = contrast(parseHsl(resolve(tokens, line)), parseHsl(resolve(tokens, surface)))
        expect(value, `${line} on ${surface}`).toBeGreaterThanOrEqual(3)
      }
    }
    const field = parseHsl(resolve(tokens, '--field'))
    expect(contrast(parseHsl(resolve(tokens, '--input-hover')), field)).toBeGreaterThan(contrast(parseHsl(resolve(tokens, '--input')), field))
  })
})

describe('the pressure scale', () => {
  it.each(themes)('has five levels with a colour, a text and a soft band in the %s theme', (_name, tokens) => {
    for (const level of [1, 2, 3, 4, 5]) {
      for (const suffix of ['', '-text', '-soft']) expect(tokens[`--pressure-${level}${suffix}`], `--pressure-${level}${suffix}`).toBeDefined()
    }
  })

  it.each(themes)('reads every level as text on the card in the %s theme (4.5:1)', (_name, tokens) => {
    const card = parseHsl(resolve(tokens, '--card'))
    for (const level of [1, 2, 3, 4, 5]) {
      expect(contrast(parseHsl(tokens[`--pressure-${level}-text`]), card), `level ${level}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('runs from red over orange and yellow to slate blue and grey in the neutral theme', () => {
    const hue = (level: number) => Number(/^hsl\(([\d.]+)/.exec(neutralLight[`--pressure-${level}`])![1])
    expect(hue(1)).toBeLessThan(15)
    expect(hue(2)).toBeGreaterThan(15)
    expect(hue(2)).toBeLessThan(35)
    expect(hue(3)).toBeGreaterThan(40)
    expect(hue(3)).toBeLessThan(60)
    expect(hue(4)).toBeGreaterThan(200)
    expect(Number(/^hsl\([\d.]+ ([\d.]+)%/.exec(neutralLight['--pressure-5'])![1])).toBeLessThan(20)
  })
})
