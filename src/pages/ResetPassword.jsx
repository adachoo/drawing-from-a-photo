import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Alternative, AuthForm, Field, Intro } from '@/components/auth/parts'
import { useAuth } from '@/lib/auth'
import { requireSupabase } from '@/lib/supabase'

/** Reached from the emailed link, which signs the user in. */
export default function ResetPassword() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  if (loading) return null
  if (!user) {
    return (
      <>
        <Intro title="Link expired.">This password link is invalid or has already been used.</Intro>
        <Alternative prompt="Still need it?" to="/forgot-password">Send a new link</Alternative>
      </>
    )
  }

  async function save({ password }) {
    const { error } = await (await requireSupabase()).auth.updateUser({ password })
    if (error) throw error
    toast('Password changed')
    navigate('/app', { replace: true })
  }

  return (
    <>
      <Intro title="New password.">Choose a new password for {user.email}.</Intro>
      <AuthForm submit="Save password" onSubmit={save}>
        <Field id="password" label="New password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" />
      </AuthForm>
    </>
  )
}
