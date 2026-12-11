import { Link, Outlet, useLocation } from 'react-router'
import heroAfter from '@/assets/landing/hero-after.webp'
import heroBefore from '@/assets/landing/hero-before.webp'
import BeforeAfter from '@/components/landing/BeforeAfter'
import Logo from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { previewMode } from '@/lib/supabase'

const gutter = 'mx-auto w-full max-w-[1440px] px-5 sm:px-10 xl:px-20'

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
    <nav className="flex items-center gap-4 text-sm sm:gap-8" aria-label="Account">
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

/** The Figma landing page. The right-hand panel is the current route. */
export default function WelcomeLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className={`${gutter} flex h-20 shrink-0 items-center justify-between gap-3 lg:h-[108px]`}>
        <Link to="/" className="flex items-center gap-[14px] rounded-md text-[19px] font-semibold">
          <Logo />
          <span className="max-[480px]:sr-only">Drawing from a Photo</span>
        </Link>
        <AccountNav />
      </header>

      <main
        className={`${gutter} grid flex-1 items-center gap-y-14 pt-6 pb-14 lg:grid-cols-[minmax(0,730px)_minmax(320px,390px)] lg:gap-x-[clamp(40px,6.944vw,100px)] lg:pt-12 lg:pb-[42px]`}
      >
        <section className="flex flex-col gap-[22px]">
          <p className="text-[11px] leading-[13px] font-semibold tracking-[1.7px] text-brand uppercase">A little photo. A whole new perspective.</p>
          <h1 className="font-serif text-[clamp(36px,9.5vw,58px)] leading-[1.172] font-normal lg:text-[clamp(42px,4.03vw,58px)]">
            Every photo has
            <br />a drawing inside.
          </h1>
          <p className="leading-[26px] text-muted-foreground">
            Turn a moment you love into something you create. <br className="hidden sm:block" />
            Your next drawing starts with a photo.
          </p>
          <BeforeAfter
            before={heroBefore}
            after={heroAfter}
            width={1460}
            height={720}
            beforeAlt="A painted Renaissance portrait of a young man with long red hair"
            afterAlt="The same portrait redrawn as a cross-hatched ink drawing"
            className="rounded-[10px]"
          />
          <div className="flex justify-between gap-4 text-[11px] leading-[13px] font-medium whitespace-pre text-muted-foreground">
            <p>{'01  /  A moment captured'}</p>
            <p>{'02  /  A new way to see it'}</p>
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-[480px] flex-col gap-7 py-4 lg:max-w-[390px]">
          <Outlet />
        </section>
      </main>

      <footer className="border-t">
        <div className={`${gutter} flex min-h-[101px] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-6 text-muted-foreground`}>
          <p className="font-serif text-sm italic">A photo is just the beginning.</p>
          <p className="text-[11px]">© 2026 Drawing from a Photo</p>
        </div>
      </footer>
    </div>
  )
}
