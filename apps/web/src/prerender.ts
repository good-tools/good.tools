// After `vite build`: writes dist/<tool>.html for every tool (its own title, description,
// canonical URL and share image, so crawlers and link previews see the tool rather than the
// generic app shell), dist/404.html, and the 1200×630 share images in dist/og/.
// Cloudflare and the Go server (services/api) serve /<tool> from <tool>.html.
// Run with: bun src/prerender.ts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { initWasm, Resvg } from '@resvg/resvg-wasm'
import { tools } from '@/config/tools.config'
import { homeMeta, type PageMeta, toolMeta } from '@/lib/seo'

const dist = path.resolve(import.meta.dirname, '../dist')
const shell = readFileSync(path.join(dist, 'index.html'), 'utf8')
const META = /<!-- page-meta:[\s\S]*?<!-- \/page-meta -->/
if (!META.test(shell)) throw new Error('index.html has no <!-- page-meta --> block')
// index.html carries the home page's meta itself; it must match homeMeta (used by src/pages/Home.tsx)
if (![homeMeta.title, homeMeta.description, homeMeta.image].every((v) => shell.includes(v)))
  throw new Error('index.html page-meta is out of date with homeMeta in src/lib/seo.ts')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function metaTags(m: PageMeta) {
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${m.url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="good.tools" />',
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${m.url}" />`,
    `<meta property="og:image" content="${m.image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ')
}

/** The shell with `head` in place of the page-meta block and `body` inside #root (React replaces it on load) */
const page = (head: string, body: string) =>
  shell.replace(META, () => head).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)

// Share images: monochrome cards drawn from SVG. pdf.js ships Liberation Sans, so no extra font files.
const require = createRequire(import.meta.url)
await initWasm(readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm')))
const fontBuffers = ['Regular', 'Bold'].map((w) =>
  readFileSync(require.resolve(`pdfjs-dist/standard_fonts/LiberationSans-${w}.ttf`)),
)

/** Greedy word wrap by an average glyph width (Liberation Sans is ~0.53em), at most `max` lines */
function wrap(text: string, size: number, width: number, max: number) {
  const perLine = Math.floor(width / (size * 0.53))
  const lines: string[] = []
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1)
    if (last !== undefined && `${last} ${word}`.length <= perLine) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  if (lines.length > max) lines.splice(max, Infinity, `${lines[max - 1]}…`)
  return lines.slice(0, max)
}

function card(title: string, description: string, footer: string) {
  // A title that wraps is set smaller; the description gets the lines left above the footer rule
  const oneLine = wrap(title, 76, 1040, 2).length === 1
  const [size, lh] = oneLine ? [76, 88] : [62, 74]
  const titleLines = wrap(title, size, 1040, 2)
  const descTop = 250 + (titleLines.length - 1) * lh + 76
  const descLines = wrap(description, 36, 1040, Math.floor((460 - descTop) / 50) + 1)
  const text = (lines: string[], y: number, lh: number, attrs: string) =>
    lines.map((l, i) => `<text x="80" y="${y + i * lh}" ${attrs}>${esc(l)}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#0a0a0a"/>
<rect x="40" y="40" width="1120" height="550" fill="none" stroke="#262626" stroke-width="2"/>
<text x="80" y="128" font-size="34" font-weight="bold" fill="#fafafa">good.tools</text>
${text(titleLines, 250, lh, `font-size="${size}" font-weight="bold" fill="#fafafa"`)}
${text(descLines, descTop, 50, 'font-size="36" fill="#a3a3a3"')}
<line x1="80" y1="500" x2="1120" y2="500" stroke="#262626" stroke-width="2"/>
<text x="80" y="550" font-size="28" fill="#a3a3a3">${esc(footer)}</text>
</svg>`
  return new Resvg(svg, {
    font: { fontBuffers, loadSystemFonts: false, defaultFontFamily: 'Liberation Sans' },
  })
    .render()
    .asPng()
}

const LOCAL = 'Runs in your browser  ·  Nothing is uploaded  ·  Open source'
mkdirSync(path.join(dist, 'og'), { recursive: true })
writeFileSync(
  path.join(dist, 'og/home.png'),
  card('Free tools that run in your browser', 'PDFs, images, media, data and developer tools', LOCAL),
)

for (const tool of tools) {
  const m = toolMeta(tool)
  const body = `<main style="padding:12px;font:13px system-ui,sans-serif"><h1>${esc(tool.title)}</h1><p>${esc(m.description)}</p></main>`
  writeFileSync(path.join(dist, `${tool.path.slice(1)}.html`), page(metaTags(m), body))
  writeFileSync(
    path.join(dist, `og${tool.path}.png`),
    card(tool.title, tool.description, tool.online ? 'Online tool  ·  Open source' : LOCAL),
  )
}

// Served with a 404 status for unknown paths; the app then shows its not-found page
writeFileSync(
  path.join(dist, '404.html'),
  page('<title>Page not found · good.tools</title>\n    <meta name="robots" content="noindex" />', ''),
)

console.log(`prerender: ${tools.length} tool pages, ${tools.length + 1} share images, 404.html`)
