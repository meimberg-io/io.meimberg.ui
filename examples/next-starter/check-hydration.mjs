// Loads the streaming route of the built starter again and again in Chromium and fails on any hydration error,
// page error or console error.
//
// Hydration races with the stream: the page's RSC rows arrive while React hydrates the frame. To hit that window
// on a fast machine the check slows the browser's CPU and serves each document through a proxy that holds every
// inline RSC script back for a random moment, as a slow network delivers a large page. One page is reused, so the
// scripts come from the cache and hydration starts early, as on a repeat visit.
//
//   node check-hydration.mjs                  after `pnpm build`; starts `next start` itself
//   BASE_URL=http://localhost:3000 node …     checks a running server instead (e.g. `next dev`)
//   LOADS=80 CPU=8 PAUSE=60 node …            more loads, slower CPU, longer pauses

import {spawn} from 'node:child_process'
import http from 'node:http'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'

const LOADS = Number(process.env.LOADS ?? 40)
const CPU = Number(process.env.CPU ?? 6)
const PAUSE = Number(process.env.PAUSE ?? 40)
const PORT = Number(process.env.PORT ?? 3190)
const ROUTE = '/streaming'
const RSC_SCRIPT = '<script>self.__next_f.push'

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

/** Serves `target` on `port`; HTML documents leave piece by piece, with a random pause before each RSC script. */
function startProxy(target, port) {
  const server = http.createServer((request, response) => {
    const upstream = http.request(
      target + request.url,
      {method: request.method, headers: {...request.headers, host: new URL(target).host, 'accept-encoding': 'identity'}},
      incoming => {
        const isHtml = (incoming.headers['content-type'] ?? '').includes('text/html')
        const headers = {...incoming.headers}
        if (isHtml) delete headers['content-length']
        response.writeHead(incoming.statusCode ?? 502, headers)
        if (!isHtml) {
          incoming.pipe(response)
          return
        }
        const pieces = []
        let buffer = ''
        let writing = false
        const drain = async () => {
          if (writing) return
          writing = true
          while (pieces.length > 0) {
            const piece = pieces.shift()
            if (piece === null) {
              response.end()
              break
            }
            response.write(piece)
            await sleep(Math.random() * PAUSE)
          }
          writing = false
        }
        incoming.setEncoding('utf8')
        incoming.on('data', chunk => {
          buffer += chunk
          let index
          while ((index = buffer.indexOf(RSC_SCRIPT, 1)) > 0) {
            pieces.push(buffer.slice(0, index))
            buffer = buffer.slice(index)
          }
          void drain()
        })
        incoming.on('end', () => {
          if (buffer) pieces.push(buffer)
          pieces.push(null)
          void drain()
        })
      },
    )
    upstream.on('error', error => response.destroy(error))
    request.pipe(upstream)
  })
  return new Promise(resolve => server.listen(port, () => resolve(server)))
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
await waitForServer(baseUrl + ROUTE)
const proxy = await startProxy(baseUrl, PORT + 1)

const browser = await chromium.launch()
const page = await browser.newPage({viewport: {width: 1280, height: 800}})
const cdp = await page.context().newCDPSession(page)
await cdp.send('Emulation.setCPUThrottlingRate', {rate: CPU})

let errors = []
page.on('pageerror', error => errors.push(`page error: ${error.message}`))
page.on('console', message => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`)
})

const failures = []
try {
  for (let load = 1; load <= LOADS; load++) {
    errors = []
    await page.goto(`http://localhost:${PORT + 1}${ROUTE}`)
    await page.getByText('Section 4').waitFor({timeout: 15_000})
    await sleep(300)
    if (errors.length > 0) failures.push({load, errors})
    console.log(`load ${load}/${LOADS}: ${errors.length === 0 ? 'ok' : `${errors.length} errors`}`)
  }
} finally {
  await browser.close()
  proxy.close()
  nextServer?.kill()
}

if (failures.length > 0) {
  console.error(`\n${failures.length} of ${LOADS} loads of ${ROUTE} failed. First failure (load ${failures[0].load}):`)
  for (const error of failures[0].errors) console.error(`  ${error.split('\n').slice(0, 30).join('\n  ')}`)
  process.exit(1)
}
console.log(`\nAll ${LOADS} loads of ${ROUTE} hydrated without errors.`)
