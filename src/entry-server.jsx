import { prerender } from 'react-dom/static'
import { StaticRouter } from 'react-router'
import App from '@/App'

export { posts } from '@/pages/blog/posts'

/**
 * The app's HTML at `url`, with every lazy part loaded. Used by scripts/prerender.js at build time.
 * React would move large sections into hidden blocks that an inline script reveals, so that a stream
 * can show them in stages. A file is read whole, and readers without JavaScript would miss them: keep everything in place.
 */
export async function render(url) {
  const { prelude } = await prerender(<App router={(routes) => <StaticRouter location={url}>{routes}</StaticRouter>} />, {
    progressiveChunkSize: Number.POSITIVE_INFINITY,
  })
  return new Response(prelude).text()
}
