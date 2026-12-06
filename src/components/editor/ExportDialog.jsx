import { useState } from 'react'
import { Download, Link2, Link2Off } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { download, pixelsToPng } from '@/engine/image'

function sizeForLong(long, aspect) {
  return aspect >= 1 ? { w: long, h: Math.max(1, Math.round(long / aspect)) } : { w: Math.max(1, Math.round(long * aspect)), h: long }
}

function ExportForm({ studio, busy, setBusy, close }) {
  const { image, settings } = studio
  const renderer = studio.renderer.current
  const aspect = image.width / image.height
  const maxSize = Math.min(renderer?.maxSize ?? 8192, 12000)
  const [mode, setMode] = useState('original')
  const [size, setSize] = useState(() => sizeForLong(Math.min(4096, Math.max(image.width, image.height)), aspect))
  const [locked, setLocked] = useState(true)
  const [progress, setProgress] = useState(0)

  const out = mode === 'original' ? { w: image.width, h: image.height } : size
  const tooBig = out.w > maxSize || out.h > maxSize || out.w * out.h > 100e6
  const int = (v) => Math.max(1, Math.round(Number(v) || 1))
  const onW = (e) => {
    const w = int(e.target.value)
    setSize({ w, h: locked ? int(w / aspect) : size.h })
  }
  const onH = (e) => {
    const h = int(e.target.value)
    setSize({ h, w: locked ? int(h * aspect) : size.w })
  }

  async function run() {
    setBusy(true)
    setProgress(0)
    try {
      const px = await renderer.renderPixels(settings, out.w, out.h, setProgress)
      download(await pixelsToPng(px, out.w, out.h), `${image.name}-drawing-${out.w}x${out.h}.png`)
      close()
      toast(`Exported ${out.w} × ${out.h} PNG`)
    } catch (e) {
      toast.error(`Export failed: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <ToggleGroup type="single" value={mode} onValueChange={(v) => v && setMode(v)} spacing={1} aria-label="Size" className="w-full rounded-md bg-muted p-1">
        <ToggleGroupItem value="original" size="sm" className="flex-1 data-[state=on]:bg-card data-[state=on]:shadow-sm">Original size</ToggleGroupItem>
        <ToggleGroupItem value="custom" size="sm" className="flex-1 data-[state=on]:bg-card data-[state=on]:shadow-sm">Custom size</ToggleGroupItem>
      </ToggleGroup>

      {mode === 'custom' && (
        <div className="grid gap-3">
          <div className="flex items-end gap-2">
            <div className="grid flex-1 gap-1.5">
              <Label htmlFor="export-w" className="text-xs">Width</Label>
              <Input id="export-w" type="number" min="1" max={maxSize} value={size.w} onChange={onW} />
            </div>
            <Button variant="ghost" size="icon" aria-pressed={locked} aria-label="Lock proportions" title={locked ? 'Proportions locked' : 'Proportions unlocked'} onClick={() => setLocked(!locked)}>
              {locked ? <Link2 /> : <Link2Off />}
            </Button>
            <div className="grid flex-1 gap-1.5">
              <Label htmlFor="export-h" className="text-xs">Height</Label>
              <Input id="export-h" type="number" min="1" max={maxSize} value={size.h} onChange={onH} />
            </div>
          </div>
          <div className="flex gap-1.5">
            {[1080, 2048, 4096, 8192].map((n) => (
              <Button
                key={n}
                variant="outline"
                size="xs"
                onClick={() => {
                  setLocked(true)
                  setSize(sizeForLong(n, aspect))
                }}
              >
                {n === 1080 ? '1080' : `${n / 1024}K`}
              </Button>
            ))}
          </div>
        </div>
      )}

      {tooBig && <p role="alert" className="text-xs text-destructive">That’s larger than this device can render ({maxSize} px max per side, 100 MP total).</p>}

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground tabular-nums">{out.w} × {out.h} px · {((out.w * out.h) / 1e6).toFixed(1)} MP</span>
        <Button disabled={busy || tooBig || !renderer} className="min-w-36" onClick={run}>
          {busy ? `Rendering ${Math.round(progress * 100)}%` : <><Download />Export PNG</>}
        </Button>
      </div>
    </>
  )
}

export default function ExportDialog({ studio, open, onOpenChange }) {
  const [busy, setBusy] = useState(false)
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-normal">Export PNG</DialogTitle>
          <DialogDescription>Rendered fresh at full resolution. It will match the preview stroke for stroke.</DialogDescription>
        </DialogHeader>
        {studio.image && <ExportForm studio={studio} busy={busy} setBusy={setBusy} close={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}
