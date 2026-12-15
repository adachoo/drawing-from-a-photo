# Drawing from a Photo

Turns a photo into a hand-drawn pencil or ink drawing. Vite + React, Tailwind CSS v4, shadcn/ui, Supabase.

## Set up

1. **Install:** `npm install`
2. **Create a Supabase project**, open *SQL Editor*, paste `supabase/migrations/0001_init.sql` and run it.
3. **Allow the redirect URLs:** *Authentication → URL Configuration*. Set the Site URL to `http://localhost:5173`
   and add `http://localhost:5173/**` to Redirect URLs. Add your real domain the same way when you deploy.
4. **Add your keys:** `cp .env.example .env.local` and fill in both values.
5. **Run:** `npm run dev`

Without keys, `npm run dev` runs in preview mode: the editor opens without login, and saving is off.
In production, anyone can draw and export; saving needs an account.

Supabase's built-in email sender is heavily rate-limited; connect your own SMTP before launch.

## Deploy

`npm run build` writes a static site to `dist/`. Set the two `VITE_` variables on the host, and make it serve
`index.html` for unknown paths (single-page app).

## Code

- `src/engine/`: the drawing engine (WebGL2), ported from `legacy-app/`. `shaders.js` is byte-identical to the original.
- `src/editor/`: editor state: `useStudio` (photo, settings, saving), `useRenderer` (engine ↔ canvas), eraser, settings.
- `src/lib/`: Supabase client, auth, and saving/loading drawings.
- `src/pages/`, `src/components/`: one page per route and its parts.
