import {describe, expect, it} from 'vitest'
import {transform} from './codemod-color-tokens.mjs'

describe('codemod-color-tokens', () => {
  it('wraps a channel triple declaration in hsl()', () => {
    const result = transform(':root {\n  --primary: 221 83% 53%;\n  --p1: 4.5 55% 50%;\n}')
    expect(result.text).toBe(':root {\n  --primary: hsl(221 83% 53%);\n  --p1: hsl(4.5 55% 50%);\n}')
    expect(result.declarations).toBe(2)
  })

  it('leaves declarations alone that are not a channel triple', () => {
    const source = ':root { --radius: 0.5rem; --spacing-tap: 2.75rem; --primary: hsl(221 83% 53%); --shadow: 0 1px 2px black; }'
    expect(transform(source).text).toBe(source)
  })

  it('unwraps hsl(var(--token))', () => {
    const result = transform("color: hsl(var(--primary)); border: 1px solid hsl( var(--border) );")
    expect(result.text).toBe('color: var(--primary); border: 1px solid var(--border);')
    expect(result.usages).toBe(2)
  })

  it('turns an alpha into color-mix()', () => {
    expect(transform('box-shadow: 0 0 0 3px hsl(var(--primary) / 0.15);').text).toBe(
      'box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 15%, transparent);',
    )
    expect(transform('a: hsl(var(--foreground)/.4); b: hsl(var(--foreground) / 40%);').text).toBe(
      'a: color-mix(in srgb, var(--foreground) 40%, transparent); b: color-mix(in srgb, var(--foreground) 40%, transparent);',
    )
  })

  it('writes underscores inside a Tailwind arbitrary value', () => {
    expect(transform('className="border-r border-[hsl(var(--foreground)/0.06)]"').text).toBe(
      'className="border-r border-[color-mix(in_srgb,var(--foreground)_6%,transparent)]"',
    )
    expect(transform('"shadow-[0_0_0_1px_hsl(var(--sidebar-border))]"').text).toBe('"shadow-[0_0_0_1px_var(--sidebar-border)]"')
  })

  it('unwraps a template placeholder that stands for a token', () => {
    expect(transform('background: `hsl(var(${token}))`').text).toBe('background: `var(${token})`')
  })

  it('reports hsl() calls built from a runtime value instead of rewriting them', () => {
    const source = 'background: `hsl(${heroTint} / .12)`'
    const result = transform(source)
    expect(result.text).toBe(source)
    expect(result.leftovers).toHaveLength(1)
  })

  it('does not touch plain hsl() colours', () => {
    const source = "glyphColor: 'hsl(220 100% 40%)'"
    expect(transform(source).text).toBe(source)
  })

  it('unwraps a token name that contains a template placeholder', () => {
    expect(transform('a: `hsl(var(--${name}))`; b: `hsl(var(--prio-${n}))`').text).toBe(
      'a: `var(--${name})`; b: `var(--prio-${n})`',
    )
  })

  it('turns an alpha on a token with a placeholder into color-mix()', () => {
    expect(transform('a: `hsl(var(--prio-${n}) / 0.5)`').text).toBe(
      'a: `color-mix(in srgb, var(--prio-${n}) 50%, transparent)`',
    )
  })

  it('wraps a channel triple declaration with an alpha', () => {
    const result = transform(':root { --overlay: 0 0% 0% / 0.8; --scrim: 0 0% 0%/50%; }')
    expect(result.text).toBe(':root { --overlay: hsl(0 0% 0% / 0.8); --scrim: hsl(0 0% 0%/50%); }')
    expect(result.declarations).toBe(2)
  })

  it('wraps a token set in a JS style object, with either quote style', () => {
    const result = transform(`const a = {'--tint': '221 83% 53%'}; const b = {"--tint": "221 83% 53%"}; const c = {'--tint': "0 0% 0% / 0.5"}`)
    expect(result.text).toBe(
      `const a = {'--tint': 'hsl(221 83% 53%)'}; const b = {"--tint": "hsl(221 83% 53%)"}; const c = {'--tint': "hsl(0 0% 0% / 0.5)"}`,
    )
    expect(result.declarations).toBe(3)
  })

  it('leaves a style object entry alone that is not a channel triple', () => {
    const source = `const a = {'--gap': '4px', '--tint': 'hsl(221 83% 53%)'}`
    expect(transform(source).text).toBe(source)
  })

  it.each([
    'hsl(var(--primary) / ${alpha})',
    'hsl(var(--x) / var(--a))',
    'hsl(var(--x, 0 0% 50%))',
    'hsla(var(--x), .5)',
    'hsl(${tint} / .12)',
    'hsl(${channels})',
  ])('reports %s as manual work and leaves it unchanged', call => {
    const source = `background: \`${call}\``
    const result = transform(source)
    expect(result.text).toBe(source)
    expect(result.leftovers).toHaveLength(1)
  })

  it('does not report an hsl() call whose placeholder is one channel of several', () => {
    const source = 'a: `hsl(${hue} 60% 45%)`; b: `hsl(${h} ${s}% ${l}% / .5)`; c: `hsl(221 83% ${l}%)`'
    const result = transform(source)
    expect(result.text).toBe(source)
    expect(result.leftovers).toEqual([])
  })

  it('turns a state colour used as a text colour into its text token', () => {
    const result = transform('className="text-success hover:text-primary/80 group-hover:text-destructive [&>svg]:text-warning text-info"')
    expect(result.text).toBe(
      'className="text-success-text hover:text-primary-text/80 group-hover:text-destructive-text [&>svg]:text-warning-text text-info-text"',
    )
    expect(result.textClasses).toBe(5)
  })

  it('leaves text classes alone that are not a bare state colour', () => {
    const source = 'className="text-primary-foreground text-success-text text-primary-text/80 text-muted-foreground data-text-primary bg-primary border-success"'
    const result = transform(source)
    expect(result.text).toBe(source)
    expect(result.textClasses).toBe(0)
  })

  it('reports the line of a leftover next to rewritten calls', () => {
    const result = transform('a: hsl(var(--x));\nb: hsl(var(--y) / ${alpha});')
    expect(result.text).toBe('a: var(--x);\nb: hsl(var(--y) / ${alpha});')
    expect(result.leftovers).toEqual(['line 2: hsl(var(--y) / ${alpha}…'])
  })
})
