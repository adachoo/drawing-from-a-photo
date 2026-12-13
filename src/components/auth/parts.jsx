import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function Intro({ eyebrow = 'Your creative space', title, children }) {
  return (
    <div className="flex flex-col gap-3">
      {eyebrow && <p className="text-[11px] leading-[13px] font-semibold tracking-[1.5px] text-brand uppercase">{eyebrow}</p>}
      <h2 className="font-serif text-[35px] leading-[45px]">{title}</h2>
      {children && <p className="text-sm leading-[23px] text-muted-foreground">{children}</p>}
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

export const PASSWORD_RULE = 'Create a password: at least 8 characters, including numbers and letters.'
export const passwordOk = (p) => p.length >= 8 && /\p{L}/u.test(p) && /\d/.test(p)

/**
 * A field for choosing a password. While the password breaks the rule, the form won't submit, and once
 * the person has left the field or tried to submit, the rule shows under it in place of the browser's bubble.
 */
export function NewPasswordField({ label, id = 'password' }) {
  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)
  const bad = !passwordOk(value)
  const show = touched && bad
  return (
    <div className="grid gap-2.5">
      <Label htmlFor={id} className="text-[13px] leading-4">{label}</Label>
      <Input
        id={id}
        name={id}
        type="password"
        autoComplete="new-password"
        required
        placeholder="At least 8 characters"
        value={value}
        aria-invalid={show || undefined}
        aria-describedby={show ? `${id}-rule` : undefined}
        ref={(el) => el?.setCustomValidity(bad ? PASSWORD_RULE : '')}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => value && setTouched(true)}
        onInvalid={(e) => {
          e.preventDefault()
          setTouched(true)
          e.currentTarget.focus()
        }}
        className="h-[54px] bg-card px-4 text-base shadow-none placeholder:text-[#82837b] md:text-sm"
      />
      {show && (
        <p id={`${id}-rule`} role="alert" className="text-[13px] leading-snug text-destructive">{PASSWORD_RULE}</p>
      )}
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

/** The other way in, as a full-width outlined button: for when it matters as much as the form's own action. */
export function AlternativeButton({ prompt, to, children }) {
  return (
    <div className="grid gap-3 border-t pt-[22px]">
      <p className="text-center text-xs text-muted-foreground">{prompt}</p>
      <Button asChild variant="outline" className="h-[54px] w-full border-foreground bg-transparent font-semibold shadow-none">
        <Link to={to}>{children}</Link>
      </Button>
    </div>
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
