> **This is the old version of the site** (plain JavaScript), kept for reference. It is not published any more and not
> developed: the new one (TypeScript, React, three.js) is one level up, in `../frontend` and `../backend`.
>
> To run it, in this folder: `npm run dev`, then http://localhost:3000. Its schedule service: `npm install` in `backend/`
> once, then `npm run backend`, on port 3001. That is the new service's port too: run one of the two at a time.
>
> The photos and plans (`docs/`) and the robots' models (`robots/`) named in the text and the code are one level up too.

# Picsart Academy AI Community Office (static copy)

Exact copy of https://ai-office-demo.pages.dev/ — plain static files, no build step, no framework.
Everything runs in the browser with sample data; nothing is sent anywhere.

## Layout of the repository

- `frontend/` is the site: everything the browser loads (the pages, scripts, pictures). Run and publish this folder.
- `backend/` is the server side: the rooms' schedule service (Node + Express), which keeps its own copy of the Academy's
  schedule and serves it to the site (see `backend/README.md`; `npm install && npm start` there, port 3001).
- `tools/` is the build step (Netlify, Vercel), `../docs/` the photos and plans the furniture is drawn from, `screenshots/` and
  `backup/` are kept for reference. Paths in the text below are relative to `frontend/`.

## Run

    npx serve frontend

