import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Upload } from 'lucide-react'
import { cn } from 'cn'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { handOver } from '@/editor/handoff'
import { PRESETS, encodeSettings, startSettings } from '@/editor/settings'
import { logOut, useAuth } from '@/lib/auth'

const imageIn = (data) => [...(data?.files ?? [])].find((f) => f.type.startsWith('image/'))
const hasFiles = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files')

/** The way in: pick, drop or paste a photo, or take a sample. All of them open the editor. */
export default function StartPanel({ member }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const input = useRef(null)
  const [dragging, setDragging] = useState(false)

  function start(file) {
    if (!file) return toast.error('That file is not an image.')
    handOver(file)
    navigate('/app')
  }

  // a photo can be dropped or pasted anywhere on the page, but not behind the login dialog
  const handlers = useRef(null)
  handlers.current = { start, active: pathname === '/' }
  useEffect(() => {
    const over = (e) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      setDragging(handlers.current.active)
    }
    const leave = (e) => !e.relatedTarget && setDragging(false)
    const drop = (e) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      setDragging(false)
      if (handlers.current.active) handlers.current.start(imageIn(e.dataTransfer))
    }
    const paste = (e) => {
      const file = imageIn(e.clipboardData)
      if (file && handlers.current.active) handlers.current.start(file)
    }
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
      window.removeEventListener('paste', paste)
    }
  }, [])

  return (
    <section aria-labelledby="start" className="mx-auto flex w-full max-w-[480px] flex-col gap-6 lg:max-w-none">
      <div className="flex flex-col gap-2.5">
        <h2 id="start" className="font-serif text-[35px] leading-[45px]">Start with a photo.</h2>
        <p className="text-[15px] leading-6 text-muted-foreground">
          {member ? (
            'Choose a style, then download the drawing or save it to My drawings.'
          ) : (
            <>Choose a style and download the drawing. <strong className="font-semibold text-foreground">It’s free, and you don’t need an account.</strong></>
          )}
        </p>
      </div>

      <div className={cn('grid gap-3.5 rounded-[10px] border-[1.5px] border-dashed border-foreground/35 bg-card p-6 transition-colors', dragging && 'border-primary bg-primary/5')}>
        <Button className="h-[54px] w-full text-[15px] font-semibold" onClick={() => input.current.click()}><Upload className="size-[18px]" />Upload a photo</Button>
        <p className="text-center text-[13px] leading-[18px] text-muted-foreground max-sm:hidden pointer-coarse:hidden">or drop it here, or paste it</p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label="Photo file"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) start(imageIn(e.target))
            e.target.value = ''
          }}
        />
      </div>

      <div className="grid gap-2.5">
        <p className="text-[13px] leading-[18px] font-medium">Or try one of these</p>
        <div className="grid grid-cols-3 gap-2.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-label={`Try the sample photo: ${p.name}`}
              onClick={() => navigate(`/app#${encodeSettings(startSettings(p), p.id)}`)}
              className="aspect-3/2 overflow-hidden rounded-md bg-muted transition-opacity outline-none hover:opacity-85 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <img src={p.thumb} alt="" width={240} height={160} draggable={false} className="size-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 border-t pt-[18px] text-[13px] leading-5 text-muted-foreground">
        <p>Your photo stays on your device. It’s uploaded only if you save the drawing to {member ? 'your' : 'an'} account.</p>
        {user && (
          <p className="flex flex-wrap gap-x-[5px]">
            <span className="max-w-full truncate">Signed in as {user.email}.</span>
            <button type="button" onClick={logOut} className="font-semibold text-brand hover:underline">Log out</button>
          </p>
        )}
      </div>
    </section>
  )
}
