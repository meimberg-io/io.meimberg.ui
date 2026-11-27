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
})
