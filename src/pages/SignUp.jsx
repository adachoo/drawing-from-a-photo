import { useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { Alternative, AuthForm, Field, Intro } from '@/components/auth/parts'
import { safeNext, useAuth } from '@/lib/auth'
import { requireSupabase } from '@/lib/supabase'

export default function SignUp() {
  const { user, loading } = useAuth()
  const { search } = useLocation()
  const [params] = useSearchParams()
  const [sentTo, setSentTo] = useState(null)

  if (loading) return null
  if (user) return <Navigate to={safeNext(params.get('next'))} replace />

  if (sentTo) {
    return (
      <>
        <Intro eyebrow="Almost there" title="Check your inbox.">
          We sent a confirmation link to <strong className="font-medium break-words text-foreground">{sentTo}</strong>. Open it to start drawing.
        </Intro>
        <Alternative prompt="Already confirmed?" to={`/${search}`}>Login</Alternative>
      </>
    )
  }

  async function signUp({ email, password }) {
    const { data, error } = await (await requireSupabase()).auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${location.origin}/app` },
    })
    if (error) throw error
    // no session means the project asks for email confirmation
    if (!data.session) setSentTo(email)
  }

  return (
    <>
      <Intro title="Start drawing.">Create an account to turn your photos<br />into drawings and keep them.</Intro>
      <AuthForm submit="Sign Up" onSubmit={signUp}>
        <Field id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" />
        <Field id="password" label="Password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" />
      </AuthForm>
      <Alternative prompt="Already have an account?" to={`/${search}`}>Login</Alternative>
    </>
  )
}
