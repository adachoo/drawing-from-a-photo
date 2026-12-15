import { Link, Outlet } from 'react-router'
import heroAfter from '@/assets/landing/hero-after.webp'
import heroBefore from '@/assets/landing/hero-before.webp'
import BeforeAfter from '@/components/landing/BeforeAfter'
import { gutter, SiteFooter, SiteHeader } from '@/components/landing/SiteChrome'
import StartPanel from '@/components/landing/StartPanel'
import { isReturning, useAuth } from '@/lib/auth'

/** The Figma landing page. The current route adds the account dialog over it, if any. */
export default function WelcomeLayout() {
  const { user, loading } = useAuth()
  // while the session loads, guess from last time, so the page doesn't change under a signed-in person
  const member = !!user || (loading && isReturning())
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />

      <main
        className={`${gutter} grid flex-1 items-center gap-y-12 pt-5 pb-12 lg:grid-cols-[minmax(0,710px)_minmax(320px,470px)] lg:justify-between lg:gap-x-[clamp(40px,6.944vw,100px)] lg:pt-12 lg:pb-[72px]`}
      >
        <section className="flex flex-col gap-[22px]">
          <p className="text-[11px] leading-[13px] font-semibold tracking-[1.7px] text-brand uppercase">A little photo. A whole new perspective.</p>
          <h1 className="font-serif text-[clamp(36px,9.5vw,58px)] leading-[1.172] font-normal lg:text-[clamp(42px,4.03vw,58px)]">
            Every photo has
            <br />a drawing inside.
          </h1>
          <p className="leading-[26px] text-muted-foreground">
            With this app, you can turn your photos into artistic sketches.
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
          <div className="flex justify-between gap-4 text-[11px] leading-[13px] font-medium text-muted-foreground">
            <p>A moment captured</p>
            <p>A new way to see it</p>
          </div>
        </section>

        <StartPanel member={member} />
      </main>

      {!member && (
        <section aria-label="With and without an account" className="bg-secondary">
          <div className={`${gutter} grid gap-x-[clamp(40px,6.944vw,100px)] gap-y-9 py-9 lg:grid-cols-[minmax(0,710px)_minmax(320px,470px)] lg:justify-between lg:py-14`}>
            <div>
              <h2 className="mb-2 font-serif text-[25px] leading-8">Without an account</h2>
              <p className="max-w-[480px] text-[15px] leading-[25px] text-foreground/80">
                Use every style and paper, erase the strokes you don’t want, and download a PNG at your photo’s original size.
              </p>
            </div>
            <div>
              <h2 className="mb-2 font-serif text-[25px] leading-8">With a free account</h2>
              <p className="mb-1.5 max-w-[480px] text-[15px] leading-[25px] text-foreground/80">
                Save drawings to My drawings and open them again on any device to keep editing.
              </p>
              <Link to="/signup" className="inline-flex min-h-11 items-center rounded-sm text-[15px] font-semibold text-brand underline underline-offset-[5px]">Create an account</Link>
            </div>
          </div>
        </section>
      )}

      <Outlet />

      <SiteFooter />
    </div>
  )
}
