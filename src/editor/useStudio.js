import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { loadImage, loadImageUrl } from '@/engine/image'
import { useAuth } from '@/lib/auth'
import { downloadOriginal, getDrawing, saveDrawing } from '@/lib/drawings'
import { createEraser } from './eraser'
import { DEFAULTS, PRESETS, decodeSettings, encodeSettings } from './settings'

const findPreset = (id) => PRESETS.find((p) => p.id === id) ?? PRESETS[0]
const loadPreset = (p) => loadImageUrl(p.src, p.name.toLowerCase())

/** Everything the editor knows: photo, settings, eraser, and the saved drawing it belongs to. */
export function useStudio() {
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

  const choosePreset = useCallback(
    async (presetId) => {
      const p = findPreset(presetId)
      // a different photo is a new drawing
      if ((await open(async () => ({ image: await loadPreset(p), presetId: p.id }))) && id) navigate('/app')
    },
    [open, navigate, id],
  )

  const openFile = useCallback(
    async (file) => {
      const name = file.name.replace(/\.[^.]+$/, '') || 'photo'
      if ((await open(async () => ({ image: await loadImage(file, name), presetId: null }))) && id) navigate('/app')
    },
    [open, navigate, id],
  )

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
      if (!photoRef.current.image) choosePreset(decodeSettings(location.hash)?.presetId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // a share link pasted into the same tab
  useEffect(() => {
    const d = hash && decodeSettings(hash)
    if (!d || !photoRef.current.image) return
    setSettings(d.settings)
    if (d.presetId && d.presetId !== photoRef.current.presetId) choosePreset(d.presetId)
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
    if (!user) return toast('Connect Supabase to save drawings (see README).')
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
    } catch (e) {
      toast.error(`Couldn’t save: ${e.message}`)
    } finally {
      setSaving(null)
    }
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
    saving,
    isSaved: savedKey !== null && savedKey.settings === settings && savedKey.strokes === history.strokes,
    shareUrl: () => `${location.origin}/app#${encodeSettings(settings, photo.presetId)}`,
  }
}
