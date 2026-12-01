// An invented app tint for the story and the contract test: what an app writes in its own CSS to give a tinted role
// a colour of its own. `@utility tint-harbour` is what a Tailwind v4 app writes; the story and the test use the class
// it compiles to.

/** The colours of the tint as HSL triples, light and dark: the colour, the readable text on its soft fill, the text on its solid fill. */
export const HARBOUR = {
  light: {c: [200, 60, 32], text: [200, 62, 24], on: [0, 0, 100]},
  dark: {c: [200, 52, 38], text: [200, 70, 74], on: [0, 0, 100]},
} as const

const hsl = ([h, s, l]: readonly number[]) => `hsl(${h} ${s}% ${l}%)`

/** The CSS of the tint: values per theme, then the utility that sets the three role properties. */
export const HARBOUR_CSS = `
:root {
  --harbour: ${hsl(HARBOUR.light.c)};
  --harbour-text: ${hsl(HARBOUR.light.text)};
  --harbour-on: ${hsl(HARBOUR.light.on)};
}
.dark {
  --harbour: ${hsl(HARBOUR.dark.c)};
  --harbour-text: ${hsl(HARBOUR.dark.text)};
  --harbour-on: ${hsl(HARBOUR.dark.on)};
}
.tint-harbour {
  --role-c: var(--harbour);
  --role-text: var(--harbour-text);
  --role-on: var(--harbour-on);
}
`
