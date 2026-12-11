import { Link } from 'react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import SmoothImage from '@/components/SmoothImage'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { formatDate } from '@/pages/blog/posts'

/** Shared building blocks for blog posts. */

export const column = 'mx-auto w-full max-w-[680px] px-5 sm:px-0'
export const wide = 'mx-auto w-full max-w-[1000px] px-5 sm:px-10'
export const eyebrow = 'text-[11px] leading-[13px] font-semibold tracking-[1.7px] text-brand uppercase'
export const caption = 'text-[13px] leading-5 text-muted-foreground'

export function P({ children, lead }) {
  return <p className={lead ? 'text-lg leading-[30px] sm:text-xl sm:leading-[34px]' : 'leading-[28px] sm:text-[17px] sm:leading-[30px]'}>{children}</p>
}

/** `frameClassName` sizes the frame (e.g. an aspect ratio); `imgClassName` styles the image (e.g. object position). */
export function Figure({ src, width, height, alt, children, className = '', frameClassName = '', imgClassName = '' }) {
  return (
    <figure className={`flex flex-col gap-3 ${className}`}>
      <SmoothImage src={src} width={width} height={height} alt={alt} decoding="async" className={`w-full rounded-[10px] ${frameClassName}`} imgClassName={imgClassName} />
      {children && <figcaption className={caption}>{children}</figcaption>}
    </figure>
  )
}

/** Back link, series line, title and date: the top of every post. Also sets the page title. */
export function PostHeader({ post, tag }) {
  return (
    <header className={`${column} flex flex-col gap-[22px]`}>
      <title>{`${post.title} · Drawing from a Photo`}</title>
      <meta name="description" content={post.excerpt} />
      <Link to="/blog" className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All posts
      </Link>
      <p className={eyebrow}>{tag ? `${post.series}  ·  ${tag}` : post.series}</p>
      <h1 className="font-serif text-[clamp(40px,9.5vw,64px)] leading-[1.1] font-normal">{post.title}</h1>
      <p className="text-[11px] leading-[13px] font-medium text-muted-foreground">
        {formatDate(post.date)}  ·  {post.readingTime}
      </p>
    </header>
  )
}

const ghost =
  'h-[54px] border-[#f8f6f1]/40 bg-transparent px-7 text-[#f8f6f1] shadow-none hover:bg-[#f8f6f1]/10 hover:text-[#f8f6f1]'

/**
 * The dark closing card of a post. The main button opens the editor (logged-out
 * visitors log in first); the second creates an account or opens the gallery.
 */
export function CallToAction({ kicker, title, steps, action = 'Upload your painting', image, children }) {
  const { user } = useAuth()
  return (
    <section aria-labelledby="cta-title" className={wide}>
      <div className="grid items-center gap-10 overflow-hidden rounded-[14px] bg-[#262923] p-7 text-[#f8f6f1] sm:p-12 md:grid-cols-[minmax(0,1fr)_240px] lg:gap-14 lg:p-16">
        <div className="flex flex-col gap-5">
          <p className="text-[11px] leading-[13px] font-semibold tracking-[1.7px] text-[#e58a71] uppercase">{kicker}</p>
          <h2 id="cta-title" className="font-serif text-[clamp(28px,4.4vw,44px)] leading-[1.15]">
            {title}
          </h2>
          {children}
          {steps && (
            <ol className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
              {steps.map((t, i) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          )}
          <div className="mt-2 flex flex-wrap gap-3">
            <Button asChild className="h-[54px] px-7 font-semibold">
              <Link to="/app">
                {action} <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" className={ghost}>
              {user ? <Link to="/gallery">My drawings</Link> : <Link to="/signup?next=%2Fapp">Create an account</Link>}
            </Button>
          </div>
        </div>
        <img
          {...image}
          alt=""
          loading="lazy"
          className="w-full -rotate-5 rounded-[6px] shadow-2xl ring-8 ring-[#f8f6f1] max-md:mx-auto max-md:max-w-[220px]"
        />
      </div>
    </section>
  )
}

/** A short card linking to another post, shown under a post. */
export function NextPost({ post }) {
  if (!post) return null
  return (
    <aside className={column}>
      <Link to={`/blog/${post.slug}`} className="group flex items-center gap-5 rounded-[10px] border bg-card p-4 transition-shadow hover:shadow-md">
        <img {...post.cover} alt="" className="size-20 shrink-0 rounded-[6px] object-cover sm:size-24" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className={eyebrow}>Read next</p>
          <p className="font-serif text-xl leading-tight">{post.title}</p>
          <p className="line-clamp-1 text-sm text-muted-foreground">{post.excerpt}</p>
        </div>
        <ArrowRight className="ml-auto size-5 shrink-0 text-brand transition-transform group-hover:translate-x-1" />
      </Link>
    </aside>
  )
}
