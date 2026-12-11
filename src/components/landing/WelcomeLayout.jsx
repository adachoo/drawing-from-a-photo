import { Outlet } from 'react-router'
import heroAfter from '@/assets/landing/hero-after.webp'
import heroBefore from '@/assets/landing/hero-before.webp'
import BeforeAfter from '@/components/landing/BeforeAfter'
import { gutter, SiteFooter, SiteHeader } from '@/components/landing/SiteChrome'

/** The Figma landing page. The right-hand panel is the current route. */
export default function WelcomeLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />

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

      <SiteFooter />
    </div>
  )
}
