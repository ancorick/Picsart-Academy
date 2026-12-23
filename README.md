# Picsart Academy AI Office

A live map of the Academy's office in the browser: both floors in 2.5D, the lessons that are on in its rooms now, the people
going to them and living between them. With it come a page with the rooms' schedule and a panel for people, courses and
attendance.

## What is where

| Folder | What it is |
|---|---|
| `frontend/` | the site: TypeScript, React, three.js, built by Vite into plain static files (`frontend/README.md`) |
| `backend/` | the service: TypeScript run by Node as it is, Express, SQLite, WebSocket (`backend/README.md`) |
| `scripts/` | `dev.mjs`: both parts started together |
| `docs/` | the photos and plans of the office that the map is drawn from |
| `robots/` | the robots' 3D models and how their pictures are made; not needed to run the site (`robots/README.md`) |
| `vanilla/` | the old version, kept for reference (below) |

The site and the service are two packages, each with its own `package.json` and `node_modules`. The one in this folder has no
packages of its own, only commands that call them.

## Run

Node 22.18 or newer (`node -v`).

    npm run setup          once: installs what both parts need
    npm run dev            the site on http://localhost:5173, the service on http://localhost:3001

Ctrl+C ends both. Changed code of the site shows at once, the service starts again by itself.

At its first start the service makes an admin for the panel (`/admin/`) and prints the password in the terminal; it is also
in `backend/data/admin-password.txt`.

One part alone: `npm run dev:frontend`, `npm run dev:backend`. Without the service the map still works on localhost: it takes
the schedule of the Academy's classrooms service itself, but has no numbers of the office and no other viewers.

Another port for the site: `npm run dev -- --port 5174`. The page on localhost asks for the service at port 3001; if `PORT`
is another one, open the page once with `?backend=http://localhost:<port>` (`?backend=default` forgets it).

## Commands

    npm run setup          npm install in both parts
    npm run dev            both, for work
    npm run build          the types checked, the site built into frontend/dist/
    npm start              the service alone, as it runs when published
    npm run typecheck      the types of both
    npm test               the service's types and checks, the site's unit tests (no browser)
    npm run check          the service asked at every address, then the built site in headless Chrome

Before a push: `npm run typecheck`, `npm test`, `npm run build`, `npm run check`. `check` looks at `frontend/dist/`, so build
first. The site has more of its own (`parity`: beside the old site, `bench`: how fast it is): `frontend/README.md`.

## Settings

Nothing has to be set to run it at home. To change something, copy the example and edit the copy; the copies are never
committed:

- `backend/.env.example` to `backend/.env`: the port, the data folder, the first admin, the keys, the sites let in;
- `frontend/.env.example` to `frontend/.env`: the address of the published service. It ends up in the site's public files:
  no secrets there.

What the service keeps (the database, the schedule's copies) is in `backend/data/`, not in git.

## Publish

- **The site**: Netlify (`netlify.toml`) or Vercel (`vercel.json`), from GitHub. Import the repository and leave its settings as
  they are, the file sets the rest: `frontend/` is built, `frontend/dist/` published.
- **The service**: Render (`render.yaml`, a blueprint). Its `CORS_ORIGINS` must hold the site's real address, or the published
  site is not let in. A free instance forgets its data when it restarts: `backend/README.md` says how to keep it.
- **Together**: the site's build asks for the service at the address in `VITE_BACKEND_URL`, or at the one written in
  `frontend/src/config/backend.ts`.

Before real people's data is kept, set `DEMO_LOGIN=0`: until then anybody can enter the panel as the admin.

## The old version

`vanilla/` is the site and the service as they were in plain JavaScript, with their own `package.json`, tools and
`vanilla/README.md`. It is not published and not developed; the new site is compared with it (`npm --prefix frontend run
parity`). To look at it: `npx serve vanilla/frontend`. How the new site differs on purpose: `frontend/PROGRESS.md` (in Russian).
