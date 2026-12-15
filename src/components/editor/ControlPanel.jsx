import { useRef } from 'react'
import { Pencil, PenTool, Plus, RefreshCw, RotateCcw } from 'lucide-react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { inkOn } from '@/engine/style'
import { COLORS, PAPERS, PENCILS, PRESETS, STYLES, startSettings } from '@/editor/settings'

const pct = (v) => `${Math.round(v * 100)}`
const signed = (v) => (v > 0 ? `+${pct(v)}` : pct(v))
const rgb = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`
const tile =
  'relative aspect-square overflow-hidden rounded-md ring-offset-2 ring-offset-card transition outline-none focus-visible:ring-2 focus-visible:ring-ring'

function Section({ title, children }) {
  return (
    <section className="grid gap-4 border-b px-5 py-5">
      <h2 className="font-serif text-[17px] leading-none">{title}</h2>
      {children}
    </section>
  )
}

function ControlSlider({ label, value, onChange, min = 0, max = 1, step = 0.01, format = pct, hint, children }) {
  return (
    <div className="grid gap-2.5" title={hint}>
      <div className="flex items-baseline justify-between">
        <span className="text-[13px]">{label}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{format(value)}</span>
      </div>
      <Slider value={[value]} onValueChange={([v]) => onChange(v)} min={min} max={max} step={step} aria-label={label} />
      {children}
    </div>
  )
}

export default function ControlPanel({ studio }) {
  const { settings: s, update, image, presetId, choosePreset, openFile } = studio
  const fileInput = useRef(null)
  const preset = PRESETS.find((p) => p.id === presetId)
  const ownThumb = image && !presetId ? image.url : null
  const slider = (key) => ({ value: s[key], onChange: (v) => update({ [key]: v }) })
  const paper = PAPERS.find((p) => p.id === s.paper) ?? PAPERS[0]
  // Radix reports '' when the active item is clicked again
  const toggle = (key) => ({ type: 'single', value: s[key], onValueChange: (v) => v && update({ [key]: v }) })

  return (
    <>
      <Section title="Photo">
        <div className="grid grid-cols-4 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              title={p.name}
              aria-label={`Use sample photo: ${p.name}`}
              aria-pressed={presetId === p.id}
              className={cn(tile, presetId === p.id ? 'ring-2 ring-primary' : 'opacity-75 hover:opacity-100')}
              onClick={() => choosePreset(p.id)}
            >
              <img src={p.thumb} alt="" className="h-full w-full object-cover" draggable={false} />
            </button>
          ))}
          <button
            type="button"
            title="Upload your own photo (or drop / paste it anywhere)"
            aria-label="Upload your own photo"
            className={cn(tile, 'grid place-items-center border border-dashed border-foreground/30 text-muted-foreground hover:border-primary hover:text-brand', ownThumb && 'border-solid ring-2 ring-primary')}
            onClick={() => fileInput.current.click()}
          >
            {ownThumb ? <img src={ownThumb} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Plus className="size-4" />}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Photo file"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) openFile(f)
              e.target.value = ''
            }}
          />
        </div>
        <p className="text-xs leading-snug text-muted-foreground">
          {preset ? `Sample photo: ${preset.name}. ` : image ? `${image.name} · ${image.width}×${image.height}. ` : ''}
          Photos are uploaded only when you save.
        </p>
      </Section>

      <Section title="Tool">
        <ToggleGroup {...toggle('medium')} aria-label="Drawing tool" spacing={1} className="w-full rounded-md bg-muted p-1">
          {[['pencil', Pencil, 'Pencil'], ['ink', PenTool, 'Ink pen']].map(([v, Icon, name]) => (
            <ToggleGroupItem key={v} value={v} size="sm" className="flex-1 text-[13px] data-[state=on]:bg-card data-[state=on]:shadow-sm">
              <Icon />{name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="grid gap-2.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px]">Colour</span>
            <span className="text-xs text-muted-foreground">{COLORS.find((c) => c.id === s.color)?.name}</span>
          </div>
          <ToggleGroup {...toggle('color')} aria-label={s.medium === 'pencil' ? 'Pencil colour' : 'Ink colour'} spacing={3}>
            {COLORS.map((c) => (
              <ToggleGroupItem
                key={c.id}
                value={c.id}
                aria-label={c.name}
                title={c.name}
                className="size-8 min-w-8 rounded-full border-4 p-0 ring-offset-2 ring-offset-card data-[state=on]:ring-2 data-[state=on]:ring-primary"
                // the colour as it looks on the chosen paper
                style={{ background: rgb(inkOn({ ...s, color: c.id }, paper.color)), borderColor: rgb(paper.color) }}
              />
            ))}
          </ToggleGroup>
        </div>
        {s.medium === 'pencil' && (
          <ControlSlider label="Pencil hardness" {...slider('hardness')} max={8} step={1} format={(v) => PENCILS[v]}>
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>4H · hard</span><span>HB</span><span>soft · 8B</span>
            </div>
          </ControlSlider>
        )}
      </Section>

      <Section title="Style">
        <ToggleGroup {...toggle('style')} aria-label="Drawing style" spacing={2} className="grid w-full grid-cols-2 items-stretch gap-2">
          {STYLES.map((st) => (
            <ToggleGroupItem
              key={st.id}
              value={st.id}
              className="h-auto flex-col items-start justify-start gap-1 border px-3 py-2.5 text-left whitespace-normal data-[state=on]:border-primary data-[state=on]:bg-primary/8"
            >
              <span className="text-[13px] text-foreground">{st.name}</span>
              <span className="text-[11px] leading-tight font-normal text-muted-foreground">{st.hint}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Section>

      <Section title="Lines">
        <ControlSlider label="Thickness" {...slider('thickness')} />
        <ControlSlider label="Density" {...slider('density')} />
        <ControlSlider label="Looseness" {...slider('looseness')} hint="How freely the hand moves" />
        <ControlSlider label="Outlines" {...slider('detail')} hint="How many contour lines are drawn" />
      </Section>

      <Section title="Light">
        <ControlSlider label="Brightness" {...slider('light')} min={-0.4} max={0.4} format={signed} />
        <ControlSlider label="Contrast" {...slider('contrast')} min={0.5} max={2} format={(v) => v.toFixed(2)} />
        <ControlSlider label="Background fade" {...slider('fade')} hint="Let the drawing dissolve into blank paper" />
      </Section>

      <Section title="Paper">
        <ToggleGroup {...toggle('paper')} aria-label="Paper" spacing={3}>
          {PAPERS.map((p) => (
            <ToggleGroupItem
              key={p.id}
              value={p.id}
              aria-label={p.name}
              title={p.name}
              className="size-8 min-w-8 rounded-full border border-black/15 p-0 ring-offset-2 ring-offset-card data-[state=on]:ring-2 data-[state=on]:ring-primary"
              style={{ background: p.swatch ? `${rgb(p.color)} url("${p.swatch}") center / 200% repeat` : rgb(p.color) }}
            />
          ))}
        </ToggleGroup>
      </Section>

      <div className="flex gap-2 p-5">
        <Button variant="secondary" size="sm" className="flex-1" title="Same settings, a new hand" onClick={() => update({ seed: Math.floor(Math.random() * 9999) })}>
          <RefreshCw />New strokes
        </Button>
        <Button variant="ghost" size="sm" className="flex-1" onClick={() => update({ ...startSettings(preset), seed: s.seed })}>
          <RotateCcw />Reset
        </Button>
      </div>
    </>
  )
}
