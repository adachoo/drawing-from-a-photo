import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { configured, getSupabase, previewMode, requireSupabase } from './supabase'

const AuthContext = createContext({ user: null, loading: true })

const RETURNING_KEY = 'dfap-returning'

/** True once someone has been signed in on this browser: the home page then says "Welcome back." */
export function isReturning() {
  try {
    return localStorage.getItem(RETURNING_KEY) === '1'
  } catch {
    return false
  }
}
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: configured })

  useEffect(() => {
    if (!configured) return
    let unsubscribe = () => {}
    let gone = false
    const apply = (session) =>
      setState((prev) => {
        const user = session?.user ?? null
        if (user) {
          try {
            localStorage.setItem(RETURNING_KEY, '1')
          } catch {}
        }
        // token refreshes must not look like a different user
        return !prev.loading && prev.user?.id === user?.id ? prev : { user, loading: false }
      })
    getSupabase().then(
      (sb) => {
        if (gone) return
        sb.auth.getSession().then(
          ({ data }) => apply(data.session),
          () => apply(null),
        )
        const { data } = sb.auth.onAuthStateChange((_event, session) => apply(session))
        unsubscribe = () => data.subscription.unsubscribe()
      },
      () => apply(null),
    )
    return () => {
      gone = true
      unsubscribe()
    }
  }, [])

  return <AuthContext value={state}>{children}</AuthContext>
}

/** Ends the session on this device; the auth listener then clears `user`. */
export async function logOut() {
  const { error } = await (await requireSupabase()).auth.signOut({ scope: 'local' })
  if (error) toast.error(error.message)
}

/** Only follow in-app paths. */
export const safeNext = (next) => (next && /^\/(?![/\\])/.test(next) ? next : '/app')

/** Error Supabase appends to the URL when an emailed link is invalid or expired. */
export const linkError = () => new URLSearchParams(location.hash.slice(1)).get('error_description')

export function FullPageSpinner() {
  return (
    <div className="grid min-h-svh place-items-center" role="status" aria-label="Loading">
      <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
    </div>
  )
}

export function RequireAuth() {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (previewMode || user) return <Outlet />
  if (loading) return <FullPageSpinner />
  const error = linkError()
  const hash = error ? '' : loc.hash
  return <Navigate to={`/?next=${encodeURIComponent(loc.pathname + hash)}`} state={{ error }} replace />
}
