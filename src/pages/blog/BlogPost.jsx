import { Navigate, useParams } from 'react-router'
import { posts } from '@/pages/blog/posts'

/** /blog/:slug — renders the post's own page, or goes back to the list for an unknown slug. */
export default function BlogPost() {
  const { slug } = useParams()
  const post = posts.find((p) => p.slug === slug)
  if (!post) return <Navigate to="/blog" replace />
  return <post.Page />
}
