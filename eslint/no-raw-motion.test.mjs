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
    `const a = cn('transition-colors')`,
    `const a = cn('rounded-md transition-opacity hover:opacity-100')`,
    `const a = cn('motion-overlay data-[state=open]:animate-in')`,
    `const a = cn('animate-spin')`,
    `const a = cn('ease-enter ease-exit ease-move')`,
    'const a = cn(`motion-layout ${open ? "w-64" : "w-0"}`)',
    `const a = cn('transition-[width] motion-layout')`,
    `export default () => <div className="transition-colors motion-feedback" />`,
    // Literals outside a class context.
    `const a = 'duration-200'`,
    `const a = {easing: 'ease-in-out'}`,
    `const a = {transition: 'opacity 200ms ease-out'}`,
    `export default () => <Chart animationEasing="ease-out" />`,
    `export default () => <Chart easing={'ease-in-out'} />`,
    `const a = 'The duration of the request is short, so it eases in.'`,
    `const a = other('duration-200')`,
    `export default () => <div className="p-2">{'duration-200'}</div>`,
  ],
  invalid: [
    {code: `const a = cn('duration-200')`, errors: [err('duration-200')]},
    {code: `const a = cn('duration-[250ms]')`, errors: [err('duration-[250ms]')]},
    {code: `const a = cn('ease-linear')`, errors: [err('ease-linear')]},
    {code: `const a = cn('ease-in')`, errors: [err('ease-in')]},
    {code: `const a = cn('ease-out')`, errors: [err('ease-out')]},
    {code: `const a = cn('ease-in-out')`, errors: [err('ease-in-out')]},
    {code: `const a = cn('ease-[cubic-bezier(0.4,1.2,0.5,1)]')`, errors: [err('ease-[cubic-bezier(0.4,1.2,0.5,1)]')]},
    {code: `const a = cn('transition-all')`, errors: [err('transition-all')]},
    {code: `const a = cn('p-2 hover:duration-200')`, errors: [err('duration-200')]},
    {code: `const a = cn('data-[state=open]:duration-300')`, errors: [err('duration-300')]},
    {code: `const a = cn('md:ease-out')`, errors: [err('ease-out')]},
    {code: `const a = cn('rounded transition-all', open && 'duration-150')`, errors: [err('transition-all'), err('duration-150')]},
    {code: 'const a = cn(`flex transition-all ${x} ease-linear`)', errors: [err('transition-all'), err('ease-linear')]},
    {code: `export default () => <div className="transition-colors duration-200" />`, errors: [err('duration-200')]},
    {code: `export default () => <div class="ease-out" />`, errors: [err('ease-out')]},
    {code: 'export default () => <div className={`flex ${x} duration-200`} />', errors: [err('duration-200')]},
    {code: `export default () => <div className={open ? 'duration-200' : 'p-2'} />`, errors: [err('duration-200')]},
    // Important modifier before or after the class.
    {code: `const a = cn('!duration-200')`, errors: [err('duration-200')]},
    {code: `const a = cn('duration-200!')`, errors: [err('duration-200')]},
    {code: `const a = cn('transition-all!')`, errors: [err('transition-all')]},
    {code: `const a = cn('hover:!ease-in-out')`, errors: [err('ease-in-out')]},
    // v4 variable form.
    {code: `const a = cn('duration-(--x)')`, errors: [err('duration-(--x)')]},
    {code: `const a = cn('ease-(--x)')`, errors: [err('ease-(--x)')]},
    // Every class helper, at any depth.
    {code: `const a = clsx('duration-200')`, errors: [err('duration-200')]},
    {code: `const a = twMerge('duration-200')`, errors: [err('duration-200')]},
    {code: `const a = twJoin('duration-200')`, errors: [err('duration-200')]},
    {code: `const a = cva('duration-200', {variants: {}})`, errors: [err('duration-200')]},
    {code: `const a = cva('p-2', {variants: {size: {sm: 'ease-out'}}})`, errors: [err('ease-out')]},
    {code: `const a = cn(['p-2', ['duration-200']])`, errors: [err('duration-200')]},
    {code: `const a = cn({'duration-200': open})`, errors: [err('duration-200')]},
    {code: `const a = cn(open && {'ease-out': true})`, errors: [err('ease-out')]},
  ],
})
