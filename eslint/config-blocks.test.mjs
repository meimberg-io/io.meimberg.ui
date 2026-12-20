import {describe, expect, it} from 'vitest'
import {colorRules, listRules, motionRules, plugin, recommended, serverComponentRules, zoneRules} from './index.mjs'

const ruleLevels = blocks => Object.fromEntries(blocks.flatMap(block => Object.entries(block.rules)))
const levelOf = setting => (Array.isArray(setting) ? setting[0] : setting)

describe('config blocks', () => {
  it('recommended registers the plugin and sets every rule of it but the opt-in rules to warn', () => {
    const rules = ruleLevels(recommended)
    expect(recommended[0].plugins.meimberg).toBe(plugin)
    const optIn = ['no-server-icon-props', 'no-off-scale']
    const pluginRules = Object.keys(plugin.rules).filter(rule => !optIn.includes(rule))
    for (const rule of pluginRules) expect(rules[`meimberg/${rule}`], rule).toBe('warn')
    for (const rule of optIn) expect(rules[`meimberg/${rule}`], rule).toBeUndefined()
  })

  it('the opt-in blocks set their rules to error for the files given', () => {
    const files = ['src/**/*.tsx']
    const blocks = {
      list: [listRules(files), ['no-free-list-slots', 'intro-is-passive', 'collection-needs-list', 'toolbar-only-in-list', 'no-raw-number-format']],
      zone: [zoneRules(files), ['no-own-buttons-in-zones', 'no-badge-beside-chip-fields']],
      motion: [motionRules(files), ['no-raw-motion']],
      color: [colorRules(files), ['no-raw-tone-text', 'no-raw-strength']],
      server: [serverComponentRules(files), ['no-server-icon-props']],
    }
    for (const [name, [block, expected]] of Object.entries(blocks)) {
      expect(block[0].files, name).toBe(files)
      const rules = ruleLevels(block)
      expect(Object.keys(rules).sort(), name).toEqual(expected.map(rule => `meimberg/${rule}`).sort())
      for (const setting of Object.values(rules)) expect(levelOf(setting), name).toBe('error')
    }
  })

  it('every rule an opt-in block sets is a rule of the plugin', () => {
    const blocks = [listRules([]), zoneRules([]), motionRules([]), colorRules([]), serverComponentRules([])]
    for (const rule of Object.keys(ruleLevels(blocks.flat()))) {
      expect(plugin.rules[rule.replace('meimberg/', '')], rule).toBeDefined()
    }
  })

  it('the list and zone blocks pass the sources on to their rules', () => {
    const sources = ['^@meimberg/ui$', '^\\.{1,2}/']
    for (const block of [listRules([], {sources}), zoneRules([], {sources})]) {
      for (const [rule, setting] of Object.entries(block[0].rules)) {
        if (rule === 'meimberg/no-raw-number-format') continue
        expect(setting, rule).toEqual(['error', {sources}])
      }
    }
  })
})
