import { Link, NavLink, useLocation } from 'react-router'
import Logo from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { previewMode } from '@/lib/supabase'

/** Page width and side padding shared by the public pages. */
export const gutter = 'mx-auto w-full max-w-[1440px] px-5 sm:px-10 xl:px-20'

function AccountNav() {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  const focusLogin = () => {
    // already here: bring the form into view
    const field = document.getElementById('email')
    if (pathname === '/' && field) {
      field.focus({ preventScroll: true })
      field.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }
  return (
    <nav className="flex items-center gap-4 text-sm sm:gap-8" aria-label="Main">
      <NavLink
        to="/blog"
        className="font-semibold underline-offset-[6px] hover:underline aria-[current=page]:underline aria-[current=page]:decoration-brand aria-[current=page]:decoration-2"
      >
        Blog
      </NavLink>
      {user || previewMode ? (
        <>
          {user && <Link to="/gallery" className="font-semibold text-brand hover:underline">My drawings</Link>}
          <Button asChild variant="outline" className="h-[45px] border-foreground bg-transparent px-4 shadow-none sm:px-[23px]">
            <Link to="/app">Open editor</Link>
          </Button>
        </>
      ) : (
        <>
          <Link to={`/${search}`} onClick={focusLogin} className="font-semibold text-brand hover:underline">Login</Link>
          <Button asChild variant="outline" className="h-[45px] border-foreground bg-transparent px-4 shadow-none sm:px-[23px]">
            <Link to={`/signup${search}`}>Sign Up</Link>
          </Button>
        </>
      )}
    </nav>
  )
}

export function SiteHeader() {
  return (
    <header className={`${gutter} flex h-20 shrink-0 items-center justify-between gap-3 lg:h-[108px]`}>
      <Link to="/" className="flex items-center gap-[14px] rounded-md text-[19px] font-semibold">
        <Logo />
        <span className="max-[560px]:sr-only">Drawing from a Photo</span>
      </Link>
      <AccountNav />
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className={`${gutter} flex min-h-[101px] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-6 text-muted-foreground`}>
        <p className="font-serif text-sm italic">A photo is just the beginning.</p>
        <p className="text-[11px]">© 2026 Drawing from a Photo</p>
      </div>
    </footer>
  )
}
