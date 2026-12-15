import { useState } from 'react'
import { XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Alternative, AuthForm, EmailField, NewPasswordField, PasswordField } from '@/components/auth/parts'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { authMessage } from '@/lib/auth'
import { requireSupabase } from '@/lib/supabase'

const auth = async () => (await requireSupabase()).auth

// Emailed links come back to a page of ours; `next` rides along in its query, because Supabase uses the hash.
const query = (next) => (next ? `?next=${encodeURIComponent(next)}` : '')
const confirmUrl = (next) => `${location.origin}${next ? `/login${query(next)}` : '/app'}`
const resetUrl = (next) => `${location.origin}/reset-password${query(next)}`

const TEXT = {
  login: ['Log in', 'Open your saved drawings and keep editing.'],
  signup: ['Create an account', 'It’s free. Save your drawings and keep editing them later.'],
  forgot: ['Forgot password?', 'Enter your email and we’ll send you a link to choose a new one.'],
  reset: ['New password'],
  expired: ['Link expired', 'This password link is invalid or has already been used.'],
}

/** After a sign-up: where the confirmation link went, and what to do when it doesn't arrive. */
function ConfirmEmail({ email, next, onMode }) {
  const [state, setState] = useState('idle') // idle, busy, sent
  async function resend() {
    setState('busy')
    try {
      const { error } = await (await auth()).resend({ type: 'signup', email, options: { emailRedirectTo: confirmUrl(next) } })
      if (error) throw error
      setState('sent')
    } catch (e) {
      toast.error(authMessage(e))
      setState('idle')
    }
  }
  return (
    <div className="grid border-t pt-3">
      <Alternative prompt="No email after a few minutes?" onClick={resend} disabled={state !== 'idle'}>
        {state === 'sent' ? 'Sent again' : 'Send it again'}
      </Alternative>
      <Alternative prompt="Already have an account?" onClick={() => onMode('login')}>Log in</Alternative>
    </div>
  )
}

/**
 * Everything about accounts, in one dialog: `mode` is login, signup, forgot, reset or expired.
 * The public pages open it from their route, the editor over the drawing, so nothing is lost.
 * `getNext` gives the in-app path to return to after an emailed link; `onLoggedIn` runs after a login right here.
 */
export default function AuthDialog({ mode, onMode, onClose, getNext, onLoggedIn, onPasswordSaved, email, notice }) {
  const [sent, setSent] = useState(null) // { kind: 'confirm' | 'reset', email, next }
  const go = (m) => {
    setSent(null)
    onMode(m)
  }

  async function logIn({ email, password }) {
    const { error } = await (await auth()).signInWithPassword({ email, password })
    // signed up earlier, but never opened the link: offer to send it again
    if (error?.code === 'email_not_confirmed') return setSent({ kind: 'confirm', email, next: await getNext?.() })
    if (error) throw error
    onLoggedIn?.()
  }
  async function signUp({ email, password }) {
    const next = await getNext?.()
    const { data, error } = await (await auth()).signUp({ email, password, options: { emailRedirectTo: confirmUrl(next) } })
    if (error) throw error
    // no session means the project asks for email confirmation
    if (data.session) onLoggedIn?.()
    else setSent({ kind: 'confirm', email, next })
  }
  async function forgot({ email }) {
    const next = await getNext?.()
    const { error } = await (await auth()).resetPasswordForEmail(email, { redirectTo: resetUrl(next) })
    if (error) throw error
    setSent({ kind: 'reset', email })
  }
  async function reset({ password }) {
    const { error } = await (await auth()).updateUser({ password })
    if (error) throw error
    onPasswordSaved()
  }

  let [title, intro] = TEXT[mode]
  if (mode === 'reset') intro = `Choose a new password for ${email}.`
  if (sent) {
    title = 'Check your inbox'
    intro =
      sent.kind === 'reset' ? (
        'If that address has an account, a link to choose a new password is on its way.'
      ) : (
        <>We sent a confirmation link to <strong className="font-medium break-words text-foreground">{sent.email}</strong>. Open it in this browser to finish.</>
      )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100svh-2rem)] gap-5 overflow-y-auto rounded-xl border-0 p-6 sm:max-w-[440px] sm:p-9">
        <div className="pr-8">
          <DialogTitle className="mb-1.5 font-serif text-[31px] leading-10 font-normal">{title}</DialogTitle>
          <DialogDescription className="leading-[22px]">{intro}</DialogDescription>
        </div>

        {sent ? (
          sent.kind === 'confirm' ? <ConfirmEmail {...sent} onMode={go} /> : <Alternative prompt="Remembered it?" onClick={() => go('login')}>Log in</Alternative>
        ) : mode === 'login' ? (
          <>
            <AuthForm key="login" submit="Log in" notice={notice} onSubmit={logIn}>
              <EmailField />
              <PasswordField autoComplete="current-password">
                <button type="button" onClick={() => go('forgot')} className="justify-self-end rounded-sm text-[13px] leading-6 font-medium text-brand hover:underline">Forgot password?</button>
              </PasswordField>
            </AuthForm>
            <Alternative prompt="New here?" onClick={() => go('signup')}>Create an account</Alternative>
          </>
        ) : mode === 'signup' ? (
          <>
            <AuthForm key="signup" submit="Create account" onSubmit={signUp}>
              <EmailField />
              <NewPasswordField label="Password" />
            </AuthForm>
            <Alternative prompt="Already have an account?" onClick={() => go('login')}>Log in</Alternative>
          </>
        ) : mode === 'forgot' ? (
          <>
            <AuthForm key="forgot" submit="Send link" onSubmit={forgot}>
              <EmailField />
            </AuthForm>
            <Alternative prompt="Remembered it?" onClick={() => go('login')}>Log in</Alternative>
          </>
        ) : mode === 'reset' ? (
          <AuthForm key="reset" submit="Save password" onSubmit={reset}>
            <NewPasswordField label="New password" />
          </AuthForm>
        ) : (
          <Button className="h-[50px] text-[15px] font-semibold" onClick={() => go('forgot')}>Send a new link</Button>
        )}

        {/* last, so the dialog opens with the first field focused */}
        <DialogClose asChild>
          <Button variant="ghost" size="icon" aria-label="Close" className="absolute top-2.5 right-2.5 size-11"><XIcon className="size-5" /></Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
