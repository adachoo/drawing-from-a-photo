# Drawing from a Photo

Turns a photo into a hand-drawn drawing in the browser (WebGL2). Plain JavaScript (no TypeScript): React 19,
React Router 8, Vite, Tailwind v4, shadcn/ui as JSX, Supabase. Hosted on Vercel. `@/` means `src/`.

## Commands
- `npm run dev`: dev server on http://localhost:5173. Without `.env.local`, saving and login are off.
- `npm run build`: builds `dist/` and pre-renders the blog. There are no tests or linter: build and run the app to check.

## Decisions belong to the person
- Ask before changing the design or copy, the database schema, dependencies, or the look of the drawings.
- When a choice is open, describe the options and recommend one; let the person pick it.
- Commit, push or deploy only when asked. Never run SQL against Supabase: hand over the migration to run.

## Don't break
- No `<StrictMode>`: it destroys the editor's WebGL context.
- Keep `src/engine/shaders.js` identical to the legacy app unless the person asks to change the drawings' look.
- Share links are public: keep the keys in `src/editor/settings.js` (`KEYS`, `PRESETS`) readable.
- Blog pages render in Node at build time: no `window`, `document` or `localStorage` outside effects and handlers.
- Load Supabase only through `getSupabase()`/`requireSupabase()` in `src/lib/supabase.js`, and `await` every query.
- Keep keys private: never commit `.env.local`, show keys in output, or put the `service_role` key in code.
- Only the publishable key goes in `VITE_` variables: visitors can see all of them.
- Migrations in `supabase/migrations/` must be safe to run twice (`if not exists`, `drop policy if exists`).
- Import `cn` from the `cn` package; `src/lib/utils.js` does not exist.
- Use the colour tokens in `src/index.css` (`bg-background`, `text-brand`…), not raw hex.

## Assets
- Originals in `new_assets/` and `briefs/samples/` stay out of git; commit only WebP copies in `src/assets/`.
- `briefs/*.png` are design briefs from Figma; `legacy-app/` is reference only.