then open the printed URL (ES modules need http://, `file://` will not work).

The commands (`npm install` once, for the tools; the site itself needs nothing installed):

    npm run dev            the site on http://localhost:3000 (npx serve frontend)
    npm run backend        the schedule service on port 3001 (npm install in backend/ first)
    npm test               everything below, before a push
    npm run lint           ESLint (eslint.config.js)
    npm run types          the type checker over all the scripts (tsconfig.json; types are written as JSDoc, the
                           files stay plain .js)
    npm run format         Prettier over the code (format:check only looks)
    npm run check          the site in headless Chrome (tools/check.mjs)

- `/` (e.g. http://localhost:3000) is the main page: the 2.5D view, `index.html` + `v2/` (the old `/v2` link sends here).
- the first version of the site (`/v1`) is gone, with its scripts and pictures; its old address leads to the main page.
- `/schedules` (e.g. http://localhost:3000/schedules) is the rooms' schedule from the Academy's classrooms service
  (`schedules/`): today's board and the week, in Yerevan time; `?date=YYYY-MM-DD` for another day. The service answers
  browsers on localhost only, so on Netlify or Vercel the page asks the site's own `/api/schedules`, which
  `netlify.toml` / `vercel.json` pass on.

(As it was, before the new version took its place: this one is not deployed any more.) Deploy, from GitHub, on Netlify (`netlify.toml`) or Vercel (`vercel.json`; import the repository, leave the root
directory and the preset as they are, the file sets the rest): `frontend/` is published as it is; the build step
(`tools/stamp.mjs`) only adds the commit to every script and stylesheet address (`app.js?v=<commit>`), so each deploy is
loaded fresh rather than mixed with files a browser kept from an earlier one, and the pages themselves are never served
from cache.

The main page is drawn by `v2/app.js`: the robots are pictures (`piecesV2/`), walls, floors, tables, glass and the
furniture are flat-shaded shapes drawn in code, the outer walls at the back of the view
stand tall and all others are low cut-aways, the floor is oak boards or kitchen tiles washed with the room's
colour, soft shadows sit under everything, and
the camera turns round the floor in quarter turns. Controls: drag (it glides on), wheel / pinch / double-click / + −
to zoom smoothly round the pointer, arrows or WASD to pan, Q / E to turn, 0 or F for the whole floor, 1 / 2 for the
floor. The still shapes are made once per quarter turn (Path2D, sorted back to front) and a frame only transforms
them, skips what is off screen and slips the people in between.

A link to a place: `/?room=Ada Lovelace` opens on that room (its floor, the camera on it, its card open);
`/?who=<name>` on that teacher or member of staff, keeping them in view (also up or down the stairs). The panel at the
top right lists the lessons on at the moment shown and the next ones of the next two hours: a lesson takes the camera to
its room, the teacher's name to the teacher, the chain button copies the room's link.

The map's own parts are modules of `v2/`. `app.js` only starts them: it keeps the state they share (the floor shown,
the camera, the canvas's size, the moment picked, the schedule), hands it over through `state.js` (`app.world` is
app.js's `world`, read and, where a module changes it, set), runs the frame loop and makes the floors. The rest:

| Module | What it does |
|--------|--------------|
| `floor.js`, `walls.js`, `tables.js`, `shapes.js` | a floor made: its rooms, walls, furniture and people as solids, a solid's shape for a turn |
| `view.js`, `projection.js`, `order.js` | the shapes for one turn of the camera: floor to screen, what is in front of what |
| `paint.js`, `building.js`, `light.js` | drawing: textures, pictures baked, the robots; the two floors as one building, the light of the hour |
| `pictures.js` | v1's pictures loaded and recoloured, the furniture drawn in code, the flight between the floors |
| `names.js` | the rooms' plates and cards, the people's names, a room or a person looked for (links, the lessons' panel) |
| `camera.js`, `input.js` | the camera's moves; the buttons, the keys, the pointer and the hover tip |
| `crowd.js`, `flights.js` | the people walking, the stairs walked between the floors |
| `lessons.js`, `teachers.js`, `timebox.js` | the schedule and who goes where; the teachers' names; the day and time chooser |
| `admin.js`, `logs.js`, `place.js`, `boot.js` | the admin panel; the logs; links and the lessons' panel; the card while loading |
| `features.js` | the map's extras, each switched on or off there: `floorfade.js` (the floors change gently), `minimap.js` (the small map in the corner), `life.js` (steam, plants swaying, screens lit), `roof.js` (a closed room under a roof), `intro.js` (the first moments: the floor, the walls, the furniture, the people come one after another, each springing into its place; the stairs from the bottom up), `floorbuild.js` (a floor built piece by piece when the floors change), `lessonwave.js` (a wave along a room as its lesson begins), `taphop.js` (a person tapped hops), `hudin.js` (the buttons come in turn), `hello.js` (a first visit on a computer: a card at the bottom left says how the map is handled, once; `?hello` shows it again), `focus.js` (a room or a person looked at closely: a click on a room's plate takes the camera to it, dims the rest of the floor and keeps its card open beside it; a click on a person sets the camera on them, their way dotted on the floor; Escape or a click elsewhere lets go), `both.js` (both floors at once: the second lifted off the first, the whole of each seen with its people, those between the floors on the stairs; the `1+2` button, the key 3 or the wheel on out past the furthest zoom; a click on a floor goes to it), `scenes.js` (small live scenes, calm and now and then, seen close in: the cleaner sweeps, the technician repairs, two people standing near each other talk, a teacher at their lesson writes), `search.js` (Ctrl+K or the button with the glass: a room of either floor or a person with a name found as it is typed, the camera taken there), `dusk.js` (the panels and buttons in dark glass, at any hour), `me.js` (one's own person, made in the settings: `wardrobe.js`, a panel over the whole screen with an address of its own, `?wardrobe` ("back" shuts it, not the page), the robot at the left with its name and surname, both asked for, and Save, at the right by tabs the looks and the things of `wear.js`'s list, each on a tile on the robot itself, in five colours: a thing is rendered once and painted on the page, `dress.js`; they come in at the main door and live as anybody free, their name over their head; kept in this browser only, seen by nobody else). The light version for slow devices (`LQ` there, `building.js`): the floor with those standing and sitting is one picture, made once and put by the camera (moved and scaled by the browser, not turned); those walking are painted over it each frame on a clear canvas, with what stands in front of them; none of the moving extras. A page shows one version from start to end and makes nothing of the other: a change loads the page anew at the same address. Chosen in the settings (the button at the top left, `settings.js`: by itself, high or low, kept on the device); by itself the light one comes on a device with little memory or few cores or one found slow in the last week, and when the full version's frames come slower than about 30 a second for a while; `?lq` or `/lq` asks for it, `?lq=0` for the full one; `?perf` shows a frames' counter (`perf.js`: frames a second, a frame's length, the version shown, the canvas's size); `?stress` or `?stress=5` fills the building with 10 or so many times its people, to measure by with `?perf` |

A person can have their own avatar instead of a robot from v1's set: `AVATARS` in `v2/pictures.js` maps the name shown for
them (a teacher's from the schedule, one of the staff's) to an avatar drawn in code in the same poses and size.
`celestial.js` is Celestial Bot (Rafayel Zakharyan): white and gold, a floating halo, small angel wings. `RESIDENTS`
there keeps such people on the map always, with or without the office's list (Rafayel Zakharyan: on the first floor).

Before a push: `node tools/check.mjs` (every script parses, the backend's checks, then the map in headless Chrome:
no errors through a long run of everything, the stairs walked both ways, a link to a room, the admin panel's editor,
the hand on the map with Chrome's real mouse and keys, the lessons, the wardrobe, the snow, the first moments, pictures of both floors and a phone in
`tools/check-out/`). `npm test` runs it after the lint, the types and the format check. Chrome is found where it usually is, or `CHROME=<path>`. `--old` looks at the former map, `--only NAME` at
the pages with this in their name alone.

The main page has an admin panel (the "Админ" button): the editor (`house-editor.js`), its items kept per floor. Pick an item and drag it, draw new ones, change size and height, turn, duplicate, delete,
undo, reset, export and import JSON; arrows nudge the selected item, Shift or the right button pan the map. The floor
is rebuilt from the items at each change (at most once a frame while dragging), the people walk on round the new
furniture.

## Files

| File | Responsibility |
|---|---|
| `index.html` | Main page (v2): the map canvas and its buttons, loads `v2/app.js` |
| `house-layout.js` | **Floor plan**: isometric tile math, room polygons and sides, HQ size, platform rooms, doors, furniture placement, sprite choice per role |
| `house-pieces.js` | **Furniture & robot sprites** catalog (`PIECES`): file names, sizes, anchors, badge points, `.scarf.webp` variants |
| `house-walk.js` | **Robots' movement**: walk grid, pathfinding, idle activities (coffee, stretch, look), draw order |

`v2/vase.js`: a vase of flowers drawn entirely in code (floor 1, by the green armchairs): a glazed body of revolution with gold bands, and a 3D bouquet (roses, tulips, daisies, leaves, baby's breath) that turns with the camera and sways.
