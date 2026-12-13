import { pixelsToPng } from '@/engine/image'
import { requireSupabase } from './supabase'

const SAVE_LONG_MAX = 4096
const THUMB_LONG = 640

const check = ({ data, error }) => {
  if (error) throw error
  return data
}
const bucket = async (name) => (await requireSupabase()).storage.from(name)

async function makeThumb(png, w, h) {
  const k = Math.min(1, THUMB_LONG / Math.max(w, h))
  const tw = Math.max(1, Math.round(w * k))
  const th = Math.max(1, Math.round(h * k))
  const bmp = await createImageBitmap(png, { resizeWidth: tw, resizeHeight: th, resizeQuality: 'high' })
  const c = document.createElement('canvas')
  c.width = tw
  c.height = th
  c.getContext('2d').drawImage(bmp, 0, 0)
  bmp.close()
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Thumbnail failed'))), 'image/jpeg', 0.86))
}

/** Size of the stored drawing: the photo's size, capped. */
export function savedSize(image, maxSize) {
  const k = Math.min(1, Math.min(SAVE_LONG_MAX, maxSize) / Math.max(image.width, image.height))
  return { w: Math.max(1, Math.round(image.width * k)), h: Math.max(1, Math.round(image.height * k)) }
}

/**
 * Renders and stores a drawing. Pass `current` (a saved row) to update it in place.
 * Files get a fresh name on every save and the old ones go last, so a failed save never damages a good one.
 */
export async function saveDrawing({ user, renderer, image, presetId, settings, strokes, current, onProgress }) {
  const sb = await requireSupabase()
  const id = current?.id ?? crypto.randomUUID()
  const dir = `${user.id}/${id}`
  const stamp = Date.now()
  const { w, h } = savedSize(image, renderer.maxSize)

  const px = await renderer.renderPixels(settings, w, h, onProgress)
  const png = await pixelsToPng(px, w, h)
  const thumb = await makeThumb(png, w, h)

  const uploaded = []
  const upload = async (b, path, blob, contentType) => {
    check(await (await bucket(b)).upload(path, blob, { contentType }))
    uploaded.push([b, path])
    return path
  }

  try {
    let original_path = current?.original_path ?? null
    if (!presetId && !original_path) {
      const type = image.blob.type || 'image/jpeg'
      const ext = type.split('/')[1].replace(/\W.*$/, '')
      original_path = await upload('originals', `${dir}/original-${stamp}.${ext}`, image.blob, type)
    }
    const drawing_path = await upload('drawings', `${dir}/drawing-${stamp}.png`, png, 'image/png')
    const thumb_path = await upload('drawings', `${dir}/thumb-${stamp}.jpg`, thumb, 'image/jpeg')
    const row = check(
      await sb
        .from('drawings')
        .upsert({
          id,
          user_id: user.id,
          title: (image.name || 'Untitled').slice(0, 200),
          original_path,
          preset_id: presetId,
          drawing_path,
          thumb_path,
          width: w,
          height: h,
          settings,
          eraser_strokes: strokes,
        })
        .select()
        .single(),
    )
    if (current) await (await bucket('drawings')).remove([current.drawing_path, current.thumb_path]).catch(() => {})
    return row
  } catch (e) {
    await Promise.allSettled(uploaded.map(async ([b, p]) => (await bucket(b)).remove([p])))
    throw e
  }
}

export async function listDrawings() {
  const rows = check(
    await (await requireSupabase())
      .from('drawings')
      .select('id, title, width, height, updated_at, original_path, drawing_path, thumb_path')
      .order('updated_at', { ascending: false }),
  )
  if (!rows.length) return rows
  const urls = check(await (await bucket('drawings')).createSignedUrls(rows.map((r) => r.thumb_path), 3600))
  const byPath = new Map(urls.map((u) => [u.path, u.signedUrl]))
  return rows.map((r) => ({ ...r, thumbUrl: byPath.get(r.thumb_path) }))
}

export async function getDrawing(id) {
  const row = check(await (await requireSupabase()).from('drawings').select().eq('id', id).maybeSingle())
  if (!row) throw new Error('That drawing doesn’t exist any more.')
  return row
}

export const downloadOriginal = async (row) => check(await (await bucket('originals')).download(row.original_path))
export const downloadDrawing = async (row) => check(await (await bucket('drawings')).download(row.drawing_path))

/** The row goes first: if a file delete then fails, it leaves an unseen file, never a broken gallery entry. */
export async function deleteDrawing(row) {
  check(await (await requireSupabase()).from('drawings').delete().eq('id', row.id))
  await Promise.allSettled([
    bucket('drawings').then((b) => b.remove([row.drawing_path, row.thumb_path])),
    row.original_path && bucket('originals').then((b) => b.remove([row.original_path])),
  ])
}
