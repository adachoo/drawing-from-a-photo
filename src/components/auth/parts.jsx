import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authMessage } from '@/lib/auth'

const field = 'h-[50px] bg-card px-4 text-base shadow-none md:text-sm'

export function Field({ label, id, ...props }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-[13px] leading-4">{label}</Label>
      <Input id={id} name={id} required className={field} {...props} />
    </div>
  )
}

export const EmailField = (props) => (
  <Field id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" {...props} />
)

/** A password input with a button that shows what was typed. Extra props go to the input. */
export function PasswordField({ label = 'Password', id = 'password', children, ...props }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-[13px] leading-4">{label}</Label>
      <div className="relative">
        <Input id={id} name={id} required type={shown ? 'text' : 'password'} className={`${field} pr-[72px]`} {...props} />
        <button
          type="button"
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-controls={id}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-[3px] right-1 rounded-md px-3 text-[13px] font-semibold text-brand hover:underline"
        >
          {shown ? 'Hide' : 'Show'}
        </button>
      </div>
      {children}
    </div>
  )
}

export const PASSWORD_RULE = 'At least 8 characters, with letters and numbers.'
export const passwordOk = (p) => p.length >= 8 && /\p{L}/u.test(p) && /\d/.test(p)

/**
 * A field for choosing a password, with the rule always under it. While the password breaks the rule
 * the form won't submit, and once the person has left the field or tried to submit, the rule turns red.
 */
export function NewPasswordField({ label }) {
  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)
  const bad = !passwordOk(value)
  const show = touched && bad
  return (
    <PasswordField
      label={label}
      autoComplete="new-password"
      value={value}
      aria-invalid={show || undefined}
      aria-describedby="password-rule"
      ref={(el) => el?.setCustomValidity(bad ? PASSWORD_RULE : '')}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => value && setTouched(true)}
      onInvalid={(e) => {
        e.preventDefault()
        setTouched(true)
        e.currentTarget.focus()
      }}
    >
      <p id="password-rule" role={show ? 'alert' : undefined} className={`text-[13px] leading-snug ${show ? 'text-destructive' : 'text-muted-foreground'}`}>
        {PASSWORD_RULE}
      </p>
    </PasswordField>
  )
}

/** Runs `onSubmit(values)`; anything it throws is shown above the button. */
export function AuthForm({ onSubmit, submit, notice, children }) {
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
      setError(authMessage(err))
    }
    setBusy(false)
  }
  return (
    <form onSubmit={handle} className="flex flex-col gap-4">
      {children}
      {error && <p role="alert" className="rounded-md bg-destructive/8 px-4 py-3 text-[13px] leading-snug text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="h-[50px] w-full text-[15px] font-semibold">{busy ? 'One moment…' : submit}</Button>
    </form>
  )
}

/** A question and a text button, centred under a form. */
export function Alternative({ prompt, onClick, disabled, children }) {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-[13px] text-muted-foreground">
      {prompt}
      <button type="button" onClick={onClick} disabled={disabled} className="min-h-11 rounded-sm font-semibold text-brand hover:underline disabled:opacity-60 disabled:hover:no-underline">
        {children}
      </button>
    </p>
  )
}
