# 13. Panels about people and places

Old files (all under `frontend/v2/` unless said otherwise): `logs.js`, `search.js`, `place.js`, `viewers.js`, `me.js`, and from `names.js` only `goRoom`, `goPerson`, `trackPerson`, `lessonsNow`, `nameOfPerson`, `insideOf`, `nextLessonOf`. Service side of the websocket: `backend/lib/viewers.js`.

Not covered here, only named where they touch: plates/cards drawing (`names.js` drawNames), dimming and rings (`focus.js`), camera (`camera.js`), wardrobe dialog (`wardrobe.js`), settings card, time box, `sheet.js`, `morph.js`, `appmode.js`.

Units: "tile" = the plan's unit, 1 m = 1.6 tiles (`S`, house-floor.js). Minutes = minutes of the day in Yerevan time.

---

## 1. What it does (checklist)

### 1.1 Logs panel (`logs.js`)

- [ ] Button `#logs-btn` ("Логи") toggles `section#logs.logs`. `aria-expanded` on the button follows it (logs.js:351-373).
- [ ] Three tabs: "Комнаты" (default), "Расписание", "Лента". The chosen tab survives closing and reopening, not a reload.
- [ ] "Комнаты": per floor, the shown floor first, a heading with how many people are in the building, then every room by name: count, bar, who, and the lesson on now with "пришли N из M". Repainted every 1000 ms while open (logs.js:364).
- [ ] Rooms order: with a lesson first, then more people first, then by name (logs.js:149).
- [ ] "Расписание": all lessons of the shown day in the map's rooms, by room; past / now / next marked; room "занята" / "свободна".
- [ ] "Лента": newest first, 400 kept, 250 shown; checkbox "только этот этаж" (off at first, kept while the page lives). Events are collected from page start even with the panel never opened.
- [ ] While open, the feed repaints at most once per 500 ms, and only when something happened (logs.js:94-98).
- [ ] The scroll position of `.lg-body` is kept across repaints.
- [ ] Closed by ×, by its button, by Escape (order: "more" menu, then time box, then logs: timebox.js:193-198), by opening the time box or the admin panel, by opening the settings card, on a phone also by a tap on the map or by pulling the sheet down.
- [ ] Closed with focus inside: focus returns to `#logs-btn`; if that button is not on screen (phone, inside the shut menu), to `#more-btn` (logs.js:354-358). Closed by `shutPanels()` (tap on the map): focus is dropped instead (timebox.js:74-80).

### 1.2 Search (`search.js`)

