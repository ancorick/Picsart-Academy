# Picsart Academy AI Office

The office's map: both floors of the Academy in 2.5D, the lessons on in its rooms now, the people going to them and living
between them. TypeScript, React and three.js (React Three Fiber), built by Vite into plain static files. The office's service
is beside it, in `../backend` (TypeScript too); the whole repository: `../README.md`.

The rules of the code, its layers and the decisions behind them: `ARCHITECTURE.md`. The parts one by one, with their
numbers and traps: `docs/port/`.

## Run

Node 22.18 or newer (the service needs it). Both at once: `npm run dev` in the repository's root. The site alone, here:

    npm install
    npm run dev            the site on http://localhost:5173 (Vite; also from a phone on the same network)
    npm run build          the types checked, the site built into dist/
    npm run preview        dist/ served, as it will be published

The rooms' schedule and the office's numbers come from the office's service (`../backend`, port 3001: `npm install && npm
start` there). Without it, on localhost, the map takes the schedule of the Academy's classrooms service itself; there are
no numbers and no other viewers then. The published service's address can be set for a build: `.env.example`.

## Check

    npm test               the rules: the plan, the people's life, the wardrobe, the camera's numbers (vitest, no browser)
    npm run typecheck      the types alone
    npm run check          the built site in headless Chrome: real clicks, keys and fingers
    npm run parity         the built site beside the old one (../vanilla/frontend): the same picture asked of both
    npm run golden         the old site's numbers for the tests, taken anew; `-- --against`: what differs from them
    npm run bench          how fast and how heavy it is; other programs shut first

`check`, `parity` and `bench` look at `dist/`: build first. Chrome is found where it usually is, or by `CHROME=<path>`.
Pictures and numbers they make go to `tools/out/`. A picture of any address: `node tools/look.mjs URL FILE.png`.

## The pages

| Address | |
|---|---|
| `/` | the map |
| `/schedules/` | the rooms' schedule: today's board and the week, Yerevan time; `?date=YYYY-MM-DD` another day |
| `/admin/` | "Управление": people, the students' characters (applications, dressing, deleting), courses, attendance, accounts, and what is written over somebody's character |

What the map's address may say (each for that visit, unless said otherwise):

| | |
|---|---|
| `?room=Ada Lovelace` | opens on that room: its floor, the camera on it, its card open |
| `?who=<name>` | on that teacher or member of staff, keeping them in view, also up and down the stairs |
| `?open=lessons`, `search`, `floor2` | the ways in from the icon on a phone's home screen |
| `?wardrobe` | "Мой персонаж" open; "back" shuts it, not the page |
| `?wear=hoodie:red,jeans:blue` | everyone dressed so; `?wear=` alone: in nothing. Without it only the teachers are dressed, by their names (`src/config/names.ts`) |
| `?snow=1`, `?snow=0` | with the snow, or without it |
| `?lq`, `?lq=0`, `?lq=auto` | the picture's quality: low, high, chosen by itself (`/lq` leads to `/?lq`) |
| `?hello` | the first visit's card about how the map is handled |
| `?backend=https://...` | another service, remembered in this browser; `?backend=default` forgets it |
| `?perf` | the frames' counter |
| `?stress`, `?stress=5` | ten times the people, or so many (2 to 10): to measure by, linked from nowhere |
| `?test` | for the site's checks: `window.__office`, the same life at every visit, no first moments (`&intro` brings them back) |

## The map by hand

- Drag to move it (it glides on), the wheel, a pinch, a double click or `+` `−` to come closer; a second tap held and dragged
  zooms with one finger. The arrows or WASD move it too.
- `Q` and `E`, the right button or two fingers turn the building. `0` or `F`: the whole floor.
- `1` and `2`: the floor. `3` or `B`, or the wheel on out past the furthest zoom: both floors at once.
- `Ctrl K`: a room or a person found by name. A click on a room's plate or on a person looks at them closely; `Esc` lets go.
- "Сейчас" at the bottom shows the lessons at any day and hour. The panel at the top right lists those on now and those of
  the next two hours: a lesson takes the camera to its room, the teacher's name to the teacher, the chain copies the link.
- "Админ" is the editor of the furniture: pick a thing and drag it, draw new ones, turn, copy, delete, undo. The people walk
  round what was moved. It is for trying: nothing is kept, a reload brings the standard furniture back; "export" writes it out.

## What is kept, and where

In the visitor's own browser only: the floor shown, the quality chosen, whether the lessons' panel is open, their own person
(name, surname, clothes). None of it is sent anywhere, and nobody else sees that person on their map.

Those looking at the map at the same time see one another as dots, without names: a page tells the service the floor and the
point it looks at, nothing else. The eye at the top turns it off.

## Where things are

| | |
|---|---|
| `src/config/` | data and rules that need nothing: the plan, the clothes, the schedule's reading, the light by the hour |
| `src/office/` | the building made of the plan: rooms, walls, the furniture's models, where one may walk |
| `src/sim/` | the people's life, in steps of a tenth of a second; no clock and no chance of its own |
| `src/events/` | the schedule, the office's numbers, the other viewers: whatever comes over the network |
| `src/view/` | what the map and the panels share: the store, the commands, the camera's model, what is kept |
| `src/scene/` | the map drawn: three.js. A chunk of its own, loaded after the page |
| `src/ui/` | the buttons and panels: React and `ui/style.css` |
| `src/app/` | the start: puts the parts together; `testHook.ts` is what the checks speak to |
| `src/pages/` | `/admin/` and `/schedules/` |
| `public/piecesV2/` | the robots' and the clothes' pictures. Where they come from: `../robots/README.md` |

Often wanted:

- **the snow** falls from the 1st of December to the 15th of January by the visitor's own calendar. `NEW_YEAR = false` in
  `src/config/season.ts` turns it off for good;
- **a room moved or furnished anew**: `src/config/plan/` (metres) and the room's model in `src/office/models/`;
- **a text**: in the code in Russian, `tr("…")`, and its English in `src/config/en.ts` (`lang.ts`); the site is in English until Russian is chosen in the settings;
- **new clothes**: a line in `src/config/wear.ts` and its pictures in `public/piecesV2/wear/`;
- **the service's address**: `VITE_BACKEND_URL` (`.env.example`) or `src/config/backend.ts`.

## Publish

Vercel reads `vercel.json` in the repository's root: everything below is set there. For another
host: `dist/` is the whole site, at the root or in a folder, all its addresses are relative. What the host has to do: pass
`/api/schedules` on to `https://classrooms.picsartacademy.am/api/schedules` (that service answers browsers on localhost only),
serve the three pages with `Cache-Control: no-cache`, and `assets/` and `piecesV2/` as unchanging: their addresses have a
hash of what is in them.
