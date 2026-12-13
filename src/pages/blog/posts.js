import { lazy } from 'react'
import plate from '@/assets/blog/picasso-style-on-the-table/plate.webp'
import tshirt from '@/assets/blog/art-as-capital/tshirt.webp'

/** Blog posts, newest first. Each post's page lives in its own component, loaded on demand (`load`, `Page`). */
export const posts = [
  {
    slug: 'picasso-style-on-the-table',
    series: 'Process 02',
    title: 'My “Picasso” style on the table',
    excerpt: 'A week in Antibes, an afternoon at the Picasso Museum, and how my paintings moved off the wall and onto plates and jugs.',
    date: '2026-12-11',
    readingTime: '3 min read',
    cover: { src: plate, width: 1460, height: 1460, alt: 'A cream plate decorated with a black-and-white line drawing and a hand-painted rim of dots and waves' },
    load: () => import('@/pages/blog/PicassoStyleOnTheTable'),
  },
  {
    slug: 'art-as-capital',
    series: 'Process 01',
    title: 'Art as Capital',
    excerpt: 'See how you can easily turn a unique piece of art into a product that people want to wear—without spending weeks learning complicated software.',
    date: '2026-12-11',
    readingTime: '4 min read',
    cover: { src: tshirt, width: 896, height: 1181, alt: 'A cream T-shirt with an all-over black line-art print, laid flat on concrete' },
    load: () => import('@/pages/blog/ArtAsCapital'),
  },
].map((post) => ({ ...post, Page: lazy(post.load) }))

export const formatDate = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
