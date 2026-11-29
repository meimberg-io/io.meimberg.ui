import {RuleTester} from 'eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {ecmaVersion: 2022, sourceType: 'module', parserOptions: {ecmaFeatures: {jsx: true}}},
})

const err = tone => ({messageId: 'toneText', data: {tone}})

tester.run('no-raw-tone-text', plugin.rules['no-raw-tone-text'], {
  valid: [
    `const a = cn('text-success-text')`,
    `const a = cn('text-primary-foreground bg-primary')`,
    `const a = cn('bg-success/10 text-success-text')`,
    `const a = cn('hover:text-destructive-text/80')`,
    `const a = cn('border-warning bg-warning/15 fill-warning stroke-info')`,
    `const a = cn('text-foreground text-muted-foreground')`,
    `const a = cn('text-primaryish')`,
    `const a = cn('my-text-primary')`,
    `export default () => <div className="text-info-text" />`,
    // Literals outside a class context.
    `const a = 'text-success'`,
    `const a = {tone: 'text-warning'}`,
    `expect(svg.getAttribute('class')).toContain('text-primary')`,
    `const cell = row.querySelector('[class*="text-destructive"]')`,
    `export default () => <Chart color="text-success" />`,
    `export default () => <p>{'text-success'}</p>`,
  ],
  invalid: [
    {code: `const a = cn('text-primary')`, errors: [err('primary')], output: `const a = cn('text-primary-text')`},
    {code: `const a = cn('text-success')`, errors: [err('success')], output: `const a = cn('text-success-text')`},
    {code: `const a = cn('text-warning')`, errors: [err('warning')], output: `const a = cn('text-warning-text')`},
    {code: `const a = cn('text-info')`, errors: [err('info')], output: `const a = cn('text-info-text')`},
    {code: `const a = cn('text-destructive')`, errors: [err('destructive')], output: `const a = cn('text-destructive-text')`},
    // Variants, opacity and the important modifier keep their place.
    {code: `const a = cn('hover:text-primary/80')`, errors: [err('primary')], output: `const a = cn('hover:text-primary-text/80')`},
    {code: `const a = cn('md:group-hover:text-info')`, errors: [err('info')], output: `const a = cn('md:group-hover:text-info-text')`},
    {code: `const a = cn('!text-success')`, errors: [err('success')], output: `const a = cn('!text-success-text')`},
    {code: `const a = cn('text-success!')`, errors: [err('success')], output: `const a = cn('text-success-text!')`},
    {code: `const a = cn('placeholder:text-warning')`, errors: [err('warning')], output: `const a = cn('placeholder:text-warning-text')`},
    // Several in one literal, beside allowed tone classes.
    {
      code: `const a = cn('bg-success/10 text-success border-destructive text-destructive')`,
      errors: [err('success'), err('destructive')],
      output: `const a = cn('bg-success/10 text-success-text border-destructive text-destructive-text')`,
    },
    // JSX attributes, templates and every class helper at any depth.
    {
      code: `export default () => <Star aria-hidden className="size-4 text-warning" />`,
      errors: [err('warning')],
      output: `export default () => <Star aria-hidden className="size-4 text-warning-text" />`,
    },
    {
      code: `export default () => <div class="text-info" />`,
      errors: [err('info')],
      output: `export default () => <div class="text-info-text" />`,
    },
    {
      code: 'export default () => <span className={`flex ${x} text-success`} />',
      errors: [err('success')],
      output: 'export default () => <span className={`flex ${x} text-success-text`} />',
    },
    {
      code: `export default () => <span className={ok ? 'text-success' : 'text-destructive'} />`,
      errors: [err('success'), err('destructive')],
      output: `export default () => <span className={ok ? 'text-success-text' : 'text-destructive-text'} />`,
    },
    {code: `const a = clsx('text-primary')`, errors: [err('primary')], output: `const a = clsx('text-primary-text')`},
    {code: `const a = twMerge('text-primary')`, errors: [err('primary')], output: `const a = twMerge('text-primary-text')`},
    {code: `const a = twJoin('text-primary')`, errors: [err('primary')], output: `const a = twJoin('text-primary-text')`},
    {
      code: `const a = cva('p-2', {variants: {tone: {ok: 'text-success'}}})`,
      errors: [err('success')],
      output: `const a = cva('p-2', {variants: {tone: {ok: 'text-success-text'}}})`,
    },
    {code: `const a = cn({'text-warning': late})`, errors: [err('warning')], output: `const a = cn({'text-warning-text': late})`},
    {code: `const a = cn(['p-2', ['text-info']])`, errors: [err('info')], output: `const a = cn(['p-2', ['text-info-text']])`},
  ],
})
