// Renders the 3D category icons (models.js) to transparent 300x300 webp files with an installed Chrome or Edge.
//   node scripts/icons/render.mjs [--out dir] [name ...]     no names = every model
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const web = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const args = process.argv.slice(2)
const at = args.indexOf('--out')
const out = resolve(at < 0 ? join(web, 'src/assets/categories') : args.splice(at, 2)[1])
mkdirSync(out, { recursive: true })

const browser = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p))
if (!browser) throw new Error('Chrome or Edge not found; set CHROME_PATH')

const TYPES = { '.html': 'text/html', '.js': 'text/javascript' }
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (req.method === 'POST') {
    const chunks = []
    req.on('data', (c) => chunks.push(c)).on('end', () => {
      res.end()
      const body = Buffer.concat(chunks)
      if (url.pathname === '/save') {
        const name = url.searchParams.get('name')
        if (!/^[a-z0-9-]{1,32}$/.test(name)) return finish(1, `bad icon name ${name}`)
        writeFileSync(join(out, `${name}.webp`), body); console.log(name, body.length)
      } else finish(url.pathname === '/done' ? 0 : 1, body.toString())
    })
    return
  }
  const file = resolve(join(web, decodeURIComponent(url.pathname)))
  if (!file.startsWith(web + sep) || !TYPES[extname(file)] || !existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] }).end(readFileSync(file))
})
const profile = mkdtempSync(join(tmpdir(), 'mukky-icons-'))
let child
function finish(code, text) {
  if (text) console[code ? 'error' : 'log'](text)
  process.exitCode = code
  clearTimeout(timer); server.close(); server.closeAllConnections(); child?.kill()
  setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }) } catch { /* the browser may still hold it */ } }, 800)
}
const timer = setTimeout(() => finish(1, 'timed out'), 240_000)
server.listen(0, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${server.address().port}/scripts/icons/index.html?only=${args.join(',')}`
  child = spawn(browser, ['--headless=new', '--no-first-run', '--enable-unsafe-swiftshader', `--user-data-dir=${profile}`, url], { stdio: 'ignore' })
})
