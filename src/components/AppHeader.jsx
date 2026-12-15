import { Link, useLocation, useNavigate } from 'react-router'
import { CircleUser, Images, LogIn, LogOut, Moon, Plus, Sun, UserPlus } from 'lucide-react'
import Logo from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { logOut, useAuth } from '@/lib/auth'
import { previewMode } from '@/lib/supabase'
import { useTheme } from '@/lib/theme'

/**
 * Header of the tool pages; `children` are the page's own actions.
 * `onAccount('login' | 'signup')` opens the account dialog, on pages that work without an account.
 */
export default function AppHeader({ children, onAccount }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [dark, toggleTheme] = useTheme()

  async function leave() {
    await logOut()
    // pages that need an account would ask for a login straight away; a new drawing can simply go on
    if (pathname !== '/app') navigate('/')
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-1 border-b bg-background px-3 sm:px-5">
      <Link to="/" className="mr-auto flex min-w-0 items-center gap-3 rounded-md font-semibold" aria-label="Drawing from a Photo, home">
        <Logo />
        <span className="truncate max-lg:hidden">Drawing from a Photo</span>
      </Link>
      {children}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Menu"><CircleUser className="size-5" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {user || previewMode ? (
            <>
              <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user?.email ?? 'Preview: Supabase not connected'}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link to="/app"><Plus />New drawing</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/gallery"><Images />My drawings</Link></DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => onAccount?.('login')}><LogIn />Log in</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onAccount?.('signup')}><UserPlus />Create an account</DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem onSelect={toggleTheme}>{dark ? <Sun /> : <Moon />}{dark ? 'Light theme' : 'Dark theme'}</DropdownMenuItem>
          {user && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={leave}><LogOut />Log out</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
