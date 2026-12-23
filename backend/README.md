# backend: the office's service

Serves the site (`../frontend`) a copy of the Academy's classrooms schedule
(`https://classrooms.picsartacademy.am/api/schedules`), taken again when somebody asks and it is some minutes old, for the
`/schedules/` page and for the map: while a lesson is on in a room, people walk there and the room's plate shows the group and
when the lesson ends. The latest copy of every day is kept, 60 days back. With it come the office's own people, courses,
attendance and accounts, the students' characters, and who is looking at the map now.

If this service is not running, the site falls back to the classrooms service directly, so nothing breaks.

It is written in TypeScript and has no build step at home: Node runs the `.ts` files as they are (it drops the types), so only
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
    npm run check          starts a copy on a free port with a data folder of its own and asks every address once;
                           with CHECK_DATABASE_URL, on that server's empty database (never the published one)
    npm test               both

## Where things are

| | |
|---|---|
| `server.ts`, `vercel.ts` | the start at home; the start published; `lib/parts.ts`: what both put together |
| `config.ts` | the settings, read from the environment once |
| `app.ts` | the addresses |
| `lib/schedule.ts`, `lib/store.ts`, `lib/sync.ts` | the schedule read by day and room; its copies in the database; taken again when it is old |
| `lib/db.ts`, `lib/dbLocal.ts`, `lib/dbPool.ts` | the database: its tables; the one inside this process; a server's |
| `lib/auth.ts` | the accounts and who is signed in |
| `lib/forAll.ts` | the answers the host may keep and give to everybody |
| `lib/office.ts`, `lib/office/` | people, courses, attendance, accounts, parent sites: the addresses and what is behind them |
| `lib/viewers.ts` | who is looking at the map now |
| `lib/types.ts` | the types they share |
| `tools/` | the tables made (`migrate.ts`), the published file made (`build.ts`), what the checks share |
| `data/` | what is kept at home (`DATA_DIR`); not in git |

## The office: people, courses, attendance, accounts

Besides the schedule the service keeps the office's own data in a Postgres database. At home it is one inside the service itself
(PGlite, `DATA_DIR/pg`): nothing to install or start. With `DATABASE_URL` it is a server's:

- **people**: staff (director, HR, cleaner, video editor, SMM, … with a floor), teachers and
  students, all added by hand or by a parent site: nobody is taken from the schedule. Each person is active (on site) or not;
- **courses**: the schedule's groups (the group's name is the key) with how many students they have (a number, or the
  list of their students by name);
- **attendance**: per group and day, who is absent (ticked off the list) or simply how many came;
- **characters**: the students' own robots, made in the map's wardrobe ("Мой персонаж"). While the approval is on (it is
  till an admin turns it off in the panel's tab "Персонажи") a new one, or one renamed, waits for an admin's yes or no
  (or for "Разрешить всех"); off, everybody's is in at once. The map has sixty of them at once: those let in or dressed anew in the last day first,
  the others change every day; one's own is always there. The names are told to the admins only;
- **members**: the visitors' own accounts on the map, made by anybody: a name, a surname and a password (4 characters or
  more). A character is made in one and is there on every device it is signed in to; one signs in once a year. They open
  nothing of the panel. There is no e-mail: a forgotten password is given anew by an admin (the tab "Аккаунты"). The
  characters made before there were accounts go to the account first signed in to in their browser;
- **teachers**: the names of the Academy's teachers, taken from the schedule at each refresh: who has a
  group's lesson today or on any day ahead, be it for two weeks more only. A name stays once it is there (marked when it fits no more; an
  admin may delete it then). An account on the map whose name is in this table is a teacher's: its person has a golden
  name. Nothing is asked when the account is made, the names are compared each time the map asks. With `TEACHER_PASSWORD`
  set whoever is new in the table is given an account (`name.surname`, that password) and is put on the map by the service
  itself, once (`lib/office/join.ts`); an account there already is taken as it is;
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
| `/api/member`, `/api/members` | a visitor's account on the map: signing up, in and out, what it has; all of them, for an admin |
| `/api/character`, `/api/character/all`, `/api/characters` | the characters of one's account; those let in, for every visitor's map (80 at once, "Арам П."); all of them, for an admin (`lib/office.ts` lists them) |
| `POST /api/live` | the map's viewers |

## Settings

They are read from the environment, and on one's own machine from `backend/.env` too: copy `.env.example`, it says what each
one is. All may be left out. What is set in the environment wins over the file; the file is never committed.

| | |
|---|---|
| `PORT` | 3001 |
| `SOURCE_URL` | where the schedule is taken from |
| `DATA_DIR` | `./data` |
| `DATABASE_URL` | a Postgres server's address; without it the database is in `DATA_DIR` |
| `REFRESH_MINUTES`, `HISTORY_DAYS` | 5, 60 |
| `CORS_ORIGINS` | the sites allowed to read the service, comma separated (localhost on any port is always allowed; `*` allows everybody) |
| `REFRESH_TOKEN` | asked for by `POST /api/refresh` |
| `ADMIN_LOGIN`, `ADMIN_PASSWORD` | the first admin, made while there is none |
| `TEACHER_PASSWORD` | the password of the accounts new teachers are given; none: they are given none |
| `CRON_SECRET` | lets the host's timer in to `POST /api/refresh` when `REFRESH_TOKEN` is set |
| `INTEGRATION_KEY` | for parent sites (`/api/import/*`) |
| `DEMO_LOGIN` | the quick way in with no password: off, `1` turns it on |
| `VIEWERS_MAX` | 200: how many may look at the map at once; `0` turns the map's viewers off |

## The map's viewers (`/api/live`)

Every open map says now and then which floor it shows and the point of it looked at, and is told where the others on that
floor look and how many there are (`lib/viewers.ts`): once a minute when it is alone, every 30 seconds when there are a few,
less often when there are many. Nobody is known: a page makes up a key for as long as it is open, the others get a number
made from it; nothing is written to the database or the log (the published service's copies tell each other through the
host's cache), and the visitor's address is never read. Only pages of the service's own site, of those in `CORS_ORIGINS` and
of localhost are let in.

## Published

The service is a function of Vercel's beside the site, at `/service` (`../vercel.json`, `../api/service.mjs`): asleep between
requests. `npm run migrate` and `npm run build` are run at each publishing. The database is Neon's; its integration with Vercel sets
`DATABASE_URL`. Of the other settings none is needed but `TEACHER_PASSWORD`, for new teachers to come by themselves: once an
hour the host's timer has the schedule taken again (`schedules` in `../vercel.json`).

Publishing never empties anything: the data is in Neon's database, not in the code, and the schema (`lib/db.ts`) only adds what
is not there yet; `check.ts` starts the service twice over the same data and looks that all of it stayed.

The first admin, once, from here (the login and the password from `.env`, the database's address from Neon's or Vercel's page,
in the terminal only):

    DATABASE_URL="postgresql://…" npm run migrate

What is free has limits (December 2026): Vercel's Hobby plan gives a million requests and four hours of the processor's time a month,
Neon's gives 1 GB and about 400 hours awake a month on its smallest machine (it falls asleep after five minutes
without a question). So:

- the answers that are the same for everybody (the schedule, the characters on the map, the office's numbers) are kept by Vercel's
  CDN and given from there; a change made through the service throws them away at once (`lib/forAll.ts`, `purge` in `app.ts`);
- the open pages ask seldom, and not at all while their tab is hidden;
- the viewers are never written to the database, and there is no connection kept open; what the service's copies tell each other of
  them goes through the host's cache (200,000 times a month), only when there is news; past that each copy counts its own.
