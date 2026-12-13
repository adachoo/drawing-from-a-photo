import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { Alternative, AuthForm, Field, Intro } from '@/components/auth/parts'
import { Button } from '@/components/ui/button'
import { isReturning, linkError, logOut, safeNext, useAuth } from '@/lib/auth'
import { requireSupabase } from '@/lib/supabase'

async function login({ email, password }) {
  const { error } = await (await requireSupabase()).auth.signInWithPassword({ email, password })
  if (error) throw error
}

export default function Home() {
  const { user, loading } = useAuth()
  const { search, state } = useLocation()
  const [params, setParams] = useSearchParams()

  // until the session is known, don't show a signed-in user the login form
  if (loading) return null
  if (user && params.has('next')) return <Navigate to={safeNext(params.get('next'))} replace />

  if (user) {
    return (
      <>
        <Intro title="Welcome back.">A little inspiration is waiting for you.<br />Pick up where you left off.</Intro>
        <div className="grid gap-3">
          <Button asChild className="h-[54px] font-semibold"><Link to="/app">Start a new drawing</Link></Button>
          <Button asChild variant="outline" className="h-[54px] shadow-none"><Link to="/gallery">My drawings</Link></Button>
        </div>
        <p className="flex flex-wrap justify-center gap-x-[5px] border-t pt-[22px] text-xs text-muted-foreground">
          <span className="max-w-full truncate">Signed in as {user.email}.</span>
          <button type="button" onClick={logOut} className="font-semibold text-brand hover:underline">Log out</button>
        </p>
      </>
    )
  }

  return (
    <>
      {isReturning() ? (
        <Intro title="Welcome back.">A little inspiration is waiting for you.<br />Log in to pick up where you left off.</Intro>
      ) : (
        // the brief leaves 14px more air above the form here than on the "Welcome back." panel
        <div className="mb-3.5">
          <Intro title="Log in or create new account">
            <span className="font-semibold">With this app, you can turn your photos into beautiful artistic sketches – something you’ll love!</span>
          </Intro>
        </div>
      )}
      <AuthForm
        submit="Login"
        notice={state?.error ?? linkError()}
        onSubmit={async (v) => {
          // set the destination first, so signing in goes straight there
          if (!params.has('next')) setParams({ next: '/app' }, { replace: true })
          await login(v)
        }}
      >
        <Field id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" />
        <Field id="password" label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" />
        <Link to="/forgot-password" className="self-end text-xs leading-[15px] font-medium text-brand hover:underline">Forgot Password?</Link>
      </AuthForm>
      <Alternative prompt="New to Drawing from a Photo?" to={`/signup${search}`}>Sign Up</Alternative>
    </>
  )
}
