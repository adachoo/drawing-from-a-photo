import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, Megaphone, TrendingUp, Users } from 'lucide-react'
import drawing from '@/assets/blog/art-as-capital/drawing.webp'
import model from '@/assets/blog/art-as-capital/model.webp'
import painting from '@/assets/blog/art-as-capital/painting.webp'
import room from '@/assets/blog/art-as-capital/room.webp'
import tshirt from '@/assets/blog/art-as-capital/tshirt.webp'
import BeforeAfter from '@/components/landing/BeforeAfter'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { formatDate, posts } from '@/pages/blog/posts'

const post = posts.find((p) => p.slug === 'art-as-capital')

const column = 'mx-auto w-full max-w-[680px] px-5 sm:px-0'
const wide = 'mx-auto w-full max-w-[1000px] px-5 sm:px-10'
const eyebrow = 'text-[11px] leading-[13px] font-semibold tracking-[1.7px] text-brand uppercase'
const caption = 'text-[13px] leading-5 text-muted-foreground'

const steps = [
  { id: 'step-1', n: '01', short: 'The original', img: painting },
  { id: 'step-2', n: '02', short: 'The drawing', img: drawing },
  { id: 'step-3', n: '03', short: 'The product', img: tshirt },
]

function P({ children, lead }) {
  return <p className={lead ? 'text-lg leading-[30px] sm:text-xl sm:leading-[34px]' : 'leading-[28px] sm:text-[17px] sm:leading-[30px]'}>{children}</p>
}

function Figure({ src, width, height, alt, children, className = '', imgClassName = '' }) {
  return (
    <figure className={`flex flex-col gap-3 ${className}`}>
      <img src={src} width={width} height={height} alt={alt} loading="lazy" decoding="async" className={`w-full rounded-[10px] bg-muted object-cover ${imgClassName}`} />
      <figcaption className={caption}>{children}</figcaption>
    </figure>
  )
}

function StepHeading({ id, n, children }) {
  return (
    <header id={id} className="flex scroll-mt-8 flex-col gap-3 pt-6">
      <p className={eyebrow}>Step {n}</p>
      <h2 className="font-serif text-[clamp(26px,4.2vw,36px)] leading-[1.2]">{children}</h2>
    </header>
  )
}

