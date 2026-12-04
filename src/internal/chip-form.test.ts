import {readdirSync, readFileSync, statSync} from 'node:fs'
import {join, relative} from 'node:path'
import {describe, expect, it} from 'vitest'
import {CHIP_CHEVRON, CHIP_FORM, CHIP_FORM_ROOMY, CHIP_ON, CHIP_ON_PRESSURE, CHIP_WELL, CHIP_WELL_SIZE} from './chip-form'

const classes = (value: string) => value.split(/\s+/)

describe('the chip form', () => {
  it('is 26 px with a border, 12 px / 500, 10 px of padding, 7 px between parts, a 14 px icon and the rounding of a control', () => {
    expect(classes(CHIP_FORM)).toEqual(expect.arrayContaining(['h-6.5', 'border', 'px-2.5', 'gap-[7px]', 'rounded-control', 'caption', 'font-medium', '[&_svg]:size-3.5']))
  })

  it('differs for the roomy tier in its height only', () => {
    const roomy = classes(CHIP_FORM_ROOMY)
    expect(roomy).toContain('h-7.5')
    expect(roomy).not.toContain('h-6.5')
    expect(classes(CHIP_FORM).filter(entry => entry !== 'h-6.5').sort()).toEqual(roomy.filter(entry => entry !== 'h-7.5').sort())
  })

  it('is on in the tint of its meaning, per level of the pressure scale, pressed or shown as on while read-only', () => {
    expect(CHIP_ON).toBe('state-tinted tint-primary')
    expect(Object.values(CHIP_ON_PRESSURE)).toEqual([1, 2, 3, 4, 5].map(level => `aria-pressed:tint-pressure-${level} data-active:tint-pressure-${level}`))
  })

  it('has a well that is 24 px square inside the 26 px control and never shrinks, and a faint chevron', () => {
    expect(classes(CHIP_WELL_SIZE)).toEqual(expect.arrayContaining(['size-6', 'aspect-square', 'shrink-0']))
    expect(classes(CHIP_WELL)).toEqual(expect.arrayContaining(['surface-sunken', 'size-6']))
    expect(CHIP_CHEVRON).toContain('text-faint')
  })
})

describe('one definition of the chip geometry', () => {
  const root = join(__dirname, '..')
  const sources = (dir: string): string[] =>
    readdirSync(dir).flatMap(name => {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) return sources(path)
      return /\.(ts|tsx)$/.test(name) && !/\.(test|stories)\./.test(name) ? [path] : []
    })

  it('is written nowhere but in chip-form.ts', () => {
    const own = join(root, 'internal', 'chip-form.ts')
    const offenders = sources(root)
      .filter(path => path !== own)
      .filter(path => /gap-\[7px\]/.test(readFileSync(path, 'utf8')))
      .map(path => relative(root, path))
    expect(offenders).toEqual([])
  })
})
