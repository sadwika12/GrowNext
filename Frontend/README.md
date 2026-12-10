# OpportunityHub frontend

React 19 + Vite + Tailwind CSS v4 + React Router 7. Built to work with the OpportunityHub backend in `../backend`.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Start the backend first (`cd ../backend && npm run dev`, port 5000). In development Vite proxies `/api` to `http://localhost:5000`, so the login cookie stays first-party and no CORS setup is needed. Make sure the backend's `CLIENT_ORIGIN` is `http://localhost:5173`.

To point at a deployed API, copy `.env.example` to `.env` and set `VITE_API_BASE_URL`.

## Pages

| Route | Who | What |
|---|---|---|
| `/` | everyone | Landing page. Browse and Post buttons ask guests to log in |
| `/login`, `/register` | guests | Auth pages |
| `/dashboard` | signed in | Summary, 14-day deadline strip, closing soon |
| `/opportunities`, `/opportunities/:id` | signed in | Search, filters, details, apply, save, report |
| `/saved`, `/applications` | signed in | Saved list and drag-and-drop application board |
| `/submit` | signed in | Submit an opportunity with live preview, plus your submissions |
| `/notifications`, `/profile` | signed in | Notifications, profile and skills |
| `/admin/*` | admin | Overview, opportunities, submissions, reports, users |

## Structure

- `src/api/` one file per backend module; `client.js` handles cookies, errors and 401s
- `src/components/ui/` buttons, fields, modal, tabs and other primitives
- `src/components/` shared pieces (cards, hero scene, app shell, route guards)
- `src/pages/` one file per screen
- `src/context/` auth and toast state

## Notes

- The 3D hero is plain CSS `perspective`; it respects `prefers-reduced-motion`.
- Sample cards on the landing and login pages are made-up illustrations.
- This frontend was tested against a throwaway mock of the API, not the real backend and database. The first run against the real backend may reveal small response-shape mismatches; the API layer in `src/api/` is the place to fix them.
