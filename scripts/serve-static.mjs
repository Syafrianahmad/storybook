// A tiny static server for storybook-static/, so no dev server is needed (and CI can run it).
// Used by check-browser.mjs and shots-intro.mjs. It listens on a free port on 127.0.0.1 that the system picks.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'

const ROOT = resolve('storybook-static')
// Only the types storybook-static/ ships (listed with find); any other extension is served as octet-stream.
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

export function serve() {
  if (!existsSync(join(ROOT, 'iframe.html'))) {
    console.error('storybook-static/ not found. Run "npm run build-storybook" first, or pass --url.')
    process.exit(2)
  }
  const server = createServer((req, res) => {
    // %E0%A4%A is not valid UTF-8: decodeURIComponent throws, and an uncaught throw here kills the whole run.
    let path
    try {
      path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname))
    } catch {
      res.writeHead(400).end('bad request')
      return
    }
    const file = join(ROOT, path === '/' ? 'index.html' : path)
    // normalize() already drops '..'; ROOT + sep is a second guard, since a bare prefix match would accept storybook-static-old.
    if (!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end('not found')
      return
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
  })
  return new Promise((done) =>
    server.listen(0, '127.0.0.1', () => done({ server, url: `http://127.0.0.1:${server.address().port}` })),
  )
}