/** A three-image overview of the process that also works as a table of contents. */
function ProcessStrip() {
  return (
    <nav aria-label="Steps in this post" className={wide}>
      <ol className="grid grid-cols-3 gap-3 sm:gap-6">
        {steps.map((s, i) => (
          <li key={s.id} className="relative">
            <a href={`#${s.id}`} className="group flex flex-col gap-3 rounded-[10px]">
              <img src={s.img} width={866} height={1140} alt="" className="aspect-[4/5] w-full rounded-[10px] bg-muted object-cover transition-opacity group-hover:opacity-85" />
              <span className="text-[11px] leading-[13px] font-medium whitespace-pre text-muted-foreground group-hover:text-foreground">
                {`${s.n}  /  ${s.short}`}
              </span>
            </a>
            {i < steps.length - 1 && (
              <ArrowRight aria-hidden="true" className="absolute top-[calc(50%-1rem)] -right-[18px] z-10 size-6 rounded-full bg-background p-1 text-brand max-sm:hidden" />
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

const benefits = [
  {
    icon: TrendingUp,
    title: 'Scalable earnings',
    text: 'You sell the original once, but you can sell T-shirts, hoodies, or prints featuring an adapted version of it in the tens or hundreds.',
  },
  {
    icon: Users,
    title: 'A lower entry barrier for your fans',
    text: 'Someone might not be able to afford a painting costing several thousand zlotys, but they’d be happy to buy an original T-shirt for a fraction of that amount, supporting your work.',
  },
  {
    icon: Megaphone,
    title: 'A walking advertisement for your art',
    text: 'Every person who wears your T-shirt around town, to an exhibition, or to a concert becomes an ambassador for your brand and catches the eye of others.',
  },
]

function CallToAction() {
  const { user } = useAuth()
  return (
    <section aria-labelledby="cta-title" className={wide}>
      <div className="grid items-center gap-10 overflow-hidden rounded-[14px] bg-[#262923] p-7 text-[#f8f6f1] sm:p-12 md:grid-cols-[minmax(0,1fr)_240px] lg:gap-14 lg:p-16">
        <div className="flex flex-col gap-5">
          <p className="text-[11px] leading-[13px] font-semibold tracking-[1.7px] text-[#e58a71] uppercase">Your first drop</p>
          <h2 id="cta-title" className="font-serif text-[clamp(28px,4.4vw,44px)] leading-[1.15]">
            Stop hiding your art in a drawer—start making money from it!
          </h2>
          <p className="leading-[28px] opacity-80">
            You don’t have to choose between being a “real artist” and making money. Using technology to transform your own work is
            the easiest way to unlock the potential you already hold in your hands.
          </p>
          <ol className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            {['Take a photo of your painting', 'Upload it to our app', 'Download a print-ready file'].map((t, i) => (
              <li key={t} className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
          <p className="leading-[28px] opacity-80">
            Watch it transform into a print-ready graphic in just a few seconds. Log in, download the file, and release your first
            original drop.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Button asChild className="h-[54px] px-7 font-semibold">
              <Link to="/app">
                Upload your painting <ArrowRight />
              </Link>
            </Button>
            {user ? (
              <Button asChild variant="outline" className="h-[54px] border-[#f8f6f1]/40 bg-transparent px-7 text-[#f8f6f1] shadow-none hover:bg-[#f8f6f1]/10 hover:text-[#f8f6f1]">
                <Link to="/gallery">My drawings</Link>
              </Button>
            ) : (
              <Button asChild variant="outline" className="h-[54px] border-[#f8f6f1]/40 bg-transparent px-7 text-[#f8f6f1] shadow-none hover:bg-[#f8f6f1]/10 hover:text-[#f8f6f1]">
                <Link to="/signup?next=%2Fapp">Create an account</Link>
              </Button>
            )}
          </div>
        </div>
        <img
          src={drawing}
          width={866}
          height={1140}
          alt=""
          loading="lazy"
          className="w-full rotate-2 rounded-[6px] shadow-2xl ring-8 ring-[#f8f6f1] max-md:mx-auto max-md:max-w-[220px]"
        />
      </div>
    </section>
  )
}

export default function ArtAsCapital() {
  return (
    <article className="flex flex-col gap-10 pt-4 pb-20 sm:gap-14 lg:pt-10 lg:pb-28">
      <title>{`${post.title} · Drawing from a Photo`}</title>
      <meta name="description" content={post.excerpt} />

      {/* Title */}
      <header className={`${column} flex flex-col gap-[22px]`}>
        <Link to="/blog" className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> All posts
        </Link>
        <p className={eyebrow}>{post.series}  ·  For artists</p>
        <h1 className="font-serif text-[clamp(40px,9.5vw,64px)] leading-[1.1] font-normal">{post.title}</h1>
        <p className="text-[11px] leading-[13px] font-medium text-muted-foreground">
          {formatDate(post.date)}  ·  {post.readingTime}
        </p>
      </header>

      {/* Intro */}
      <div className={`${column} flex flex-col gap-6`}>
        <P lead>
          You create amazing things. Your studio or hard drive is bursting at the seams with paintings, sketches, and photographs that
          garner praise from friends and likes online. There’s just one problem: likes won’t pay your rent or buy you new canvases.
        </P>
        <P>
          Many talented young artists fall into the same trap. You paint a single, one-of-a-kind painting. You sell it (or it hangs
          on your wall)—and that’s where the story of that piece ends. One piece, one client, a one-time profit. But what if that
          same painting could work for your name and your wallet over and over again, while also building your brand recognition?
        </P>
        <P>
          See how you can easily turn a unique piece of art into a product that people want to wear—without spending weeks learning
          complicated software.
        </P>
      </div>

      <ProcessStrip />

      {/* Step 1 */}
      <div className={`${column} flex flex-col gap-6`}>
        <StepHeading id="step-1" n="01">The starting point—a unique piece with limited reach</StepHeading>
        <P>It all starts with the original. It could be a large-format painting, an artistic photograph, or an illustration.</P>
      </div>
      <Figure
        src={room}
        width={1400}
        height={1411}
        alt="A large abstract painting in grey, black and ochre hanging above a wooden sideboard in a bright, modern room"
        className={wide}
        imgClassName="aspect-[4/3] object-[50%_40%]"
      >
        A large-format painting in an interior space—impressive, but by its very nature unique and accessible to only one viewer.
      </Figure>
      <div className={`${column} flex flex-col gap-6`}>
        <P>
          Such a work has immense collector’s value, but its reach is naturally limited. Only a small group of people will see it,
          and the price barrier means that most of your followers cannot afford to purchase the original.
        </P>
      </div>

      {/* Step 2 */}
      <div className={`${column} flex flex-col gap-6`}>
        <StepHeading id="step-2" n="02">Converting to a graphic—why is Photoshop a dead end?</StepHeading>
        <P>
          To transfer an image onto clothing, a poster, or a bag, it’s not enough to simply take a photo of it and place it on a
          T-shirt as a colored rectangle. Such a print often looks cheap, and high-volume multicolor printing or screen printing is
          simply expensive. Vivid, rasterized black and white works best.
        </P>
        <P>
          At this point, most artists open Photoshop and waste hours struggling with thresholding, curves, and filters. The result
          rarely captures the spirit of the original—the program usually loses the nuances and creates flat patches.
        </P>
        <P>
          Our script solves this problem in a matter of seconds. The algorithm analyzes the tones and structure of your photo,
          transforming it into an elegant, line-art drawing reminiscent of traditional printmaking or steel engraving.
        </P>
      </div>
      <figure className="mx-auto flex w-full max-w-[560px] flex-col gap-3 px-5 sm:px-0">
        <BeforeAfter
          before={painting}
          after={drawing}
          width={866}
          height={1140}
          beforeAlt="Detail of the original abstract painting, full of textures, tonal transitions and color"
          afterAlt="The same frame as a high-contrast, black-and-white line raster generated by the script"
          label="Compare the original painting with the generated drawing"
          valueText="Painting on the left, drawing on the right"
          className="rounded-[10px]"
        />
        <figcaption className="grid grid-cols-2 gap-6">
          <span className={caption}>
            <span className="mb-1 block text-[11px] font-medium whitespace-pre text-foreground">{'Before  /  The original'}</span>
            An original composition full of textures, tonal transitions, and color.
          </span>
          <span className={`${caption} text-right`}>
            <span className="mb-1 block text-[11px] font-medium whitespace-pre text-foreground">{'After  /  Our script'}</span>
            The same frame after being processed by our script—the original’s dynamics are preserved and translated into a
            high-contrast, black-and-white raster.
          </span>
        </figcaption>
      </figure>

      {/* Step 3 */}
      <div className={`${column} flex flex-col gap-6`}>
        <StepHeading id="step-3" n="03">From a file on your hard drive to a finished product</StepHeading>
        <P>
          Once you have this prepared black-and-white file, log in to download it to your computer, and you’ll have a ready-to-use
          raster design. See what happens when such a rasterized drawing is printed on cotton:
        </P>
      </div>
      <div className={`${wide} grid gap-8 sm:grid-cols-2 sm:gap-6`}>
        <Figure src={tshirt} width={896} height={1181} alt="A cream T-shirt with the black-and-white raster printed all over it, laid flat on concrete">
          Applied art in practice—the black-and-white raster blends perfectly with the fabric’s texture, creating a unique apparel
          design.
        </Figure>
        <Figure src={model} width={896} height={1181} alt="A man in a studio wearing the printed T-shirt with black jeans and white sneakers">
          Your art leaves the studio and hits the streets—a finished product that builds brand recognition and generates real
          revenue.
        </Figure>
      </div>
      <div className={`${column} flex flex-col gap-6`}>
        <P>
          This isn’t just an ordinary “T-shirt with a picture.” Thanks to the halftone raster, the design merges with the fabric,
          looking like an original piece from a limited-edition fashion collection. What do you gain as a creator?
        </P>
      </div>
      <ul className={`${wide} grid gap-4 md:grid-cols-3`}>
        {benefits.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col gap-3 rounded-[10px] border bg-card p-6">
            <Icon className="size-6 text-brand" aria-hidden="true" />
            <h3 className="font-semibold">{title}</h3>
            <p className="text-[15px] leading-[25px] text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>

      <div className="pt-4 sm:pt-8">
        <CallToAction />
      </div>
    </article>
  )
}
