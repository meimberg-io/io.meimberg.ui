import {RuleTester} from 'eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {ecmaVersion: 2022, sourceType: 'module', parserOptions: {ecmaFeatures: {jsx: true}}},
})

const err = token => ({messageId: 'rawMotion', data: {token}})

tester.run('no-raw-motion', plugin.rules['no-raw-motion'], {
  valid: [
    `const a = 'transition-colors'`,
    `const a = cn('rounded-md transition-opacity hover:opacity-100')`,
    `const a = 'motion-overlay data-[state=open]:animate-in'`,
    `const a = 'animate-spin'`,
    `const a = 'The duration of the request is short, so it eases in.'`,
    `const a = 'ease-enter ease-exit ease-move'`,
    'const a = `motion-layout ${open ? "w-64" : "w-0"}`',
    `const a = 'transition-[width] motion-layout'`,
  ],
  invalid: [
    {code: `const a = 'duration-200'`, errors: [err('duration-200')]},
    {code: `const a = 'duration-[250ms]'`, errors: [err('duration-[250ms]')]},
    {code: `const a = 'ease-linear'`, errors: [err('ease-linear')]},
    {code: `const a = 'ease-in'`, errors: [err('ease-in')]},
    {code: `const a = 'ease-out'`, errors: [err('ease-out')]},
    {code: `const a = 'ease-in-out'`, errors: [err('ease-in-out')]},
    {code: `const a = 'ease-[cubic-bezier(0.4,1.2,0.5,1)]'`, errors: [err('ease-[cubic-bezier(0.4,1.2,0.5,1)]')]},
    {code: `const a = 'transition-all'`, errors: [err('transition-all')]},
    {code: `const a = 'p-2 hover:duration-200'`, errors: [err('duration-200')]},
    {code: `const a = 'data-[state=open]:duration-300'`, errors: [err('duration-300')]},
    {code: `const a = 'md:ease-out'`, errors: [err('ease-out')]},
    {code: `const a = cn('rounded transition-all', open && 'duration-150')`, errors: [err('transition-all'), err('duration-150')]},
    {code: 'const a = `flex transition-all ${x} ease-linear`', errors: [err('transition-all'), err('ease-linear')]},
    {code: `export default () => <div className="transition-colors duration-200" />`, errors: [err('duration-200')]},
  ],
})
