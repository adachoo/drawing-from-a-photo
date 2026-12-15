import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useParams } from 'react-router'
import { LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { configured, getSupabase, previewMode, requireSupabase } from './supabase'

const AuthContext = createContext({ user: null, loading: true })

const RETURNING_KEY = 'dfap-returning'

/** True once someone has been signed in on this browser: they are offered "Log in" before "Create an account". */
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

const MESSAGES = {
  invalid_credentials: 'That email and password don’t match. Try again, or choose “Forgot password?”.',
  user_already_exists: 'There’s already an account with this email. Log in instead.',
  email_exists: 'There’s already an account with this email. Log in instead.',
  email_address_invalid: 'That email address doesn’t look right. Please check it.',
  email_address_not_authorized: 'We can’t send email to that address yet. Please try again later.',
  over_email_send_rate_limit: 'We can’t send more emails right now. Please try again in an hour.',
  over_request_rate_limit: 'Too many tries. Please wait a few minutes and try again.',
  weak_password: 'That password is too easy to guess. Please choose another.',
  same_password: 'That’s already your password. Please choose a new one.',
}

/** A Supabase error in plain words. */
export const authMessage = (e) => MESSAGES[e?.code] ?? (e?.message || 'Something went wrong. Please try again.')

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

/**
 * Pages that need an account. With `savedOnly` (the editor), only a saved drawing does: anyone can start a new one.
 * The editor keeps one place in the tree either way, so logging in or saving never restarts it.
 */
export function RequireAuth({ savedOnly = false }) {
  const { user, loading } = useAuth()
  const { id } = useParams()
  const loc = useLocation()
  // an emailed link that landed here: let Supabase read the hash before the editor writes its own
  const fromEmail = /(^#|&)(access_token|error_description)=/.test(loc.hash)
  if (previewMode || user || (savedOnly && !id && !fromEmail)) return <Outlet />
  if (loading) return <FullPageSpinner />
  const error = linkError()
  if (savedOnly && !id && !error) return <Outlet />
  const hash = error ? '' : loc.hash
  return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + hash)}`} state={{ error }} replace />
}
