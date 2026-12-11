import tshirt from '@/assets/blog/art-as-capital/tshirt.webp'

/** Blog posts, newest first. Each post's page lives in its own component. */
export const posts = [
  {
    slug: 'art-as-capital',
    series: 'Process 01',
    title: 'Art as Capital',
    excerpt: 'See how you can easily turn a unique piece of art into a product that people want to wear—without spending weeks learning complicated software.',
    date: '2026-12-11',
    readingTime: '4 min read',
    cover: { src: tshirt, width: 896, height: 1181, alt: 'A cream T-shirt with an all-over black line-art print, laid flat on concrete' },
  },
]

export const formatDate = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
