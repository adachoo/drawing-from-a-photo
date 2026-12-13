import { Link } from 'react-router'
import { CircleUser, Images, LogOut, Moon, Plus, Sun } from 'lucide-react'
import { toast } from 'sonner'
import Logo from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useAuth } from '@/lib/auth'
import { requireSupabase } from '@/lib/supabase'
import { useTheme } from '@/lib/theme'

/** Header of the tool pages; `children` are the page's own actions. */
export default function AppHeader({ children }) {
  const { user } = useAuth()
  const [dark, toggleTheme] = useTheme()

  async function logOut() {
    const { error } = await (await requireSupabase()).auth.signOut({ scope: 'local' })
    if (error) toast.error(error.message)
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
          <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user?.email ?? 'Preview: Supabase not connected'}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild><Link to="/app"><Plus />New drawing</Link></DropdownMenuItem>
          <DropdownMenuItem asChild><Link to="/gallery"><Images />My drawings</Link></DropdownMenuItem>
          <DropdownMenuItem onSelect={toggleTheme}>{dark ? <Sun /> : <Moon />}{dark ? 'Light theme' : 'Dark theme'}</DropdownMenuItem>
          {user && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={logOut}><LogOut />Log out</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
