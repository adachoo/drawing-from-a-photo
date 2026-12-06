import { Columns2, Eraser, MousePointer2, Redo2, Trash2, Undo2 } from 'lucide-react'
import { cn } from 'cn'
import Tip from '@/components/Tip'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'

const mac = /Mac|iPhone|iPad/.test(navigator.platform)

function Tool({ label, hint = label, keys, icon: Icon, active, ...props }) {
  return (
    <Tip label={hint} keys={keys}>
      <Button variant={active ? 'secondary' : 'ghost'} size="icon-sm" aria-label={label} aria-pressed={active} {...props}>
        <Icon />
      </Button>
    </Tip>
  )
}

export default function Toolbar({ studio, tool, setTool, brush, setBrush, comparing, setComparing }) {
  const { eraser, history } = studio
  const open = tool === 'eraser'
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-3">
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border bg-popover/90 p-1 shadow-lg backdrop-blur-md max-sm:[&_[data-slot=separator]]:hidden">
        <Tool label="Look" keys="V" icon={MousePointer2} active={!open} onClick={() => setTool('view')} />
        <Tool label="Eraser" hint="Eraser: paint to lift strokes off the paper" keys="E" icon={Eraser} active={open} onClick={() => setTool('eraser')} />
        <div className={cn('overflow-hidden transition-[width,opacity] duration-200', open ? 'w-24 opacity-100 sm:w-36' : 'w-0 opacity-0')} inert={!open}>
          <div className="flex w-24 items-center gap-2 px-2.5 py-1 sm:w-36" title="Eraser size  [ ]">
            <span className="size-1.5 shrink-0 rounded-full bg-foreground/60" />
            <Slider value={[brush]} onValueChange={([v]) => setBrush(v)} min={10} max={400} step={1} aria-label="Eraser size" />
            <span className="size-3 shrink-0 rounded-full bg-foreground/60" />
          </div>
        </div>
        <Separator orientation="vertical" className="mx-1 !h-5" />
        <Tool label="Undo erase" keys={mac ? '⌘Z' : 'Ctrl+Z'} icon={Undo2} disabled={!history.past.length} onClick={eraser.undo} />
        <Tool label="Redo erase" keys={mac ? '⇧⌘Z' : 'Ctrl+Y'} icon={Redo2} disabled={!history.future.length} onClick={eraser.redo} />
        <Tool label="Restore everything erased" icon={Trash2} disabled={!history.strokes.length} onClick={eraser.clearAll} />
        <Separator orientation="vertical" className="mx-1 !h-5" />
        <Tip label="Show the original photo" keys="C">
          <Button variant={comparing ? 'secondary' : 'ghost'} size="sm" aria-label="Compare" aria-pressed={comparing} onClick={() => setComparing(!comparing)}>
            <Columns2 /><span className="max-sm:hidden">Compare</span>
          </Button>
        </Tip>
      </div>
    </div>
  )
}
