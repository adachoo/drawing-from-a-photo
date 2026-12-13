import { useState } from 'react'
import { Alternative, AuthForm, Field, Intro } from '@/components/auth/parts'
import { requireSupabase } from '@/lib/supabase'

export default function ForgotPassword() {
  const [sent, setSent] = useState(false)

  async function send({ email }) {
    const { error } = await (await requireSupabase()).auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` })
    if (error) throw error
    setSent(true)
  }

  return (
    <>
      {sent ? (
        <Intro title="Check your inbox.">If that address has an account, a link to choose a new password is on its way.</Intro>
      ) : (
        <>
          <Intro title="Forgot password?">Enter your email and we’ll send you a link<br />to choose a new one.</Intro>
          <AuthForm submit="Send link" onSubmit={send}>
            <Field id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" />
          </AuthForm>
        </>
      )}
      <Alternative prompt="Remembered it?" to="/">Login</Alternative>
    </>
  )
}
