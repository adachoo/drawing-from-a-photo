import { useEffect, useRef, useState } from 'react'
import { Check, Dices, Download, Link as LinkIcon, LoaderCircle, Save } from 'lucide-react'
import { toast } from 'sonner'
import AppHeader from '@/components/AppHeader'
import Tip from '@/components/Tip'
import AuthDialog from '@/components/auth/AuthDialog'
import ControlPanel from '@/components/editor/ControlPanel'
import ExportDialog from '@/components/editor/ExportDialog'
import Stage from '@/components/editor/Stage'
import Toolbar from '@/components/editor/Toolbar'
import { Button } from '@/components/ui/button'
import { randomSettings } from '@/editor/settings'
import { useStudio } from '@/editor/useStudio'
import { isReturning, useAuth } from '@/lib/auth'

export default function Editor() {
  const { user, loading: signingIn } = useAuth()
  const [account, setAccount] = useState(null) // null, or the open account dialog: { mode, save }
  const [saveNow, setSaveNow] = useState(false)
  const studio = useStudio({ onNeedAccount: () => setAccount({ mode: isReturning() ? 'login' : 'signup', save: true }) })
  const { image, saving, isSaved } = studio
  const [tool, setTool] = useState('view')
  const [brush, setBrush] = useState(70)
  const [comparing, setComparing] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)

  useEffect(() => setComparing(false), [image])

  // signed in, here or in the tab the emailed link opened
  useEffect(() => {
    if (user) setAccount(null)
  }, [user])
  // someone who pressed Save and then logged in right here gets what they asked for
  useEffect(() => {
    if (!user || !saveNow) return
    setSaveNow(false)
    studio.save()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, saveNow])

  async function share() {
    const url = studio.shareUrl()
    try {
      await navigator.clipboard.writeText(url)
      toast(studio.presetId ? 'Link copied. It opens this look on the sample photo.' : 'Link copied. It carries the settings, but not your photo.')
    } catch {
      window.prompt('Copy this link', url)
    }
  }

  function onKey(e) {
    if (exportOpen || account || saving !== null || e.target.closest?.('input, textarea, [contenteditable="true"], [role="menu"]')) return
    const k = e.key.toLowerCase()
    if (e.metaKey || e.ctrlKey) {
      if (k === 'z' || k === 'y') {
        e.preventDefault()
        k === 'y' || e.shiftKey ? studio.eraser.redo() : studio.eraser.undo()
      } else if (k === 's') {
        e.preventDefault()
        if (!signingIn) studio.save()
      }
    } else if (e.altKey) return
    else if (k === 'e') setTool((t) => (t === 'eraser' ? 'view' : 'eraser'))
    else if (k === 'v' || k === 'escape') setTool('view')
    else if (k === 'c' || k === '\\') setComparing((c) => !c)
    else if (k === '[') setBrush((b) => Math.max(10, Math.round(b / 1.2)))
    else if (k === ']') setBrush((b) => Math.min(400, Math.round(b * 1.2)))
  }
  function onPaste(e) {
    if (saving !== null || exportOpen || account) return
    const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'))
    if (f) studio.openFile(f)
  }

  // one subscription, always the latest handlers
  const handlers = useRef({})
  handlers.current = { onKey, onPaste }
  useEffect(() => {
    const key = (e) => handlers.current.onKey(e)
    const paste = (e) => handlers.current.onPaste(e)
    window.addEventListener('keydown', key)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('paste', paste)
    }
  }, [])

  return (
    <>
      {/* the engine must not change under a save in progress */}
      <div className="flex min-h-svh flex-col md:h-svh" inert={saving !== null}>
        <AppHeader onAccount={(mode) => setAccount({ mode, save: false })}>
          <Tip label="A combination you might not have tried">
            <Button variant="ghost" size="sm" aria-label="Surprise me" onClick={() => studio.update(randomSettings(studio.settings))}>
              <Dices /><span className="max-sm:hidden">Surprise me</span>
            </Button>
          </Tip>
          <Tip label="Copy a link that opens these settings">
            <Button variant="ghost" size="sm" aria-label="Share" onClick={share}><LinkIcon /><span className="max-sm:hidden">Share</span></Button>
          </Tip>
          <Button variant="outline" size="sm" className="mx-1 shadow-none" aria-label="Export" disabled={!image} onClick={() => setExportOpen(true)}>
            <Download /><span className="max-sm:hidden">Export</span>
          </Button>
          <Button size="sm" disabled={!image || isSaved || studio.loading || signingIn} onClick={studio.save}>
            {isSaved ? <Check /> : <Save />}{isSaved ? 'Saved' : 'Save'}
          </Button>
        </AppHeader>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <main className="relative h-[52svh] shrink-0 max-md:sticky max-md:top-16 max-md:z-10 md:h-auto md:min-w-0 md:flex-1">
            <h1 className="sr-only">Editor</h1>
            <Stage studio={studio} tool={tool} brush={brush} comparing={comparing} />
            <Toolbar {...{ studio, tool, setTool, brush, setBrush, comparing, setComparing }} />
          </main>
          <aside className="shrink-0 overflow-y-auto border-t bg-card md:w-[320px] md:border-t-0 md:border-l" aria-label="Drawing settings">
            <ControlPanel studio={studio} />
          </aside>
        </div>
      </div>

      {saving !== null && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/60 backdrop-blur-[2px]" role="status">
          <div className="flex items-center gap-3 rounded-xl border bg-popover px-5 py-4 text-sm shadow-lg">
            <LoaderCircle className="size-4 animate-spin text-brand" />
            {saving < 1 ? `Drawing at full size… ${Math.round(saving * 100)}%` : 'Saving…'}
          </div>
        </div>
      )}
      {account && (
        <AuthDialog
          mode={account.mode}
          onMode={(mode) => setAccount((a) => ({ ...a, mode }))}
          onClose={() => setAccount(null)}
          getNext={studio.keepDraft}
          onLoggedIn={() => account.save && setSaveNow(true)}
        />
      )}
      <ExportDialog studio={studio} open={exportOpen} onOpenChange={setExportOpen} />
    </>
  )
}
