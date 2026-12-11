import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { gutter } from '@/components/landing/SiteChrome'
import { formatDate, posts } from '@/pages/blog/posts'

export default function BlogIndex() {
  return (
    <div className={`${gutter} pt-6 pb-20 lg:pt-12 lg:pb-28`}>
      <title>Blog · Drawing from a Photo</title>

      <header className="flex max-w-[730px] flex-col gap-[22px]">
        <p className="text-[11px] leading-[13px] font-semibold tracking-[1.7px] text-brand uppercase">Notes for artists</p>
        <h1 className="font-serif text-[clamp(36px,9.5vw,58px)] leading-[1.172] font-normal lg:text-[clamp(42px,4.03vw,58px)]">Blog</h1>
        <p className="leading-[26px] text-muted-foreground">
          Ideas, processes and practical guides for turning your work into something more.
        </p>
      </header>

      <ul className="mt-12 grid gap-10 lg:mt-16">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link
              to={`/blog/${post.slug}`}
              className="group grid overflow-hidden rounded-[10px] border bg-card transition-shadow hover:shadow-lg md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
            >
              <div className="overflow-hidden bg-muted">
                <img
                  {...post.cover}
                  className="aspect-[4/3] size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] md:aspect-auto md:max-h-[460px]"
                />
              </div>
              <div className="flex flex-col justify-center gap-4 p-6 sm:p-10 lg:p-14">
                <p className="text-[11px] leading-[13px] font-semibold tracking-[1.7px] text-brand uppercase">{post.series}</p>
                <h2 className="font-serif text-[clamp(28px,4vw,42px)] leading-[1.15]">{post.title}</h2>
                <p className="leading-[26px] text-muted-foreground">{post.excerpt}</p>
                <p className="text-[11px] leading-[13px] font-medium text-muted-foreground">
                  {formatDate(post.date)}  ·  {post.readingTime}
                </p>
                <span className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-brand">
                  Read the post <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
