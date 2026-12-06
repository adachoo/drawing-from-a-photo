import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function Intro({ eyebrow = 'Your creative space', title, children }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11px] leading-[13px] font-semibold tracking-[1.5px] text-brand uppercase">{eyebrow}</p>
      <h2 className="font-serif text-[35px] leading-[45px]">{title}</h2>
      <p className="text-sm leading-[23px] text-muted-foreground">{children}</p>
    </div>
  )
}

export function Field({ label, id, ...props }) {
  return (
    <div className="grid gap-2.5">
      <Label htmlFor={id} className="text-[13px] leading-4">{label}</Label>
      <Input id={id} name={id} required className="h-[54px] bg-card px-4 text-base shadow-none placeholder:text-[#82837b] md:text-sm" {...props} />
    </div>
  )
}

/** Runs `onSubmit(values)`; anything it throws is shown above the button. */
export function AuthForm({ onSubmit, submit, notice, children, after }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(notice ?? null)
  async function handle(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setError(null)
    try {
      await onSubmit(values)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }
  return (
    <form onSubmit={handle} className="flex flex-col gap-[21px]">
      {children}
      {error && <p role="alert" className="rounded-md bg-destructive/8 px-4 py-3 text-[13px] leading-snug text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="h-[54px] w-full font-semibold">{busy ? 'One moment…' : submit}</Button>
      {after}
    </form>
  )
}

export function Alternative({ prompt, to, children }) {
  return (
    <p className="flex flex-wrap justify-center gap-x-[5px] border-t pt-[22px] text-xs text-muted-foreground">
      {prompt}
      <Link to={to} className="font-semibold text-brand hover:underline">{children}</Link>
    </p>
  )
}
