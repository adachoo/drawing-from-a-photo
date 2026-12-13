import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App, { preloadPage } from '@/App'

const root = document.getElementById('root')
const app = <App router={(routes) => <BrowserRouter>{routes}</BrowserRouter>} />

// No StrictMode: its double mount would destroy the editor's WebGL context.
// The blog's pages arrive pre-rendered (scripts/prerender.js): take over their HTML instead of redrawing it.
if (root.hasChildNodes()) preloadPage(location.pathname).finally(() => hydrateRoot(root, app))
else createRoot(root).render(app)
