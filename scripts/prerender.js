// Writes the blog's pages as finished HTML into dist/, so search engines and link
// previews see each post without running JavaScript. In the browser, main.jsx
// then takes the HTML over (hydrates it) instead of drawing the page again.
//
// Runs after `vite build` and `vite build --ssr src/entry-server.jsx --outDir dist-ssr`.
// Vercel serves files before its catch-all rewrite, so dist/blog/<slug>/index.html wins over the SPA.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = `${root}dist`
const ssr = `${root}dist-ssr`
const { render, posts } = await import(`${ssr}/entry-server.js`)

// Social previews need absolute URLs. On Vercel the production domain is known at build time.
const host = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
const origin = host?.replace(/\/$/, '')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const pages = [
  {
    path: '/blog',
    title: 'Blog · Drawing from a Photo',
    description: 'Ideas, processes and practical guides for turning your work into something more.',
    image: posts[0]?.cover,
    type: 'website',
  },
  ...posts.map((p) => ({
    path: `/blog/${p.slug}`,
    title: `${p.title} · Drawing from a Photo`,
    description: p.excerpt,
    image: p.cover,
    type: 'article',
    published: p.date,
  })),
]

/** React emits <title>, <meta> and preload <link>s ahead of the page: they belong in <head>. */
function splitHoisted(html) {
  const lead = html.match(/^(?:<title>[^<]*<\/title>|<meta [^>]*\/?>|<link [^>]*\/?>)+/)?.[0] ?? ''
  return { hoisted: lead, body: html.slice(lead.length) }
}

function socialTags(page) {
  const tags = [
    ['og:type', page.type],
    ['og:site_name', 'Drawing from a Photo'],
    ['og:title', page.title.replace(/ · Drawing from a Photo$/, '')],
    ['og:description', page.description],
    page.published && ['article:published_time', page.published],
  ]
  const out = tags.filter(Boolean).map(([k, v]) => `<meta property="${k}" content="${esc(v)}" />`)
  if (origin) {
    out.push(`<link rel="canonical" href="${origin}${page.path}" />`, `<meta property="og:url" content="${origin}${page.path}" />`)
    if (page.image) {
      out.push(
        `<meta property="og:image" content="${origin}${page.image.src}" />`,
        `<meta property="og:image:width" content="${page.image.width}" />`,
        `<meta property="og:image:height" content="${page.image.height}" />`,
        `<meta property="og:image:alt" content="${esc(page.image.alt)}" />`,
      )
    }
  }
  out.push(`<meta name="twitter:card" content="${page.image && origin ? 'summary_large_image' : 'summary'}" />`)
  return out.join('\n    ')
}

const template = await readFile(`${dist}/index.html`, 'utf8')
for (const pattern of [/<title>[^<]*<\/title>/, /<meta name="description"[^>]*>/, /<div id="root"><\/div>/]) {
  if (!pattern.test(template)) throw new Error(`dist/index.html no longer contains ${pattern}`)
}

for (const page of pages) {
  const { hoisted, body } = splitHoisted(await render(page.path))
  if (!hoisted.includes('<title>')) throw new Error(`${page.path} rendered without a <title>`)
  const html = template
    .replace(/<title>[^<]*<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace('</head>', `  ${hoisted}\n    ${socialTags(page)}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
  const dir = `${dist}${page.path}`
  await mkdir(dir, { recursive: true })
  await writeFile(`${dir}/index.html`, html)
  console.log(`prerendered ${page.path}`)
}

await rm(ssr, { recursive: true, force: true })
if (!origin) console.log('No SITE_URL or VERCEL_PROJECT_PRODUCTION_URL: skipped canonical and og:image tags, which need absolute URLs.')
