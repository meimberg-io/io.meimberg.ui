// Walks the record page and the form "Anfrage anlegen" of the built starter in Chromium and fails when an answer of
// a server action does not reach its field, when a step does not land where it should, or on any page or console
// error. It shows that the forms bind to server actions in a real Next build, not only in the library's tests, and
// that the keys of the page and the command palette with the app's records search work there too, and that an
// address no route takes answers 404 inside the frame of the app.
//
//   node check-record.mjs                  after `pnpm build`; starts `next start` itself, with a fresh store
//   BASE_URL=http://localhost:3000 node …  checks a running server instead (e.g. `next dev`)

import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'

const PORT = Number(process.env.PORT ?? 3192)
const TIMEOUT = 15_000

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function waitForServer(url) {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // not listening yet
    }
    await sleep(500)
  }
  throw new Error(`${url} did not answer`)
}

let nextServer = null
let baseUrl = process.env.BASE_URL
if (!baseUrl) {
  baseUrl = `http://localhost:${PORT}`
  const taken = await fetch(baseUrl).then(() => true, () => false)
  if (taken) throw new Error(`port ${PORT} is taken; stop that server or set PORT`)
  const next = fileURLToPath(import.meta.resolve('next/dist/bin/next'))
  nextServer = spawn(process.execPath, [next, 'start', '-p', String(PORT)], {stdio: 'ignore'})
}
await waitForServer(`${baseUrl}/requests`)

