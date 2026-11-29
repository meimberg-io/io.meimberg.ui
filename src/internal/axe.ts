import axe from 'axe-core'

/** A rule axe reported, with the elements it found, each as its CSS selector. */
export interface AxeFinding {
  id: string
  targets: string[]
}

// `region` is off as in the visual run: a component renders without the
// landmarks of a page. `color-contrast` needs layout and colours, which jsdom
// does not compute.
const DISABLED_RULES = ['region', 'color-contrast']

/** The axe findings in `context` (default: the whole document), for tests in jsdom. */
export async function axeFindings(context: Element | Document = document): Promise<AxeFinding[]> {
  const rules = Object.fromEntries(DISABLED_RULES.map(rule => [rule, {enabled: false}]))
  const result = await axe.run(context, {rules, resultTypes: ['violations']})
  return result.violations.map(violation => ({id: violation.id, targets: violation.nodes.map(node => node.target.join(' '))}))
}
