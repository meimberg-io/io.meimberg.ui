import {RuleTester} from 'eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {ecmaVersion: 2022, sourceType: 'module', parserOptions: {ecmaFeatures: {jsx: true}}},
})

const err = token => ({messageId: 'offScale', data: {token}})

tester.run('no-off-scale', plugin.rules['no-off-scale'], {
  valid: [
    `const a = cn('p-4 px-3 gap-2 gap-x-1.5 -mx-4 space-y-6 mt-0.5 py-12 m-auto')`,
    `const a = cn('caption body heading-3 rounded-md rounded-full rounded-sm')`,
    // Positions, sizes and arbitrary space are not judged here.
    `const a = cn('top-2.5 right-1.5 h-7 size-3.5 w-[420px] px-[var(--cell-padding-x)]')`,
    `export default () => <div className="md:p-6 hover:gap-3" />`,
    // Data that only looks like a class: ids, values, tokens named for a role.
    `const people = [{id: 'p-5', label: 'Emery'}, {id: 'p-10', label: 'Ole'}]`,
    `const a = cn('px-cell-x py-card-y p-01')`,
    // A test names the classes it expects.
    {code: `expect(el).toHaveClass('px-2.5')`, filename: 'x.test.tsx'},
  ],
  invalid: [
    {code: `const a = cn('px-2.5 gap-5')`, errors: [err('px-2.5'), err('gap-5')]},
    {code: `export default () => <div className="md:py-7 -mt-3.5" />`, errors: [err('md:py-7'), err('-mt-3.5')]},
    {code: `const a = cn('text-sm text-[13px]')`, errors: [err('text-sm'), err('text-[13px]')]},
    {code: `const a = cn('rounded-[5px]')`, errors: [err('rounded-[5px]')]},
  ],
})