- [ ] Ctrl+K or ⌘K (physical key `KeyK`, no Alt) opens and closes it from anywhere, also from inside text fields; the browser's own action is prevented (search.js:181-191).
- [ ] Buttons `[data-act="search"]`: the one in the row (computer), the one in the "more" menu (phone).
- [ ] Not opened while the admin panel is open or before the map is up (search.js:127).
- [ ] Opens empty with the cursor in the field; the empty query lists the first 8 rooms: David Blackwell, Vardan Grigoryan, Storage, Ada Lovelace, Hall, Study Place, Kitchen, Staff Only.
- [ ] Typing finds rooms of both floors and people with names (named teachers, staff, the visitor's own person). At most 8 results.
- [ ] Up/Down go round in a circle, the mouse moves the selection, Enter or a click takes the camera there. Escape or a press on the shade closes it.
- [ ] Closed by Escape / shade / Ctrl+K: focus returns to where it was. Closed by choosing: focus is not returned (search.js:120).
- [ ] Nothing found: one row "Ничего не нашлось".
- [ ] Escape in the field does not also let go of the room looked at (stopPropagation, search.js:173).

### 1.3 Lessons panel (`place.js`)

- [ ] `section.now` at the top right (phone: a pill at top left: 60 px; open: a sheet from the bottom).
- [ ] Head: live dot, "Сейчас идёт" (or "В 14:30 идёт" with a moment picked), number of lessons on, "▾". Click folds / unfolds.
- [ ] Rows on now (sorted by end, then room), then "Скоро": up to 5 lessons starting within 120 minutes, one per room, only rooms not busy now.
- [ ] Row click: camera to the room. Teacher's name click: camera to the teacher; if they are not found, to the room. Chain button: copies (or shares) a link to the room.
- [ ] Under a lesson on now, a 2 px bar shows how much of it has passed.
- [ ] Open/folded is kept in this browser. A phone always starts folded.
- [ ] On a phone, after a jump the sheet goes to its lower height (stays open).
- [ ] No schedule yet: "Расписание ещё загружается…", no number.

### 1.4 Links to a place (`place.js`)

- [ ] `?room=Alan+Turing` opens on that room's floor with the camera on it, looked at closely. Unknown room: the map as usual.
- [ ] `?who=Name`: the same for a person; tried until their name is known, 30 s at most. Both given: `who` wins (place.js:106).
- [ ] Jumps made **from the lessons panel** write the address with `history.replaceState` (no new history step). Jumps from the search, from a plate, or from a click on a person do **not** touch the address.
- [ ] Reload: the place is removed from the address at once and the map opens as usual (place.js:90-99).

### 1.5 Viewers (`viewers.js`)

- [ ] Pill "Смотрят: N" beside the settings button (phone: top right, eye and number only), shown only while the service has let the page in.
- [ ] Others' points: coloured 14 px dots on the shown floor, no names. Faint after 12 s without moving, gone after 90 s.
- [ ] Pill pressed: dots hidden here, this page's point no longer sent, the count stays, the eye struck through. Kept in this browser.
- [ ] Service unreachable: no pill, no dots, no error on screen. 6 tries, then quiet until the tab is hidden and shown again.
- [ ] Hidden tab disconnects at once; shown again reconnects at once.
- [ ] Both floors at once: no dots, and this page is on no floor for others.

### 1.6 One's own person (`me.js`)

- [ ] Saved the first time: comes in at the main door of floor 1; camera goes with them; the feed says "… вошёл в здание через главный вход".
- [ ] Saved again: same person, new name and clothes at once, no second entrance.
- [ ] Page opened again: already somewhere on floor 1, no feed line (a feed line only if no free place was found: crowd.js:369-371).
- [ ] Never at a lesson, never staff, never called to the other floor's lessons (but may take the stairs by themselves).
- [ ] Deleted: gone from wherever they are, stairs included; if followed, the camera lets go.
- [ ] Nothing is sent anywhere.

---

## 2. Data and formulas

### 2.1 Storage keys

| Key | Values | Read | Written |
|---|---|---|---|
| `office-now-open` | `"1"` / `"0"`; missing = open | at start; ignored on ≤600 px (starts folded) place.js:115-121 | at every fold/unfold, phone too (place.js:154) |
| `office-viewers-eye` | `"1"` / `"0"`; missing = on | at start | on press |
| `office-v2-me` | JSON `{"first":"…","last":"…","wear":["hoodie:red"]}`; removed when deleted | at start, validated (2.9) | save / delete |

Every access is wrapped in try/catch: with storage blocked everything works for the visit. Keep the keys as they are (old and new site share them on the same domain).

### 2.2 URL parameters and history

- `room`, `who`: 1.4. Name comparison: `nameKey` = whitespace collapsed to single spaces, trimmed, lower case (words.js). No ё→е here (the search does have it).
- `linkTo(kind, name)` (place.js:32-38): the current address, `room` and `who` deleted, then `kind` set. **All other parameters stay** (`?test`, `?backend`, `?wear`, `?wardrobe`, the hash).
- `remember(kind, name)`: `history.replaceState(history.state, "", url)`. The state object must be passed through: the wardrobe keeps `{wardrobe: true}` there. In try/catch (file:// pages).
- The name written is the canonical one returned by `goRoom`/`goPerson`, not what was asked.
- Reload detection: `performance.getEntriesByType("navigation")[0].type === "reload"`.
- Opening loop: first look 300 ms after load, then every 500 ms, until 30 000 ms after start. A look counts only when the map is up **and** the loading card has left the DOM (700 ms after it starts to fade, boot.js:281). Room: one try, then stop. Person: until found.
- `?open=lessons` (appmode.js:61) presses `.now .nw-head[aria-expanded="false"]`; `?open=search` calls `openSearch()`. Both need these entry points.

### 2.3 Lessons at the moment shown

`onDay(items, day)` (schedule-data.js:31-67) gives the day's lessons sorted by `from`, `{room, roomType, kind, group, teacher, from, to, once}`. The list is cached and shared: never change it.

`lessonsNow()` (names.js:157-169):

```js
at = picked ?? new Date(); day = dayOf(at)
floorOf: room name -> floor, floors in order 1, 2, first one wins
list = onDay(schedule, day).filter(l => floorOf.has(l.room))
       .map(l => ({...l, floor, numbers: office(day)?.groups[groupKey(l.group)] ?? null}))
return { at, picked: !!picked, minutes: minutesOf(at), list }     // null while there is no schedule
```

`numbers` = `{expected: number|null, present: number|null}` from `GET /api/office?date=` (another area loads it).

Panel (place.js:287-346):

```js
now  = list.filter(l => l.from <= minutes && minutes < l.to).sort((a,b) => a.to - b.to || a.room.localeCompare(b.room))
next = list.filter(l => l.from > minutes && l.from - minutes <= 120 && !busyRooms.has(l.room) && first of its room).slice(0, 5)
--done = Math.round(100 * clamp01((minutes - from) / max(1, to - from))) + "%"
```

Old repaint: a 3000 ms interval with a JSON key. New: recomputed when its inputs change (3.5), so a picked time shows at once.

### 2.4 Rooms tab

`whoOf(rb)` (logs.js:35-41):

| Person | kind | name |
|---|---|---|
| `rb.staff` | staff | `staff.name` (+ role `staff.role`) |
| `rb.worker` | staff | `rb.person` ("Клинер", "Техник", "Робот") |
| `rb.teacher` or `rb.lessonTeacher` | teacher | `rb.person` if `lessonTeacher` or `realName`, else `Учитель ${no}` |
| else | student | `rb.person` if `rb.me`, else `Студент ${no}` |

For each floor: skip `rb.gone` (counted as away). Everybody else counts, stand-ins on floor 1 included; people on the stairs are on no floor. Room = name of `L.byId[rb.room]` (rooms of several pieces are one name: Hall is 6). Counters per name: `n`, by kind, and `there` = people with `rb.lesson === name && !rb.lessonTeacher`.

- total = robots.length − away; peak = max(1, …counts); bar width = `n / peak * 100 %`.
- Lesson: `crowd.lessons().get(name)` = `{lesson, students: Set, absent: Set, teacher}`. came = `students.size`; size = `numbers.expected` if finite, else `students.size + absent.size`.

### 2.5 Schedule tab

Rooms sorted by floor, then name. `busy` = some lesson with `from <= now < to`. Lesson state: `to <= now` past, `from <= now` now, else next. Count shown only when `numbers.expected` is finite; `present` only for a lesson on now.

### 2.6 Feed

Event at the moment it happens (logs.js:81-99), names and texts frozen then: `{at: Date.now(), floor, type: "move"|"out"|"in", from, to, why, who}`. Workers' moves are never reported (crowd.js:847). Sources: crowd.js:371, 697, 767, 848, 858; flights.js:100-106 (stairs: `from` = room or `${n} этаж`, `to` = `лестница, на ${3-n} этаж`), flights.js:131.

Somebody of floor 2 marked absent gives several lines: out "через лестницу" on 2, their stand-in's moves on 1, out "через главный вход" on 1. That is how it is.

Clock: `toLocaleTimeString("ru-RU", {hour: "2-digit", minute: "2-digit", second: "2-digit"})`, the **browser's** time zone (everything else is Yerevan).

### 2.7 Search

Candidates (search.js:32-64), in this order:

1. Rooms of floor 1, then floor 2, in the plan's order, each name once. `sub` = `комната · ${n} этаж`, colour = `tint.slice(0, 7)` or `#818cf8`.
2. People: floor 1's, those on the stairs, floor 2's; skip `ghost`, `gone`, and those without a name (`nameOfPerson`); each name once.
   - `sub`: me "это вы"; staff `staff.role` (may be empty); at a lesson `учитель · ведёт ${rb.lesson}`; else "учитель".
   - colour: staff `#34d399`, else `rb.color` or `#f59e0b`.

`nameOfPerson(rb)` (names.js:114): staff's name; else `rb.person` if `me`, `lessonTeacher`, or `teacher && realName`; else "".

Match: `key(s) = s.toLowerCase().replace(/ё/g, "е").trim()`. First those whose name or any word of it begins with the query, then those that contain it; order kept; first 8. Empty query: rooms only, first 8.

The list is made when the search opens and at each input, not refreshed in between.

Rooms (from the plan data, both floors): 1: David Blackwell, Vardan Grigoryan, Storage, Ada Lovelace, Hall, Study Place, Kitchen, Staff Only, Grace Hopper, Work Space, Green Space. 2: Alan Turing, Work Space, Donald Knuth, Claude Shannon, Аудитория 20, Аудитория 21, William Shockley, Proxima, Darth Vader, Sirius, Аудитория 22 (hallway: no plate on the map, but found by the search and listed in the logs).

### 2.8 goRoom, goPerson, trackPerson (names.js:75-155)

**goRoom(name)** returns the room's own name or false:
1. End "both floors at once".
2. Look on the shown floor first, then 1, then 2; all pieces with that `nameKey`.
3. Switch floor if needed (before measuring).
4. Box on screen at zoom 1 of all pieces' corners, from the floor up to the wall height (1.0 m = 1.6 tiles = 38.4 px).
5. `side` = 330 if the window is ≥ 900 px wide (room for the card), else 0.
   `fit = min(2.4, (W − 120 − side) / boxW, (H − HUD − 170) / boxH)`; `z = max(fit, min(cam.z, homeZ))`.
   Centre: x = middle + side / 2 / z, y = middle. HUD = max(76, px under a phone's sheet).
6. Flight of 0.55 s, ease `t < .5 ? 2t² : 1 − (−2t+2)²/2`.
7. The room's card opens, the rest of the floor dims.

**goPerson(name)** returns the name shown or false: people of the shown floor, then the other, then the stairs; not `ghost`, not `gone`. Then trackPerson(rb, 2.2) and follow.

**trackPerson(rb, close = 2.2)**: end both floors; floor of the person = their floor, or on the stairs 2 if `s > 0.5` else 1, 0 if gone/out → false. Switch floor if needed. Flight to the person's middle (36.3 px above the feet = 1.51 tiles high) at `max(cam.z, close)`; then kept on them: `k = min(1, dt * 4)`. When they change floor on the stairs, the floor is switched with the zoom kept. A tap on a person in the map uses close = 1.8.

Zoom 1 means (projection.js:33-41; u, v = the plan's axes after the turn, about the floor's centre): screen x = (u − v) · 30, screen y = (u + v) · 15 − height · 24, all in px per tile. The new camera must keep this meaning of the zoom number, or these constants change with it.

Two data helpers the plates' cards share with the logs:
- `insideOf(name)` (names.js:35-46): shown floor, skip `out` and `gone`; staff / teacher (`teacher || lessonTeacher`) / student. **Workers count as students here**, as staff in the logs.
- `nextLessonOf(room)`: first of the day with `from > minutes`.

### 2.9 Own person

- `NAME_MAX = 24`. `tidy(s)`: spaces collapsed, cut to 24, trimmed.
- `isName(s)`: `/^[\p{L}\p{M}'’ʼ. -]+$/u` and at least two `\p{L}`.
- Read: both names must pass, else no profile; `wear` through `asWorn` (config/wear).
- Person: `{id: "me", me: true, sprite: "master", color: "#6366f1", teacher: false, person: "Имя Фамилия", wear}`; number = people on floor 1 + 1.

### 2.10 Websocket protocol

URL: `${BACKEND.replace(/^http/, "ws")}/api/live`. Text JSON, 256 bytes at most from the page.

| Direction | Message | Meaning |
|---|---|---|
| → | `{t:"at", f, x, y}` | point looked at: floor 1/2 and plan tiles, rounded to 0.1; `f: 0, x: 0, y: 0` = on no floor |
| → | `{t:"eye", on}` | false: hide me and tell me nothing of the others; true: again |
| ← | `{t:"hi", id, n}` | first message: own number, how many are connected (this page included) |
| ← | `{t:"n", n}` | the count changed |
| ← | `{t:"at", f, l:[[id,x,y],…]}` | others on floor f: all on arrival at a floor, then those that moved (every 300 ms) |
| ← | `{t:"gone", id}` | that one left the floor |

Service limits: 8 messages/s (burst 12), one floor change per second (a sooner one waits), 200 connections, origins from its list only, ping every 30 s.

Page side, constants: SEND_MS 220, STEP 0.15 tiles, STILL 12 s, GONE 90 s, MOST 60 dots.

Sending, every 220 ms, only if connected, `hi` received, eye on, map up:
- both floors shown or parting: `f: 0` once.
- point: with `(hover: none)` the screen's point `[W/2, (H − HUD)/2]`; else the mouse, only while it is over the map itself (not over panels; null on leaving the window). No point: nothing is said, the last one stands.
- skip if same floor and moved < 0.15 tiles (`sqrt`, not hypot).
- another floor than last said: all dots cleared (the new floor's come with the answer).

Receiving `at`: used only if eye on and `f` equals the floor last said by this page. So a page that has never said a point gets no dots. Own id skipped.

Dot: colour `hsl(round((id * 137.508) % 360) 85% 62%)` via `--h`. Smoothing `1 − exp(−dt / 0.14)` (at once with reduced motion). All dots cleared when the eye is off, both floors are shown, or the shown floor is not the dots' floor.

Connection:
- first connect 1500 ms after start, once the map is up (checked every 500 ms).
- `hi` kept for 10 s: failures reset to 0, wait to 3 s.
- closed: pill hidden, dots cleared; if the tab is visible and this was not the 6th failure in a row, again after `wait * (0.75 + random/2)`; wait doubles (3, 6, 12, 24, 48 s; 93 s nominal, 70..116 s), cap 300 s.
- tab hidden: closed, no retry. Tab shown: counters reset, connect at once. `pagehide`: closed.
- after `hi` with the eye off: `{t:"eye", on:false}` first.

### 2.11 Texts (word for word)

Dashes: `–` between times is U+2013; `—` for a missing group is U+2014; `…` is one character; `×` U+00D7.

Logs:
- Panel `aria-label="Логи"`, title `Логи`, close `aria-label="Закрыть логи"`, glyph `×`.
- `На ${hhmm}${another day ? ", 2026-12-11" : ""}. Считаются люди на карте: кто стоит или сидит в комнате, включая проходящих.`
- `${n} этаж · ${plural(total, "человек", "человека", "человек")} в здании` + small ` · ${away} ушли (отсутствуют на уроках)` if away.
- who: `учитель/учителя/учителей`, `студент/студента/студентов`, `сотрудник/сотрудника/сотрудников`, joined by ` · `.
- lesson: bold `${group || "Урок"}`, ` · ${from}–${to}`, ` · ${teacher}`; second line `пришли ${came} из ${size}`, ` · отсутствуют ${absent}`, ` · уже в комнате ${there}`.
- `${day}, ${plural(N, "занятие", "занятия", "занятий")} в ${plural(K, "комнате", "комнатах", "комнатах")}. Время ереванское; отмечено то, что идёт в ${hhmm}.`
- `В этот день занятий нет.` / `Расписание ещё загружается…`
- `${floor} этаж · занята` / `свободна`; lesson line `${from}–${to}` ` ` bold `${group || "—"}` ` · ${teacher}` ` · ${present/}${expected} студ.`
- `Последние ${count} (с открытия страницы).` (count of the filtered list, up to 400), ` только этот этаж`.
- `Пока никто не переходил между комнатами. Человечки начнут ходить через несколько секунд.`
- feed: time, `${n} эт`, ` `, bold name, small ` (${role})`; then
  move: ` ` `${from || "?"}` ` → ` `${to}` small ` · ${why}` with lesson "на урок", lesson-end "урок кончился", clear "в комнате начался урок", absent "отсутствует на уроке", walk nothing;
  out: ` вышел из здания` ` через ${exit}` small ` · из ${from}` small ` · отсутствует на уроке`;
  in: ` вошёл в здание` ` через ${exit}`. exit: 1 `главный вход`, 2 `лестницу`, else `выход`.

`plural(n, one, few, many)` = `ru()` of config/words (`n%10 === 1 && n%100 !== 11` one; 2..4 and not 12..14 few).

Search: dialog `aria-label="Поиск по офису"`, placeholder `Комната или человек…`, `Esc`, `Ничего не нашлось`.

Lessons: `aria-label="Уроки сейчас"`; `Сейчас идёт` / `В ${hhmm} идёт`; when: `до ${to}` (on now), `через ${m} мин` (< 60), `в ${from}`; `${floor} эт.`; sub `${group}` with ` · ` before it if there is a teacher button, ` · ${present ?? "?"}/${expected}` for a lesson on now with finite expected; `Скоро`; `Сейчас уроков нет.` / `В это время уроков нет.`; titles `Показать ${room}`, `Найти: ${teacher}`. The teacher "Students" is a placeholder: no button.
Link button: `Скопировать ссылку` (or `Поделиться ссылкой` when the system Share is used), aria-label `${that}: ${room}`; after copying title `Ссылка скопирована` / `Не вышло скопировать: ссылка в адресной строке` and class `done` / `fail` for 1600 ms. Share title `${name} · Picsart Academy`.

Viewers: `Смотрят: ` + number; title `Карту сейчас смотрят: ${n}. Точки на карте: другие зрители, без имён. Нажмите, чтобы скрыть их и не показывать себя` or `Карту сейчас смотрят: ${n}. Вы скрыты и не видите других. Нажмите, чтобы вернуть точки`; aria-label `Карту сейчас смотрят: ${n}. Показывать зрителей и себя`.

---

## 3. In the new architecture

### 3.1 Files

```
config/profile.ts            Profile, NAME_MAX, tidy, isName, fullName (pure)
sim/lessonsNow.ts            lessonsNow, floorOfRooms, nextLessonOf (pure)
sim/roomStats.ts             whoOf, roomStats, insideOf (pure, read the worlds)
sim/office.ts (extend)       putMe, dressMe, removeMe, me()
events/live.ts               the websocket, no DOM, no React
view/people.ts (exists)      nameOfPerson, namedTeacher
view/find.ts                 findables, find (pure)
view/lifeLog.ts              the feed's ring of 400
view/address.ts              linkTo, remember, askedPlace, openAsked
view/profile.ts              the profile: storage + store + sim
view/stage.ts                project / under / onFrame, provided by scene (shared with snow, labels, minimap)
view/store.ts (extend)       fields of 3.2
app/live.ts                  makes events/live, wires it to the store and the stage
ui/logs/Logs.tsx             section#logs, head, tabs
ui/logs/RoomsTab.tsx  ui/logs/DayTab.tsx  ui/logs/FeedTab.tsx
ui/search/Search.tsx
ui/now/NowPanel.tsx  ui/now/LessonRow.tsx  ui/now/LinkButton.tsx
ui/viewers/ViewersPill.tsx  ui/viewers/ViewerDots.tsx
ui/lib/useSample.ts          sample the sim at a slow rate, re-render only on change
ui/lib/share.ts              canShare, shareOrCopy
```

CSS: `style.css` rules for `.logs .lg-* .search .sr-* .now .nw-* .viewers .vw-* .viewer-dots` move over unchanged. Can be dropped: `.nw-grip` and `.now.open.pull` (the drag without sheet heights, place.js:189-226, is not ported: sheets are always on).

### 3.2 Store fields (view/store.ts)

```ts
/** which of the one-at-a-time panels is open (owner: the shell area) */
panel: "logs" | "time" | "admin" | "settings" | null;
searchOpen: boolean;
nowOpen: boolean;                 // from office-now-open; false at start on ≤600 px
/** minutes of the moment shown; changes once a minute, and at once when a moment is picked */
minute: number;
/** the office's numbers of the day shown; another day's while loading: null, never the old day's */
numbers: { day: string; groups: Record<string, { expected: number | null; present: number | null }> } | null;
viewers: { n: number | null; eye: boolean };   // n null: no pill
profile: Profile | null;
```

`minute` is kept by one app timer: every 1000 ms compare `Math.floor(Date.now() / 60000)` first, and only on a change call `minutesOf` (Intl allocates).

Kept out of the store: people, dots, the feed's entries, the sheet's drag.

### 3.3 Commands

```ts
goRoom(name: string, floor?: FloorNo): string | null;   // the room's own name; null: none such
goPerson(name: string): string | null;                  // the name shown
followPerson(rb: Person, close?: number): boolean;      // default close 2.2
forget(rb: Person): void;                               // exists
openSearch(): void;  openNow(): void;                   // also for ?open=
```

They return the name, not a boolean: the address needs the canonical spelling. `view/commands.ts` as it stands types them as boolean; change that.

### 3.4 What is read from the sim, and how often

| Reader | What | When |
|---|---|---|
| RoomsTab | `roomStats(world)` of both floors | on open, on floor change, every 1000 ms while this tab is open; state set only if the signature changed |
| DayTab, NowPanel | nothing of the people: schedule, moment, minute, numbers, floor | on change of these |
| FeedTab | `lifeLog.version` | at most once per 500 ms, trailing |
| Search | `findables(sim)` | on open and at each input |
| ViewerDots | `live.dots` | per frame while there are dots |
| Profile | store | on change |

Nothing here runs at the sim's 100 ms step.

### 3.5 Pure functions

```ts
// sim/lessonsNow.ts
export interface MapLesson { room: string; floor: FloorNo; group: string; teacher: string; from: number; to: number;
  numbers: { expected: number | null; present: number | null } | null }
export interface LessonsNow { day: string; minutes: number; picked: boolean; list: readonly MapLesson[] }
export function lessonsNow(items: ScheduleItem[] | null, moment: Date | null, now: Date,
  floorOf: ReadonlyMap<string, FloorNo>, numbers: OfficeState["numbers"]): LessonsNow | null;
export function onAndSoon(l: LessonsNow): { now: MapLesson[]; next: MapLesson[] };

// sim/roomStats.ts
export type Who = { kind: "staff" | "teacher" | "student"; name: string; role?: string };
export interface RoomStat { name: string; n: number; student: number; teacher: number; staff: number; there: number;
  lesson: { group: string; teacher: string; from: number; to: number; came: number; absent: number } | null }
export interface FloorStat { n: FloorNo; inside: number; away: number; rooms: RoomStat[] }  // rooms in the plan's order
export function roomStats(w: World): FloorStat;

// view/find.ts
export interface Found { kind: "room" | "person"; name: string; sub: string; color: string;
  go: { room: string; floor: FloorNo } | { person: Person } }
export function findables(worlds: ReadonlyMap<FloorNo, World>, flyers: readonly Flyer[]): Found[];
export function find(all: readonly Found[], query: string, most?: number): Found[];

// view/lifeLog.ts
export interface LogEntry { seq: number; at: number; floor: FloorNo; type: "move" | "out" | "in"; from?: string; to?: string; why?: string; who: Who }
export const lifeLog: { readonly items: readonly LogEntry[]; readonly version: number; subscribe(fn: () => void): () => void };
```

`lifeLog` listens to `onLife` (session.ts) from the start of the page. `version` grows with every entry and is what the UI compares; `items` is a new array per notification (400 entries, at most twice a second: cheap).

Sorting (rooms with a lesson first, …) and texts stay in `ui/`.

### 3.6 Components

All of these stay mounted; shown and hidden by the `hidden` attribute, because `morph`, the `body:has(…:not([hidden]))` rules (style.css:263, 1094, 1100) and the checks (`document.querySelector(".search").hidden`) look at it. The tab bodies are rendered only while open.

**Logs.tsx**

```tsx
<section className="logs" id="logs" aria-label="Логи" hidden={!open} ref={ref}>
  <div className="lg-head"><b>Логи</b>
    <div className="lg-tabs" role="tablist">
      <button type="button" role="tab" className="lg-tab" data-tab="rooms" aria-selected={…}>Комнаты</button> … day, feed
    </div>
    <button type="button" className="lg-close" aria-label="Закрыть логи">×</button>
  </div>
  <div className="lg-body">{open && (tab === "rooms" ? <RoomsTab/> : tab === "day" ? <DayTab/> : <FeedTab/>)}</div>
</section>
```

`tab` and `onlyFloor`: `useState` in Logs (it is never unmounted). One `.lg-body` for all tabs, so the scroll is kept as before.

RoomsTab: `p.lg-note`, then per floor `h4.lg-floor` (with `small`) and `ul.lg-rooms > li[.on]` with `div.lg-row > span.lg-name + span.lg-num`, `div.lg-bar > i[style width]`, `div.lg-who`, `div.lg-lesson > b … div > span.lg-off`. Must be direct children of `.lg-body` (`.lg-body > .lg-floor:nth-child(2)`): return a fragment, no wrapper.
DayTab: `p.lg-note`, `article.lg-day[.on] > div.lg-row(span.lg-name, small) + ol > li.past|now|next > time, b`.
FeedTab: `div.lg-row(span.lg-note, label.lg-check > input)`, `ol.lg-feed > li > time, span.lg-fl, b.{kind}, …`. `FeedRow = memo`, key = `seq`: a new event inserts one row.

**Search.tsx**

```tsx
<div className="search" hidden={!open} onPointerDown={e => e.target === e.currentTarget && shut(true)}>
  <div className="sr-card" role="dialog" aria-label="Поиск по офису">
    <label className="sr-field"><svg…/><input ref={field} type="text" placeholder="Комната или человек…" autoComplete="off"
      spellCheck={false} role="combobox" aria-expanded="true" aria-controls="sr-list" aria-autocomplete="list"
      aria-activedescendant={found.length ? `sr-${at}` : ""}/><kbd>Esc</kbd></label>
    <ul className="sr-list" id="sr-list" role="listbox">
      <li id="sr-0" role="option" aria-selected style={{"--dot": color}}><b>{name}</b><span>{sub}</span></li>
      … or <li className="sr-none">Ничего не нашлось</li>
```

- The input is **uncontrolled**, its `input` event heard natively on the element, the state set inside `flushSync` (trap 4.2).
- `li` pointerdown is prevented (the field keeps the focus); `scrollIntoView({block: "nearest"})` for the selected one.
- Ctrl/⌘+K: one window listener in the capture phase; does nothing while the wardrobe dialog is open.
- Escape handled on `.search`, not only on the input.

**NowPanel.tsx**

```tsx
<div className="nw-shade" aria-hidden="true" hidden={!shaded}/>
<section className="now" aria-label="Уроки сейчас" ref={panel}>
  <button type="button" className="nw-head" aria-expanded={open} aria-controls="now-list">
    <i className="nw-live" aria-hidden="true"/><span className="nw-title">…</span><span className="nw-count">{n or ""}</span>
    <span className="nw-fold" aria-hidden="true">▾</span></button>
  <div className="nw-body" id="now-list">{open && …}</div>
</section>
```

- Classes `open`, `quiet` (no lessons on), `shut` (200 ms slide down before folding, phone, not with reduced motion) are toggled on the element, not through `className` (trap 4.1).
- Body: `ul.nw-list > LessonRow…` or `p.nw-note`; `p.nw-sec` "Скоро"; `ul.nw-list`.
- Sheet: handles = head, two heights, `beside` = fold, `snapped` = shade shown only at the full height.
- Panel's rectangle: a ResizeObserver plus every open/fold writes `session.nowBox` (left, top, right, bottom). The scene's card placement reads it (focus.js:199-228 used `document.querySelector(".now")`, which the scene may not do now).

**LessonRow.tsx** `{lesson: MapLesson; live: boolean; minutes: number}`: `li.nw-row[.on][--done] > button.nw-main(span.nw-room(room, small.nw-fl), time.nw-when[.live]) + div.nw-sub(button.nw-who?, span) + LinkButton`. Key `${room}|${from}`.

**LinkButton.tsx** `{name: string}`: `button.nw-link[.done|.fail]`, stops propagation, `shareOrCopy(url, title): Promise<"shared" | "cancelled" | "copied" | "failed">`; shared and cancelled show nothing.

**ViewersPill.tsx**: `button.viewers[aria-pressed]`, svg `.vw-lid .vw-iris .vw-off`, `span.vw-word`, `b.vw-n`; `hidden` when `viewers.n === null`.

**ViewerDots.tsx**: renders only `<div className="viewer-dots" aria-hidden="true"/>`. In an effect it subscribes to `stage.onFrame` while `live.dots.size > 0`, and creates, moves and removes the `<i>` elements itself (no React state). Leaving: class `out`, removed after 250 ms.

### 3.7 Viewers: where it is drawn

**Dots stay DOM, not WebGL.** Zero draw calls; the look (white ring, shadow, fades) is the stylesheet's as it is; the post-processing pass does not touch their colours; there are at most 60, usually none. The loop runs only while there are dots, and skips writing when neither the dot nor the camera moved.

```ts
// events/live.ts
export interface Dot { id: number; x: number; y: number; tx: number; ty: number; at: number }
export interface Live { readonly dots: ReadonlyMap<number, Dot>; readonly floor: FloorNo | 0;
  setEye(on: boolean): void; tick(): void; start(): void; stop(): void }
export function createLive(o: {
  url: string; eye: boolean;
  /** where this page looks, written into out: floor 0 = on no floor; false: nothing to say now */
  where(out: { floor: number; i: number; j: number }): boolean;
  onCount(n: number | null): void;
  now?: () => number; random?: () => number; socket?: (url: string) => WebSocket;
}): Live;
```

`app/live.ts` calls `tick()` every 220 ms, owns `visibilitychange` / `pagehide` and the mouse position (two numbers, no array per event). It is made outside React: StrictMode would open two connections.

### 3.8 View / scene contract

```ts
// view/stage.ts, provided by scene
project(i: number, j: number, height: number, floor: FloorNo, out: [number, number]): boolean;  // window px
under(x: number, y: number, out: [number, number]): boolean;   // window px -> plan tiles of the shown floor, height 0
onFrame(fn: (now: number, dt: number) => void): () => void;    // after the camera has moved, same animation frame
```

### 3.9 Own person

```ts
// view/profile.ts
saveProfile(p: Profile): void;    // store + storage; no person yet: sim.putMe(p, true) (by the door), else sim.dressMe
removeProfile(): void;            // commands.forget(rb), sim.removeMe(), store, storage
showMe(): void;                   // commands.followPerson(sim.me())
startProfile(): void;             // app start, floors made: sim.putMe(p, false)
```

`dressMe` replaces the `wear` array (never edits it), so the scene can see the change by reference.

### 3.10 Tests (vitest)

`find` (word start before inside, ё, 8, order), `onAndSoon` (one per room, busy rooms out, 120 min edge), `roomStats` (gone, worker, me, several pieces), `lifeLog` (version still grows past 400), `createLive` with a fake socket (backoff 3-6-12-24-48 then stop, reset after 10 s, floor filter, eye), `tidy` / `isName`, `linkTo` (keeps other parameters).

---

## 4. Traps

1. **React's `className` wipes `sheet` / `morph` classes.** Those helpers add `sheet`, `full`, `pull`, `settle`, `flung` and inline `style`/`inert` to the same elements. On `.now` and `.logs` keep `className` constant and toggle `open`, `quiet`, `shut` with `classList` in a layout effect; never pass `style` or `inert` to them.
2. **The search check and React's `onChange`.** The check does `f.value = "turing"; f.dispatchEvent(new Event("input"))` and reads the list in the same tick (check.mjs:607). React tracks `.value`, so `onChange` does not fire at all; the event does not bubble; and a normal state update comes later than the read. Hence: native listener + `flushSync`.
3. **`flung` needs `flushSync` too.** The sheet adds `flung`, shuts, and removes the class in a 0 ms timer so that morph does not play its closing animation (sheet.js:116-118). If React commits later than that timer, the panel flies back into its button. `shut` given to the sheet must flush.
4. **Person ids are not unique.** All 81 seats of floor 2 have ids that also exist among floor 1's 91 (`student-1`, …), and the workers are `worker-1`… on both floors. Pass `Person` references, or key by birth floor + id.
5. **Old bug, do not port: the feed stops at 400.** The open feed compares lengths (logs.js:337); at 400 the length no longer changes and nothing is repainted until the tab is switched. Confirmed by running that logic. Use `version`.
6. **Do not write numbers into lessons.** `syncLessons` sets `expected` / `present` on objects from the shared `onDay` cache (lessons.js:100-104). With memoised React lists such changes are invisible. Give numbers beside the lesson.
7. **`history.state` must be passed on** in every `replaceState`, or "back" out of the wardrobe breaks.
8. **`#map` as the pointer's target.** The old code checks `e.target.id === "map"`. In React Three Fiber the id lands on the wrapper and the target is the canvas: use `closest("#map")`. Overlays above the canvas need `pointer-events: none`.
9. **Hidden tab race.** Old: hide then show quickly, `connect()` finds the old socket still closing and returns; the reconnect then waits 3 s as a failure. Drop the reference and clean up at once when closing on purpose.
10. **JSX eats spaces.** ` вышел из здания`, ` · из …`, ` эт` are separate pieces with leading spaces. Write them as `{" …"}` or template strings.
11. **Per frame:** no `getBoundingClientRect`, no Intl, no `hypot`, no state. The only strings built per frame are the dots' transforms, and only while something moves.
12. **Goes with other areas' timing:** the link opens only after the loading card has left the DOM; if the new card is removed at another moment, the 700 ms go with it.

Not to be ported: `h()` DOM builders, polling intervals of 3000 ms, `officeMap` as a nullable global, `app.*` getters, the drag without sheets, `logs.refresh` (nobody calls it).

---

## 5. Open questions

1. **"Work Space" is on both floors.** Search and the lessons list say floor 1, but `goRoom` looks on the shown floor first, so on floor 2 the row "Work Space · комната · 1 этаж" goes to floor 2's room. A lesson in "Work Space" would also be held on both floors at once (lessons.js:111). Recommend: search and lesson rows pass their floor to `goRoom(name, floor)`; links without a floor keep the old order. The double lesson: leave, and tell the owner of the schedule.
2. **Workers in a room's card** are counted as students, in the logs as staff. Recommend: port as is for the parity comparison, then fix in the one shared function `insideOf`.
3. **Feed time** is the browser's zone, the rest is Yerevan. Recommend: keep (it is "when I saw it").
4. **Address after a jump** is written only from the lessons panel. Recommend: keep.
5. **Escape in the search** with the focus outside the field (after a press on the card's empty part) does not close it today. Recommend: fix (3.6).
6. **World units.** If the new scene's unit is not a tile, convert at `project` / `under` only: the websocket stays in tiles, so that old and new pages see each other.
7. **Low quality.** The old light version had no viewers and no sheets. Recommend: both on at every level.
8. **`panel` in the store** is proposed here but belongs to the shell area; the names must be agreed once.
