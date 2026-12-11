import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import './index.css'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, FullPageSpinner, RequireAuth } from '@/lib/auth'
import WelcomeLayout from '@/components/landing/WelcomeLayout'
import BlogLayout from '@/components/blog/BlogLayout'
import Home from '@/pages/Home'
import SignUp from '@/pages/SignUp'
import ForgotPassword from '@/pages/ForgotPassword'
import ResetPassword from '@/pages/ResetPassword'

const Editor = lazy(() => import('@/pages/Editor'))
const Gallery = lazy(() => import('@/pages/Gallery'))
const BlogIndex = lazy(() => import('@/pages/blog/BlogIndex'))
const ArtAsCapital = lazy(() => import('@/pages/blog/ArtAsCapital'))

// No StrictMode: its double mount would destroy the editor's WebGL context.
createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <TooltipProvider delayDuration={350}>
      <BrowserRouter>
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
              <Route path="art-as-capital" element={<ArtAsCapital />} />
              <Route path="*" element={<Navigate to="/blog" replace />} />
            </Route>
            <Route element={<RequireAuth />}>
              <Route path="app/:id?" element={<Editor />} />
              <Route path="gallery" element={<Gallery />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster position="top-center" toastOptions={{ classNames: { toast: '!bg-popover !text-popover-foreground !border-border !font-sans' } }} />
    </TooltipProvider>
  </AuthProvider>,
)
