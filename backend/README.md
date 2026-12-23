# backend: the office's service

Keeps its own copy of the Academy's classrooms schedule (`https://classrooms.picsartacademy.am/api/schedules`),
refreshes it every few minutes, saves it on disk (the latest copy and one snapshot per day, 60 days back) and serves it
to the site. The site (`../frontend`) reads it for the `/schedules/` page and for the map: while a lesson is on in a room,
people walk there and the room's plate shows the group and when the lesson ends.

If this service is not running, the site falls back to the classrooms service directly (on localhost), so nothing breaks.

It is written in TypeScript and has no build step: Node runs the `.ts` files as they are (it drops the types), so only
such TypeScript is used as can be dropped, and a file is imported by its full name, `./lib/store.ts`.

## Run

Node 22.18 or newer: the first 22 that runs TypeScript with no flag.

    cd backend
    npm install
    npm start              http://localhost:3001
    npm run dev            the same, started again at every change of the code

With the site together: `npm run dev` in the repository's root.

## Check

    npm run typecheck      the types (tsc)
    npm run check          starts a copy on a free port with a data folder of its own and asks every address once
    npm test               both

## Where things are

| | |
|---|---|
| `server.ts` | the start: puts the parts together and listens |
| `config.ts` | the settings, read from the environment once |
| `app.ts` | the addresses |
| `lib/schedule.ts`, `lib/store.ts`, `lib/sync.ts` | the schedule read by day and room; its copy on the disk; taken again every few minutes |
| `lib/db.ts`, `lib/auth.ts` | the database; the accounts and who is signed in |
| `lib/office.ts`, `lib/office/` | people, courses, attendance, accounts, parent sites: the addresses and what is behind them |
| `lib/viewers.ts` | who is looking at the map now |
| `lib/types.ts` | the types they share |
| `data/` | what is kept (`DATA_DIR`); not in git |

## The office: people, courses, attendance, accounts

Besides the schedule the service keeps the office's own data in a SQLite database (`DATA_DIR/office.db`, Node's built-in
`node:sqlite`):

- **people**: staff (director, HR, cleaner, video editor, SMM, … with a floor), teachers (every teacher of the schedule is
  added by name on each refresh; more can be added by hand) and students. Each person is active (on site) or not;
- **courses**: the schedule's groups (the group's name is the key) with how many students they have (a number, or the
  list of their students by name);
- **attendance**: per group and day, who is absent (ticked off the list) or simply how many came;
- **characters**: the students' own robots, made in the map's wardrobe ("Мой персонаж"). While the approval is on (it is
  till an admin turns it off in the panel's tab "Персонажи") a new one, or one renamed, waits for an admin's yes or no;
  off, everybody's is in at once. The browser that made one keeps its key; the names are told to the admins only;
- **accounts**: `admin` (everything) and `teacher` (their own groups: the schedule names them as the teacher).

The panel for all this is the site's `/admin/` page ("Управление"). The map reads `GET /api/office`:
the staff walk about the floors under their names, a lesson has as many students as its group, and those absent walk out
of the building (the main door, the stairs) and come back when the mark is taken back.

The first start makes an admin: `ADMIN_LOGIN` (admin) / `ADMIN_PASSWORD`; without a password one is made up, printed in
the log and written to `DATA_DIR/admin-password.txt` (change it in the panel). The panel is entered by login and
password; `DEMO_LOGIN=1` adds a quick way in with no password ("Быстрый вход как администратор", `POST /api/auth/demo`),
for trying things on one's own machine only. Parent sites can send their data in with
the header `x-api-key: INTEGRATION_KEY` (and `x-source: <their name>`), by their own ids:

    POST /api/import/people       [{ "externalId": "s-17", "name": "…", "kind": "student", "role": "", "floor": 1, "active": true }]
    POST /api/import/enrollments  { "group": "[1] AI-Native Product Engineering", "students": ["s-17", …], "replace": true }
    POST /api/import/attendance   { "group": "…", "date": "2026-12-02", "absent": ["s-17"] }   (or "present": 21)

## Addresses

| | |
|---|---|
| `GET /api/health` | how the service and its copy are doing |
| `GET /api/schedules` | the whole schedule, as the classrooms service gives it |
| `GET /api/day?date=2026-12-01` | one day's lessons (Yerevan time, default today) |
| `GET /api/week?date=2026-12-01` | Monday to Sunday of that week |
| `GET /api/now` | for every room: what is on, what is next |
| `GET /api/rooms` | the rooms: name and type |
| `GET /api/history`, `/api/history/:date` | the days with a saved snapshot, and one snapshot |
| `POST /api/refresh` | take the schedule again now (header `x-token` if `REFRESH_TOKEN` is set) |
| `GET /api/office` | the office's numbers for the map |
| `/api/character`, `/api/character/all`, `/api/characters` | a student's own character; those let in, for every visitor's map (at most 60, "Арам П."); all of them, for an admin (`lib/office.ts` lists them) |
| `WS /api/live` | the map's viewers |

## Settings

They are read from the environment, and on one's own machine from `backend/.env` too: copy `.env.example`, it says what each
one is. All may be left out. What is set in the environment wins over the file; the file is never committed.

| | |
|---|---|
| `PORT` | 3001 |
| `SOURCE_URL` | where the schedule is taken from |
| `DATA_DIR` | `./data` |
| `REFRESH_MINUTES`, `HISTORY_DAYS` | 5, 60 |
| `CORS_ORIGINS` | the sites allowed to read the service, comma separated (localhost on any port is always allowed; `*` allows everybody) |
| `REFRESH_TOKEN` | asked for by `POST /api/refresh` |
| `ADMIN_LOGIN`, `ADMIN_PASSWORD` | the first admin, made while there is none |
| `INTEGRATION_KEY` | for parent sites (`/api/import/*`) |
| `DEMO_LOGIN` | the quick way in with no password: off, `1` turns it on |
| `VIEWERS_MAX` | 200: how many browsers may be on `/api/live` at once; `0` turns the map's viewers off |

## The map's viewers (`/api/live`)

A WebSocket the map's page keeps open (`lib/viewers.ts`): each page says which floor it shows and the point of it looked
at; the service passes that to the others on that floor a few times a second and tells everybody how many are
connected. Nobody is known: a connection has a random number for as long as it lasts, nothing is written to the disk or
the log, and the visitor's address is never read. Only pages of the sites in `CORS_ORIGINS` (and localhost) are let in:
the site's real address must be there, or its pages get no viewers. A connection may say 8 things a second and is
closed if it floods or sends anything else; it changes floors once a second at most, and one that does not read what
it is sent (64 KB waiting) is let go.

## Render

`render.yaml` in the repository's root describes the service (root folder `backend`, `npm ci`, `npm start`). After it
is deployed: set `CORS_ORIGINS` to the site's address, and give the site's build the service's address (`VITE_BACKEND_URL`,
or `PUBLISHED` in `frontend/src/config/backend.ts`). A free Render instance forgets its files when it sleeps (the first
refresh fills the copy again, but the database and the daily snapshots are lost); to keep them, add a disk and set `DATA_DIR`
to its path.
