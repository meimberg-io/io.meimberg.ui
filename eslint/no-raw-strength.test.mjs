import {RuleTester} from 'eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {ecmaVersion: 2022, sourceType: 'module', parserOptions: {ecmaFeatures: {jsx: true}}},
})

const err = token => ({messageId: 'rawStrength', data: {token}})

tester.run('no-raw-strength', plugin.rules['no-raw-strength'], {
  valid: [
    `const a = cn('state-tinted tint-primary')`,
    `const a = cn('state-soft tint-context-teal hover:state-hover')`,
    // An app's own tint is a utility of its CSS, named like the tints of the library.
    `const a = cn('state-tinted tint-harbour', open && 'state-soft tint-acme-forest')`,
    `const a = cn('bg-primary text-primary-foreground border-border')`,
    `const a = cn('bg-card text-muted-foreground line-subtle text-faint')`,
    // Fractions and sizes are no strengths.
    `const a = cn('w-1/2 h-1/3 -translate-x-1/2 top-1/2')`,
    `const a = cn('text-sm/6 text-base/7')`,
    `const a = cn('slide-in-from-left-1/2 slide-out-to-right-1/2')`,
    // Arbitrary values that are no colour.
    `const a = cn('bg-[var(--check)] text-[11px] border-[1.5px] shadow-[0_4px_12px_var(--shadow)]')`,
    `const a = cn('bg-[linear-gradient(90deg,var(--check)_50%,transparent_50%)]')`,
    `export default () => <div className="ring-focus ring-2 inset-ring-2 pressed-ring" />`,
    // Strings that are not class lists.
    `const a = 'bg-primary/10 is what the old badge used'`,
    `const a = {note: 'bg-primary/10, border-x/30'}`,
    `const a = {note: 'the old badge used bg-primary/10'}`,
    `const a = other('bg-primary/10')`,
    `export default () => <p>{'bg-primary/10'}</p>`,
    `export default () => <Chart color="bg-primary/10" />`,
  ],
  invalid: [
    {code: `const a = cn('bg-primary/10')`, errors: [err('bg-primary/10')]},
    {code: `const a = cn('border-success/30 text-success-text')`, errors: [err('border-success/30')]},
    {code: `const a = cn('hover:bg-accent/40')`, errors: [err('hover:bg-accent/40')]},
    {code: `const a = cn('focus-visible:ring-ring/50')`, errors: [err('focus-visible:ring-ring/50')]},
    {code: `const a = cn('md:group-hover:bg-foreground/10')`, errors: [err('md:group-hover:bg-foreground/10')]},
    {code: `const a = cn('aria-pressed:bg-accent/60')`, errors: [err('aria-pressed:bg-accent/60')]},
    {code: `const a = cn('data-[state=open]:bg-accent/40')`, errors: [err('data-[state=open]:bg-accent/40')]},
    {code: `const a = cn('!bg-primary/10')`, errors: [err('!bg-primary/10')]},
    {code: `const a = cn('border-x-primary/20 inset-ring-primary-foreground/25')`, errors: [err('border-x-primary/20'), err('inset-ring-primary-foreground/25')]},
    {code: `const a = cn('bg-black/80')`, errors: [err('bg-black/80')]},
    {code: `const a = cn('bg-primary/[0.12]')`, errors: [err('bg-primary/[0.12]')]},
    // A colour value of its own.
    {code: `const a = cn('bg-[color-mix(in_srgb,var(--pressure-1)_10%,var(--card))]')`, errors: [err('bg-[color-mix(in_srgb,var(--pressure-1)_10%,var(--card))]')]},
    {code: `const a = cn('border-[#e5e5e5]')`, errors: [err('border-[#e5e5e5]')]},
    {code: `const a = cn('text-[hsl(220_10%_40%)]')`, errors: [err('text-[hsl(220_10%_40%)]')]},
    {code: `const a = cn('shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_10%,transparent)]')`, errors: [err('shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_10%,transparent)]')]},
    // Class contexts: className, helpers, conditionals and template literals.
    {code: `export default () => <div className="bg-primary/10" />`, errors: [err('bg-primary/10')]},
    {code: `export default () => <div className={cn(open && 'bg-primary/10', 'p-2')} />`, errors: [err('bg-primary/10')]},
    {code: 'const a = cn(`bg-primary/10 ${x}`)', errors: [err('bg-primary/10')]},
    {code: `const a = cva('p-2', {variants: {tone: {primary: 'bg-primary/10'}}})`, errors: [err('bg-primary/10')]},
    // A constant that holds a class list.
    {code: `const ACTIVE = 'border-primary/30 bg-primary/10 text-primary-text'`, errors: [err('border-primary/30'), err('bg-primary/10')]},
    {code: `const TONES = {primary: 'bg-primary/15 text-primary-text'}`, errors: [err('bg-primary/15')]},
    {code: `const TONES = ['border-warning/30 flex']`, errors: [err('border-warning/30')]},
    {code: `const a = active ? 'bg-primary/10' : 'bg-card'`, errors: [err('bg-primary/10')]},
    // A test file names its classes as plain strings; a class context still counts there.
    {code: `export default () => <div className="bg-primary/10" />`, filename: 'a.test.tsx', errors: [err('bg-primary/10')]},
  ],
})

tester.run('no-raw-strength in a test file', plugin.rules['no-raw-strength'], {
  valid: [
    {code: `expect(el).toHaveClass('bg-primary/10')`, filename: 'a.test.tsx'},
    {code: `expect(el.className).toContain('border-primary/30')`, filename: 'a.test.tsx'},
  ],
  invalid: [],
})
