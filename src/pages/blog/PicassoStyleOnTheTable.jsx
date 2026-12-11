import { ArrowRight } from 'lucide-react'
import drawing from '@/assets/blog/art-as-capital/drawing.webp'
import jug from '@/assets/blog/picasso-style-on-the-table/jug.webp'
import jugWhite from '@/assets/blog/picasso-style-on-the-table/jug-white.webp'
import plate from '@/assets/blog/picasso-style-on-the-table/plate.webp'
import plateWhite from '@/assets/blog/picasso-style-on-the-table/plate-white.webp'
import vase from '@/assets/blog/picasso-style-on-the-table/vase.webp'
import { CallToAction, caption, column, Figure, NextPost, P, PostHeader, wide } from '@/components/blog/Prose'
import BeforeAfter from '@/components/landing/BeforeAfter'
import SmoothImage from '@/components/SmoothImage'
import { posts } from '@/pages/blog/posts'

const post = posts.find((p) => p.slug === 'picasso-style-on-the-table')

const label = 'text-[11px] font-medium whitespace-pre text-foreground'

/** Graphic, blank object, printed object: the whole idea in three pictures. */
const process = [
  { n: '01', short: 'The graphic', src: drawing, width: 866, height: 1140 },
  { n: '02', short: 'A plain white plate', src: plateWhite, width: 1460, height: 1460 },
  { n: '03', short: 'Printed', src: plate, width: 1460, height: 1460 },
]

function ProcessStrip() {
  return (
    <figure className={wide}>
      <ol className="grid grid-cols-3 gap-3 sm:gap-6">
        {process.map((s, i) => (
          <li key={s.n} className="relative flex flex-col gap-3">
            <SmoothImage src={s.src} width={s.width} height={s.height} alt="" className="aspect-square w-full rounded-[10px]" />
            <span className="text-[11px] leading-[13px] font-medium whitespace-pre text-muted-foreground">{`${s.n}  /  ${s.short}`}</span>
            {i < process.length - 1 && (
              <ArrowRight aria-hidden="true" className="absolute top-[calc(50%-1rem)] -right-[18px] z-10 size-6 rounded-full bg-background p-1 text-brand max-sm:hidden" />
            )}
          </li>
        ))}
      </ol>
      <figcaption className="sr-only">From a black-and-white graphic, through a plain white plate, to the printed plate.</figcaption>
    </figure>
  )
}

/** A blank-versus-printed slider with a two-part caption under it. */
function Compare({ before, after, width, height, object, children, className = '' }) {
  return (
    <figure className={`flex flex-col gap-3 ${className}`}>
      <BeforeAfter
        before={before}
        after={after}
        width={width}
        height={height}
        beforeAlt={`A plain, undecorated white ceramic ${object}`}
        afterAlt={`The same ${object} printed with the black-and-white graphic`}
        label={`Compare the plain ${object} with the printed one`}
        valueText={`Plain ${object} on the left, printed ${object} on the right`}
        className="rounded-[10px]"
      />
      <figcaption className="flex flex-col gap-1.5">
        <span className="flex justify-between gap-4">
          <span className={label}>{'Before  /  Plain white'}</span>
          <span className={label}>{'After  /  Printed'}</span>
        </span>
        {children && <span className={caption}>{children}</span>}
      </figcaption>
    </figure>
  )
}

export default function PicassoStyleOnTheTable() {
  return (
    <article className="flex flex-col gap-10 pt-4 pb-20 sm:gap-14 lg:pt-10 lg:pb-28">
      <PostHeader post={post} tag="Studio diary" />

      {/* Antibes */}
      <div className={`${column} flex flex-col gap-6`}>
        <p className="font-serif text-[clamp(24px,3.6vw,30px)] leading-[1.35] italic">I can still taste the salt in the air in Antibes.</p>
        <P lead>
          Last summer I spent a week wandering along the coast, but the highlight was a peaceful afternoon at the Picasso Museum. As a
          painter, I’m constantly “stealing” visual language—the way a shadow falls, the curve of a silhouette, the raw energy of a
          distorted line.
        </P>
        <P>
          Picasso’s work has always been a constant presence in my studio. There is something incredibly liberating about his ability
          to break down the human form, reconstruct it, and imbue it with a soul that seems both primitive and refined.
        </P>
        <P>
          However, as an artist, I often face a personal dilemma. I love the intimacy of a painting, but it seems to me that it can
          come across as… static. It hangs on the wall; you can look at it, but you can’t touch it. I’m obsessed with personalizing my
          surroundings; I want my home to be like a living, breathing extension of my soul.
        </P>
      </div>

      <blockquote className={`${column} border-l-2 border-brand pl-6 sm:pl-8`}>
        <p className="font-serif text-[clamp(26px,4vw,38px)] leading-[1.25]">
          I want my art to hold the flowers I’ve cut from the garden. I want it to be part of my morning coffee.
        </p>
      </blockquote>

      {/* Transformation */}
      <div className={`${column} flex flex-col gap-6`}>
        <h2 className="pt-6 font-serif text-[clamp(26px,4.2vw,36px)] leading-[1.2]">Transformation: bringing the canvas into the home</h2>
        <P>
          I decided to take the series of paintings I created after returning from the south of France—those bold, black-and-white
          interpretations of form inspired by Picasso—and bring them into my everyday life.
        </P>
        <P>
          I used an app that easily converted my colorful paintings into graphics. Don’t think I didn’t have a hand in this! I have
          full control over the process—and most importantly—it’s a breeze.
        </P>
        <P>
          After generating the files, I sent them to a recommended screen printing shop. They print on everything! They’re wonderful
          people. I bought a few inexpensive white plates and pitchers as a test and asked them to decorate them with the graphics.
        </P>
      </div>

      <ProcessStrip />

      {/* The result */}
      <div className={column}>
        <p className="font-serif text-[clamp(26px,4.2vw,36px)] leading-[1.2]">The result? See for yourselves.</p>
      </div>

      <Compare before={plateWhite} after={plate} width={1460} height={1460} object="plate" className="mx-auto w-full max-w-[760px] px-5 sm:px-0">
        Drag the handle: the same inexpensive white plate, before and after the print shop.
      </Compare>

      <div className={`${wide} grid gap-8 sm:grid-cols-2 sm:gap-6`}>
        <Compare before={jugWhite} after={jug} width={1130} height={1460} object="jug" />
        <Figure src={vase} width={1130} height={1460} alt="A cream ceramic vase printed all over with the black-and-white graphic">
          The same graphic wraps around a rounder form just as well.
        </Figure>
      </div>

      <div className="pt-4 sm:pt-8">
        <CallToAction
          kicker="Your turn"
          title="Bring your paintings to the table"
          steps={['Photograph your painting', 'Turn it into a graphic', 'Send it to a print shop']}
          action="Turn your painting into a graphic"
          image={{ src: jug, width: 1130, height: 1460 }}
        >
          <p className="leading-[28px] opacity-80">
            Your style doesn’t have to stay on the wall. Turn a photo of your painting into a crisp black-and-white graphic in a few
            seconds, download the file, and take it to any print shop—plates, jugs, mugs or tote bags.
          </p>
        </CallToAction>
      </div>

      <NextPost post={posts.find((p) => p.slug !== post.slug)} />
    </article>
  )
}