const browser = await chromium.launch()
const page = await browser.newPage({viewport: {width: 1400, height: 1000}})
page.setDefaultTimeout(TIMEOUT)
const errors = []
page.on('pageerror', error => errors.push(`page error: ${error.message}`))
page.on('console', message => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`)
})

const steps = []
async function step(name, run) {
  await run()
  if (errors.length > 0) throw new Error(`${name}: ${errors.join('\n')}`)
  steps.push(name)
  console.log(`ok   ${name}`)
}

/** Waits until a save of the record page is through: no field of the page says "saving" any more. */
async function settled() {
  await page.waitForFunction(() => !document.body.innerText.includes('Speichert'))
}

try {
  await step('a row of the list is a link to its record page with the list address in `from`', async () => {
    await page.goto(`${baseUrl}/requests?view=urgent`)
    const opener = page.getByRole('main').getByRole('row').nth(1).getByRole('link').first()
    const title = (await opener.innerText()).trim()
    const href = await opener.getAttribute('href')
    if (!/^\/requests\/A-\d+\?from=view%3Durgent$/.test(href ?? '')) throw new Error(`the row links to ${href}`)
    await opener.click()
    await page.waitForURL(/\/requests\/A-\d+\?from=view%3Durgent/)
    await page.getByRole('heading', {level: 1, name: title}).waitFor()
    const back = await page.getByRole('main').getByRole('link', {name: 'Anfragen'}).getAttribute('href')
    if (back !== '/requests?view=urgent') throw new Error(`back leads to ${back}`)
    await page.getByText(/^1 \/ \d+$/).waitFor()
  })

  const aside = page.getByRole('complementary', {name: 'Eigenschaften'})
  const details = page.getByRole('region', {name: 'Details'})

  await step('an error only the server finds stands at the field and the attempted value stays', async () => {
    await page.goto(`${baseUrl}/requests/A-101`)
    await aside.getByRole('button', {name: 'Team bearbeiten'}).getByText('Service Desk').waitFor()
    await aside.getByRole('button', {name: 'Zuständig bearbeiten'}).click()
    await aside.getByRole('combobox', {name: 'Zuständig'}).click()
    await page.getByRole('option', {name: 'Leyla Demir'}).click()
    await aside.getByText('Leyla Demir arbeitet nicht im Team Service Desk.').waitFor()
    await aside.getByText('Leyla Demir', {exact: true}).waitFor()
  })

  await step('a valid value saves, clears the error and enters the history', async () => {
    await aside.getByRole('button', {name: 'Zuständig bearbeiten'}).click()
    await aside.getByRole('combobox', {name: 'Zuständig'}).click()
    await page.getByRole('option', {name: 'Greta Hofmann'}).click()
    await settled()
    await aside.getByText('Leyla Demir arbeitet nicht im Team Service Desk.').waitFor({state: 'detached'})
    await page.getByRole('region', {name: 'Verlauf'}).getByText('Greta Hofmann').first().waitFor()
  })

  await step('an error of the schema stands at the field, a field action repairs it', async () => {
    await details.getByRole('button', {name: 'Leeren'}).click()
    await details.getByText('Geben Sie an, bis wann die Anfrage erledigt sein soll.').waitFor()
    await details.getByRole('button', {name: 'Heute'}).click()
    await settled()
    await details.getByText('Geben Sie an, bis wann die Anfrage erledigt sein soll.').waitFor({state: 'detached'})
  })

  const form = page.getByRole('form', {name: 'Anfrage anlegen'})
  const submit = form.getByRole('button', {name: 'Anfrage anlegen'})

  await step('the form shows the errors of the schema before it sends anything', async () => {
    await page.goto(`${baseUrl}/requests`)
    await page.getByRole('link', {name: 'Neue Anfrage'}).click()
    await page.waitForURL(/\/requests\/new$/)
    await submit.click()
    await form.getByText('Beschreiben Sie die Anfrage in ein paar Worten.').first().waitFor()
    await form.getByText('Wählen Sie ein Team.').first().waitFor()
  })

  await step('an error only the server finds stands at the field of the form', async () => {
    await form.getByRole('textbox', {name: 'Titel'}).fill('Toner tauschen, Empfang')
    await form.getByRole('button', {name: 'Heute'}).click()
    await form.getByRole('combobox', {name: 'Team'}).click()
    await page.getByRole('option', {name: 'Netzwerk'}).click()
    await form.getByRole('textbox', {name: 'Aufwand'}).fill('1:30')
    await form.getByRole('textbox', {name: 'Kosten'}).fill('120')
    await form.getByRole('textbox', {name: 'Kosten'}).press('Tab')
    await submit.click()
    await form.getByText(/^Die offene Anfrage A-\d+ hat denselben Titel\.$/).first().waitFor()
    if (!page.url().endsWith('/requests/new')) throw new Error(`left the form for ${page.url()}`)
  })

  await step('a valid request is created and its record page opens', async () => {
    await form.getByRole('textbox', {name: 'Titel'}).fill('Drucker im Labor anschließen')
    await submit.click()
    await page.waitForURL(/\/requests\/A-\d+$/)
    await page.getByRole('heading', {level: 1, name: 'Drucker im Labor anschließen'}).waitFor()
    await aside.getByText('Netzwerk').waitFor()
  })

  await step('C on the list opens the form through the action that creates a request', async () => {
    await page.goto(`${baseUrl}/requests`)
    await page.getByRole('heading', {level: 1, name: 'Anfragen'}).waitFor()
    // The page takes its keys once it has hydrated; a key pressed before that is lost, so it is pressed again.
    for (let attempt = 0; !page.url().endsWith('/requests/new'); attempt++) {
      if (attempt === 15) throw new Error('C did not open the form')
      await page.keyboard.press('c')
      await page.waitForURL(/\/requests\/new$/, {timeout: 1_000}).catch(() => {})
    }
    await page.getByRole('heading', {level: 1, name: 'Anfrage anlegen'}).waitFor()
  })

  await step('the command palette finds the new request through the search endpoint and opens it', async () => {
    await page.keyboard.press('ControlOrMeta+k')
    const palette = page.getByRole('dialog', {name: 'Befehlspalette'})
    await palette.getByRole('combobox').fill('Drucker im Labor')
    await palette.getByRole('option', {name: /Drucker im Labor anschließen/}).waitFor()
    await page.keyboard.press('Enter')
    await page.waitForURL(/\/requests\/A-\d+$/)
    await page.getByRole('heading', {level: 1, name: 'Drucker im Labor anschließen'}).waitFor()
  })

  await step('an address the app does not know answers 404 inside the frame and leads to the start page', async () => {
    const response = await page.goto(`${baseUrl}/gibt-es-nicht`)
    if (response?.status() !== 404) throw new Error(`the address answers ${response?.status()}`)
    await page.getByRole('main').getByRole('heading', {level: 2, name: 'Seite nicht gefunden'}).waitFor()
    await page.getByRole('link', {name: 'Anfragen', exact: true}).first().waitFor()
    const home = await page.getByRole('main').getByRole('link', {name: 'Zur Startseite'}).getAttribute('href')
    if (home !== '/') throw new Error(`the way to the start leads to ${home}`)
    // The browser reports the 404 of the document itself; it is the answer this step expects.
    for (let index = errors.length - 1; index >= 0; index--) {
      if (/Failed to load resource: .*404/.test(errors[index])) errors.splice(index, 1)
    }
  })
} catch (error) {
  console.error(`\nfail ${error.message.split('\n').slice(0, 30).join('\n     ')}`)
  process.exitCode = 1
} finally {
  await browser.close()
  nextServer?.kill()
}

if (process.exitCode !== 1) console.log(`\nAll ${steps.length} steps of the record page, the form, the keyboard and the missing address passed.`)
