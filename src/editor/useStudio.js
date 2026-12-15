import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { loadImage, loadImageUrl } from '@/engine/image'
import { useAuth } from '@/lib/auth'
import { downloadOriginal, getDrawing, saveDrawing } from '@/lib/drawings'
import { previewMode } from '@/lib/supabase'
import { clearDraft, loadDraft, saveDraft } from './draft'
import { createEraser } from './eraser'
import { takeOver } from './handoff'
import { DEFAULTS, PRESETS, decodeSettings, encodeSettings, startSettings } from './settings'

const findPreset = (id) => PRESETS.find((p) => p.id === id) ?? PRESETS[0]
const loadPreset = (p) => loadImageUrl(p.src, p.name.toLowerCase())

/**
 * Everything the editor knows: photo, settings, eraser, and the saved drawing it belongs to.
 * `onNeedAccount` is called when someone without an account wants to save.
 */
export function useStudio({ onNeedAccount }) {
  const { id } = useParams()
  const { hash } = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [settings, setSettings] = useState(() => ({ ...DEFAULTS, ...decodeSettings(location.hash)?.settings }))
  const [photo, setPhoto] = useState({ image: null, presetId: null })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(null) // null, or progress 0..1
  const [savedKey, setSavedKey] = useState(null)
  const [eraser] = useState(createEraser)
  const history = useSyncExternalStore(eraser.subscribe, eraser.getSnapshot)
  const renderer = useRef(null)
  const saved = useRef(null) // row of the saved drawing being edited
  const request = useRef(0)
  const photoRef = useRef(photo)

  const update = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), [])

  /** `load` resolves to { image, presetId, strokes?, settings?, row? }. Only the latest request wins. */
  const open = useCallback(
    async (load) => {
      const mine = ++request.current
      setLoading(true)
      try {
        const next = await load()
        if (mine !== request.current) {
          next.image.analysis.close()
          URL.revokeObjectURL(next.image.url)
          return false
        }
        const old = photoRef.current.image
        eraser.setup({ w: next.image.aw, h: next.image.ah }, next.strokes)
        saved.current = next.row ?? null
        photoRef.current = { image: next.image, presetId: next.presetId }
        setPhoto(photoRef.current)
        if (next.settings) setSettings(next.settings)
        setSavedKey(next.row ? { settings: next.settings, strokes: next.strokes } : null)
        if (old) {
          old.analysis.close()
          URL.revokeObjectURL(old.url)
        }
        return true
      } catch (e) {
        if (mine === request.current) toast.error(e.message || 'Could not open that image.')
        return false
      } finally {
        if (mine === request.current) setLoading(false)
      }
    },
    [eraser],
  )

  /** A sample opens with its own look, unless a link already set one. */
  const choosePreset = useCallback(
    async (presetId, { keepSettings = false } = {}) => {
      const p = findPreset(presetId)
      const load = async () => ({ image: await loadPreset(p), presetId: p.id, settings: keepSettings ? null : startSettings(p) })
      // a different photo is a new drawing
      if ((await open(load)) && id) navigate('/app')
    },
    [open, navigate, id],
  )

  const openFile = useCallback(
    async (file) => {
      const name = file.name.replace(/\.[^.]+$/, '') || 'photo'
      const ok = await open(async () => ({ image: await loadImage(file, name), presetId: null }))
      if (ok && id) navigate('/app')
      return ok
    },
    [open, navigate, id],
  )

  /** A new drawing: the photo from the home page, the one kept during sign-up, or a sample. */
  async function start() {
    const file = takeOver()
    const wantsDraft = !file && new URLSearchParams(location.search).has('draft')
    const mine = request.current
    if (file) {
      if (await openFile(file)) return
      if (request.current !== mine + 1) return // something else was opened meanwhile
    } else if (wantsDraft) {
      const d = await loadDraft()
      if (request.current !== mine) return
      if (d) {
        const ok = await open(async () => ({
          image: d.presetId ? await loadPreset(findPreset(d.presetId)) : await loadImage(d.photo, d.name),
          presetId: d.presetId,
          strokes: d.strokes,
          settings: { ...DEFAULTS, ...d.settings },
        }))
        if (ok) return toast('Here’s your drawing. Press Save to keep it.')
        if (request.current !== mine + 1) return
      } else toast('Your drawing is still in the browser where you started it.')
    }
    const link = decodeSettings(location.hash)
    choosePreset(link?.presetId, { keepSettings: !!link })
  }

  // the route decides what's open
  useEffect(() => {
    if (id) {
      if (saved.current?.id === id) return
      open(async () => {
        const row = await getDrawing(id)
        const image = row.preset_id
          ? await loadPreset(findPreset(row.preset_id))
          : await loadImage(await downloadOriginal(row), row.title)
        image.name = row.title
        return { image, presetId: row.preset_id, strokes: row.eraser_strokes, settings: { ...DEFAULTS, ...row.settings }, row }
      }).then((ok) => {
        if (!ok && !photoRef.current.image) navigate('/app', { replace: true })
      })
    } else {
      saved.current = null
      setSavedKey(null)
      if (!photoRef.current.image) start()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // a share link pasted into the same tab
  useEffect(() => {
    const d = hash && decodeSettings(hash)
    if (!d || !photoRef.current.image) return
    setSettings(d.settings)
    if (d.presetId && d.presetId !== photoRef.current.presetId) choosePreset(d.presetId, { keepSettings: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash])

  // keep the address bar in sync, so a reload keeps the look
  useEffect(() => {
    if (id || !photo.image) return
    const t = setTimeout(() => window.history.replaceState(window.history.state, '', `/app#${encodeSettings(settings, photo.presetId)}`), 400)
    return () => clearTimeout(t)
  }, [settings, photo, id])

  // free the photo when leaving the editor
  useEffect(
    () => () => {
      request.current++
      const im = photoRef.current.image
      if (im) {
        im.analysis.close()
        URL.revokeObjectURL(im.url)
      }
    },
    [],
  )

  async function save() {
    if (!photo.image || !renderer.current || saving !== null) return
    if (previewMode) return toast('Connect Supabase to save drawings (see README).')
    if (!user) return onNeedAccount()
    setSaving(0)
    try {
      const row = await saveDrawing({
        user,
        renderer: renderer.current,
        image: photo.image,
        presetId: photo.presetId,
        settings,
        strokes: history.strokes,
        current: saved.current,
        onProgress: setSaving,
      })
      saved.current = row
      setSavedKey({ settings, strokes: history.strokes })
      navigate(`/app/${row.id}`, { replace: true })
      toast('Saved to My drawings')
      clearDraft()
    } catch (e) {
      toast.error(`Couldn’t save: ${e.message}`)
    } finally {
      setSaving(null)
    }
  }

  /** Keeps the drawing in this browser while an email is confirmed. Returns the path that brings it back. */
  async function keepDraft() {
    const { image, presetId } = photo
    const kept =
      !!image && (await saveDraft({ photo: presetId ? null : image.blob, name: image.name, presetId, settings, strokes: history.strokes }))
    return kept ? '/app?draft=1' : `/app#${encodeSettings(settings, photo.presetId)}`
  }

  return {
    settings,
    update,
    image: photo.image,
    presetId: photo.presetId,
    loading,
    eraser,
    history,
    renderer,
    choosePreset,
    openFile,
    save,
    keepDraft,
    saving,
    isSaved: savedKey !== null && savedKey.settings === settings && savedKey.strokes === history.strokes,
    shareUrl: () => `${location.origin}/app#${encodeSettings(settings, photo.presetId)}`,
  }
}
