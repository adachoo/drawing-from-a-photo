import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import AuthDialog from '@/components/auth/AuthDialog'
import { linkError, safeNext, useAuth } from '@/lib/auth'

const PATHS = { login: '/login', signup: '/signup', forgot: '/forgot-password' }

/** /login, /signup, /forgot-password and /reset-password: the account dialog over the home page. */
export default function Account({ mode }) {
  const { user, loading } = useAuth()
  const { search, state } = useLocation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [notice] = useState(() => state?.error ?? linkError())
  const next = params.get('next')

  // until the session is known, don't show a signed-in user the login form
  if (loading) return null
  if (user && mode !== 'reset') return <Navigate to={safeNext(next)} replace />

  return (
    <AuthDialog
      mode={mode === 'reset' && !user ? 'expired' : mode}
      onMode={(m) => navigate(PATHS[m] + search, { replace: true })}
      onClose={() => navigate('/')}
      getNext={() => next && safeNext(next)}
      email={user?.email}
      notice={notice}
      onPasswordSaved={() => {
        toast('Password changed')
        navigate(safeNext(next), { replace: true })
      }}
    />
  )
}

/** The home page itself has no dialog, unless a broken emailed link landed here. */
export function HomeIndex() {
  const error = linkError()
  return error ? <Navigate to="/login" state={{ error }} replace /> : null
}
