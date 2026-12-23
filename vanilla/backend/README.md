# backend: the office's schedule service

Keeps its own copy of the Academy's classrooms schedule (`https://classrooms.picsartacademy.am/api/schedules`),
refreshes it every few minutes, saves it on disk (the latest copy and one snapshot per day, 60 days back) and serves it
to the site. The site (`frontend/`) reads it for the `/schedules` page and for the map: while a lesson is on in a room,
people walk there and the room's plate shows the group and when the lesson ends.

If this service is not running, the site falls back to the classrooms service directly (on localhost), so nothing breaks.

## The office: people, courses, attendance, accounts

Besides the schedule the service keeps the office's own data in a SQLite database (`DATA_DIR/office.db`, Node's built-in
`node:sqlite`, Node 22.13 or newer):

- **people**: staff (director, HR, cleaner, video editor, SMM, … with a floor), teachers (every teacher of the schedule is
  added by name on each refresh; more can be added by hand) and students. Each person is active (on site) or not;
- **courses**: the schedule's groups (the group's name is the key) with how many students they have (a number, or the
  list of their students by name);
- **attendance**: per group and day, who is absent (ticked off the list) or simply how many came;
- **accounts**: `admin` (everything) and `teacher` (their own groups: the schedule names them as the teacher).

The panel for all this is the site's `/admin` page (the "Управление" button on the map). The map reads `GET /api/office`:
the staff walk about the floors under their names, a lesson has as many students as its group, and those absent walk out
of the building (the main door, the stairs) and come back when the mark is taken back.

The first start makes an admin: `ADMIN_LOGIN` (admin) / `ADMIN_PASSWORD`; without a password one is made up, printed in
the log and written to `DATA_DIR/admin-password.txt` (change it in the panel). While this is a demo the panel also has
a quick way in ("Быстрый вход как администратор", no password: `POST /api/auth/demo`); `DEMO_LOGIN=0` turns it off,
which is to be done once real people's data is kept. Parent sites can send their data in with
the header `x-api-key: INTEGRATION_KEY` (and `x-source: <their name>`), by their own ids:

    POST /api/import/people       [{ "externalId": "s-17", "name": "…", "kind": "student", "role": "", "floor": 1, "active": true }]
    POST /api/import/enrollments  { "group": "[1] AI-Native Product Engineering", "students": ["s-17", …], "replace": true }
    POST /api/import/attendance   { "group": "…", "date": "2026-12-02", "absent": ["s-17"] }   (or "present": 21)

## Run

    cd backend
    npm install
    npm start          # http://localhost:3001

`npm run check` starts a copy on a free port and asks every address once.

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

## Settings (environment)

`PORT` (3001), `SOURCE_URL`, `DATA_DIR` (`./data`), `REFRESH_MINUTES` (5), `HISTORY_DAYS` (60), `REFRESH_TOKEN`, and
`CORS_ORIGINS`: the sites allowed to read the service, comma separated (localhost on any port is always allowed; `*`
allows everybody).

`VIEWERS_MAX` (200): how many browsers may be on `/api/live` at once; `0` turns the map's viewers off.

## The map's viewers (`/api/live`)

A WebSocket the map's page keeps open (`lib/viewers.js`): each page says which floor it shows and the point of it looked
at; the service passes that to the others on that floor a few times a second and tells everybody how many are
connected. Nobody is known: a connection has a random number for as long as it lasts, nothing is written to the disk or
the log, and the visitor's address is never read. Only pages of the sites in `CORS_ORIGINS` (and localhost) are let in:
the site's real address must be there, or its pages get no viewers. A connection may say 8 things a second and is
closed if it floods or sends anything else; it changes floors once a second at most, and one that does not read what
it is sent (64 KB waiting) is let go.

## Render

`render.yaml` in the repository root describes the service (root folder `backend`, `npm install`, `npm start`). After it
is deployed: set `CORS_ORIGINS` to the site's address, and put the service's address into `PUBLISHED` in
`frontend/config.js`. A free Render instance forgets its files when it sleeps (the first refresh fills the copy again,
but the daily snapshots are lost); to keep them, add a disk and set `DATA_DIR` to its path.
