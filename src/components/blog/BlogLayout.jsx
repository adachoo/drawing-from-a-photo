import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { SiteFooter, SiteHeader } from '@/components/landing/SiteChrome'

/** Public blog pages: the landing page's header and footer around the route. */
export default function BlogLayout() {
  const { pathname, hash } = useLocation()

  // A new page starts at the top, unless the link points at a section.
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<div className="min-h-[60svh]" />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  )
}
