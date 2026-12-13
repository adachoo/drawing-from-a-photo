import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import { Analytics } from '@vercel/analytics/react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, FullPageSpinner, RequireAuth } from '@/lib/auth'
import WelcomeLayout from '@/components/landing/WelcomeLayout'
import BlogLayout from '@/components/blog/BlogLayout'
import BlogPost from '@/pages/blog/BlogPost'
import { posts } from '@/pages/blog/posts'
import Home from '@/pages/Home'
import SignUp from '@/pages/SignUp'
import ForgotPassword from '@/pages/ForgotPassword'
import ResetPassword from '@/pages/ResetPassword'

const Editor = lazy(() => import('@/pages/Editor'))
const Gallery = lazy(() => import('@/pages/Gallery'))
const loadBlogIndex = () => import('@/pages/blog/BlogIndex')
const BlogIndex = lazy(loadBlogIndex)

/**
 * Loads the code of a pre-rendered page. main.jsx waits for it before hydrating: a section still
 * waiting for its code can't take an update (such as the login state arriving), and React would
 * throw its HTML away and draw it again.
 */
export function preloadPage(pathname) {
  const slug = pathname.match(/^\/blog\/([^/]+)\/?$/)?.[1]
  if (slug) return posts.find((p) => p.slug === slug)?.load() ?? Promise.resolve()
  if (/^\/blog\/?$/.test(pathname)) return loadBlogIndex()
  return Promise.resolve()
}

/**
 * The whole app inside a router of the caller's choice: BrowserRouter in the
 * browser (main.jsx), StaticRouter when the blog is pre-rendered (entry-server.jsx).
 */
export default function App({ router }) {
  return (
    <AuthProvider>
      <TooltipProvider delayDuration={350}>
        {router(
          <Suspense fallback={<FullPageSpinner />}>
            <Routes>
              <Route element={<WelcomeLayout />}>
                <Route index element={<Home />} />
                <Route path="login" element={<Navigate to="/" replace />} />
                <Route path="signup" element={<SignUp />} />
                <Route path="forgot-password" element={<ForgotPassword />} />
                <Route path="reset-password" element={<ResetPassword />} />
              </Route>
              <Route path="blog" element={<BlogLayout />}>
                <Route index element={<BlogIndex />} />
                <Route path=":slug" element={<BlogPost />} />
              </Route>
              <Route element={<RequireAuth />}>
                <Route path="app/:id?" element={<Editor />} />
                <Route path="gallery" element={<Gallery />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>,
        )}
        <Analytics />
        <Toaster position="top-center" toastOptions={{ classNames: { toast: '!bg-popover !text-popover-foreground !border-border !font-sans' } }} />
      </TooltipProvider>
    </AuthProvider>
  )
}
