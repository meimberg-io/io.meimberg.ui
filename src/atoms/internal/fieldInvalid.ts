// The error state of an input box: the border and the focus ring in the
// destructive colour. `--destructive` holds 3:1 against the field surfaces
// (`--card`, `--background`, `--popover`) in every theme, which
// `fieldInvalid.test.ts` computes from the token files.
//
// Every class is a full literal, so Tailwind finds it in the source. Each one
// combines the invalid state with the state of `field-shell` and `focus-ring`
// it replaces (hover, keyboard focus, open), so it wins by specificity and not
// by the order the utilities are emitted in. A focused invalid field draws a
// second destructive line outside its border: the border alone does not change
// on focus, the thicker line does.

/** For a control that carries `aria-invalid="true"` itself: an input, a textarea, a trigger button. */
export const FIELD_INVALID_CLASS = [
  'aria-invalid:border-destructive',
  'aria-invalid:hover:border-destructive',
  'aria-invalid:focus-visible:border-destructive',
  'aria-invalid:focus-visible:shadow-[0_0_0_1.5px_var(--destructive),0_0_0_4.5px_color-mix(in_srgb,var(--destructive)_15%,transparent)]',
  'aria-invalid:data-[state=open]:border-destructive',
  'aria-invalid:data-[state=open]:shadow-[0_0_0_1.5px_var(--destructive),0_0_0_4.5px_color-mix(in_srgb,var(--destructive)_15%,transparent)]',
  'aria-invalid:data-[open=true]:border-destructive',
  'aria-invalid:data-[open=true]:shadow-[0_0_0_1.5px_var(--destructive),0_0_0_4.5px_color-mix(in_srgb,var(--destructive)_15%,transparent)]',
].join(' ')

/**
 * For a frame whose control lies inside it and that marks itself with `data-invalid`, e.g. the box of chips around
 * the text input of `TagInput` or the frame of the Markdown editor. The ring stands while the frame says its control
 * holds the focus (`data-open="true"`), as `focus-ring` draws it for a valid frame.
 */
export const FIELD_INVALID_FRAME_CLASS = [
  'data-invalid:border-destructive',
  'data-invalid:hover:border-destructive',
  'data-invalid:data-[open=true]:border-destructive',
  'data-invalid:data-[open=true]:shadow-[0_0_0_1.5px_var(--destructive),0_0_0_4.5px_color-mix(in_srgb,var(--destructive)_15%,transparent)]',
].join(' ')
