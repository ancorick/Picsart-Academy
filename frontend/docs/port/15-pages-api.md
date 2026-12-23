# 15. The two other pages, the server's API, the deploy

Sources (old site, `frontend/` unless said otherwise): `admin/index.html`, `admin/admin.js`, `admin/admin.css`, `schedules/index.html`, `schedules/app.js`, `schedules/style.css`, `config.js`, `schedule-data.js`, `v2/lessons.js`, `v2/teachers.js`, `v2/viewers.js`, `manifest.json`, `serve.json`, `vercel.json`; repository root: `backend/*`, `vercel.json`, `netlify.toml`, `render.yaml`, `tools/stamp.mjs`, `README.md`. Short names below: `admin.js:172` is `frontend/admin/admin.js`, `office.js:216` is `backend/lib/office.js`.

`new/src/pages/admin.css` and `schedules.css` are byte-for-byte the old stylesheets (checked with diff); `admin.ts`, `schedules.ts` differ from the old scripts by their imports only.

Not here: the map's own editor (`v2/admin.js`, "Админ"), the logs, the viewers' pill, the head tags of the map (12-ui-shell.md 2.12, 3.1). Do not confuse `/admin/` (this spec, "Управление") with the map's editor.

---

## 1. What it does

### 1.1 `/admin/`: the page
- [ ] Title `Управление · AI Office`, `noindex, nofollow`, empty icon `data:,`.
- [ ] A sticky bar: `← Карта` (link `../`), `Управление офисом`, who is signed in (`<name> · администратор` or `<name> · учитель`), `Выйти` (only when signed in).
- [ ] `Загрузка…` until the service has answered (a sleeping service wakes in up to a minute and a half, viewers.js:12; no timeout, no other message).
- [ ] Service out of reach: `Сервис офиса не отвечает (<BACKEND>): <error>` in the same line, nothing else (admin.js:132).
- [ ] No token, or a token no longer good: the login card, no message.
- [ ] Token kept in this browser (`localStorage office-admin-token`) until `Выйти` or the session's end (30 days, auth.js:5).
- [ ] The page's colour follows the tab: people indigo, courses orange, attendance green, accounts pink; before the first login slate. After `Выйти` the last tab's colour stays (nothing removes `body[data-tab]`).

### 1.2 Login
- [ ] Fields `Логин`, `Пароль`, both required; `Войти`. Enter submits.
- [ ] Demo on (`/api/meta` `demo: true`): under a line `Быстрый вход как администратор` and `Демо-версия: вход без пароля.`; signs in as the first admin, no password.
- [ ] Errors under the form: `Неверный логин или пароль`; after 8 wrong ones from one address, 5 minutes: `Слишком много попыток, подождите несколько минут`; no network: `Сервис офиса не отвечает: проверьте связь и попробуйте ещё раз`.
- [ ] Success: the fields are emptied, the panel opens on `Люди` (admin) or `Посещаемость` (teacher).
- [ ] A teacher sees the tabs `Курсы`, `Посещаемость` only.
- [ ] Session ended while working (401): signed out, the login card; the failed action says `Сессия закончилась, войдите снова` in its own way (table 2.6).

### 1.3 The line over a character (always over the tabs)
- [ ] Teacher: one text field, their own line. Admin: a name field with a list before it.
- [ ] Placeholder of the text: `Например: «Сегодня без домашки» или «Консультации после 16:00»`; 80 characters at most.
- [ ] `Показать`: the line is on the map within a minute for 2 hours; the note says `Показано на карте на 2 часа · <name>. До 80 знаков, держится 2 часа; на карте появится в течение минуты.`
- [ ] Empty text and `Показать`: `Надпись убрана · …`.
- [ ] Under the form the lines showing now: name, `«text»`, `ещё 1 ч 59 мин`, `×`. Read again every 60 s. An admin sees everybody's, a teacher their own.
- [ ] `×` takes the line away; if it is the one in the form, the text field is emptied and the note says `Надпись убрана`.
- [ ] Admin: a click on a name in that list loads the line into the form and puts the cursor into the text.
- [ ] The names' list: opens on focus and on click; the arrow button toggles it; typing narrows it (any part of the name, case ignored) and marks the first; when the text is exactly somebody's name the whole list is shown with that one ticked `✓`; a green dot by those whose line is on the map; at the right the role (staff) or `Учитель`; `Никого с таким именем` when nobody fits.
- [ ] Keys in the name field: ↓ ↑ move round the ends (and open the list), Enter picks the marked one, Escape shuts the list; Enter with nothing marked submits the form. A name not in the list may be sent.
- [ ] Picking a name loads their line and moves the cursor to the text.

### 1.4 `Люди` (admin)
- [ ] Filter: `Все / Персонал / Учителя / Студенты` (at first `Персонал`), search `Поиск по имени, роли, почте` (250 ms after the last key), `и неактивные`, `+ Добавить`.
- [ ] Table: name (mail under it), type or role, floor or `—`, where from (`вручную`, `из расписания`, `по API`), `Убрать с места` / `Вернуть`, `Изменить`, `Удалить`. Inactive rows grey. Nobody: `Никого. «+ Добавить» — новый человек.`
- [ ] `Удалить` asks `Удалить «<name>» совсем? (Из групп и посещаемости тоже)`.
- [ ] The form: `Новый человек` / `Изменить: <name>`; name (required), type, role (for staff only, else the field is hidden), floor, mail, `Активен (на месте)`, note; `Сохранить`, `Отмена`. Opens with the cursor in the name; type of a new one = the filter's (staff when `Все`). Saved: it folds away and the list is read again.

### 1.5 `Курсы`
- [ ] Search on the page (group, teacher, room), `и закончившиеся`.
- [ ] Table: group (kinds under it), teachers, rooms, number of students (field; `по списку: N` under it), today `present/expected` (green when marked) or `—`, `Студенты`.
- [ ] The number is saved when the field is left, on Enter, or by its arrows; empty = by the list; an error is an alert and the typed number stays.
- [ ] `Студенты` opens a card under the table (scrolled to gently): students of the group, `Убрать` by each, inactive ones with ` (неактивен)`; a name typed: one of the known students (hints; case ignored) is put in, any other is made a new student; `Добавить в группу`, `Закрыть`. Empty: `Список пуст: добавьте студентов по имени.` The card stays open over a change of tab.

### 1.6 `Посещаемость`
- [ ] A day (today in Yerevan at first), a group with a lesson that day (`11:00–13:00 · <group> · <room>`), the chosen group kept when the day changes if it has a lesson then too.
- [ ] No groups: `В этот день у ваших групп нет занятий.`, no form.
- [ ] Title `<group> · 2026-12-22`; `Присутствуют 9 из 12`, plus ` (не отмечено: считаются все)` while not marked; `Число студентов группы не задано (вкладка «Курсы»)` when unknown.
- [ ] Students as ticks, ticked = here; an unticked one is an orange pill. A number instead: `Или просто число пришедших` (with a list) / `Пришло студентов` (without); the number wins over the ticks.
- [ ] `Сохранить`; `Сбросить (все на месте)` takes the mark back.

### 1.7 `Аккаунты` (admin)
- [ ] New: login (`[\w.@\-]{3,60}`), password (shown as typed, 8 at least), role, person (nobody `—`, staff and teachers with their role). `Создать`.
- [ ] Table: login, role, person, `активен` / `выключен`, `Новый пароль` (browser's prompt `Новый пароль для <login> (от 8 символов):`, then `Пароль изменён`), `Выключить` / `Включить`, `Удалить` (asks `Удалить аккаунт <login>?`; disabled for one's own).

### 1.8 `/admin/` on a phone, motion, keys
- [ ] ≤640 px: controls 44 px high, third column of every table hidden, tables scroll sideways, who is signed in hidden. ≤520 px: the tabs two by two.
- [ ] Cards grow in and fold away (0.2 s), a tab slides up 6 px (0.22 s); with reduced motion neither.
- [ ] No shortcuts beyond the names' list; everything else is the browser's own (Tab, Enter in forms, Space on ticks).

### 1.9 `/schedules/`
- [ ] Title `Расписание аудиторий · Picsart Academy`. Reached by address only: nothing links to it.
- [ ] While loading: `Загружаю расписание…`, the legend is already there.
- [ ] Heading line: `Вторник, 22 декабря. 9 помещений, 14 занятий за день.`
- [ ] Day board: rooms down (classrooms first, then meeting rooms, each by name, with `аудитория` / `переговорная`), hours across (9:00–21:00, wider if a lesson is outside); lessons that overlap in one room lie under one another; past ones faint, those on now ringed; a red line at the present minute.
- [ ] By `Сегодня`: `14:10, идут 3 занятия в 3 из 9 помещений` / `14:10, сейчас свободно, следующее в 15:00 (Sirius)` / `14:10, на сегодня занятия закончились`. Redrawn every 60 s.
- [ ] No lessons: `В этот день занятий нет.`
- [ ] `Неделя`: Monday to Sunday, for each room and day a track 8:00–23:00 with its lessons and `3 занятия` or `свободна`; today's column tinted.
- [ ] Hints (`title`) on lessons: group, teacher, `Урок, 11:00–13:00, разово`.
- [ ] `?date=2026-12-01`: that day and its week; the heading is `вт, 1 дек.` instead of `Сегодня`, no line, no counter.
- [ ] A narrow screen: the boards scroll sideways, the room names stay; the day board opens with the present minute in the middle (another day: its first lesson).
- [ ] Failure: `Не удалось загрузить расписание с classrooms.picsartacademy.am (<reason>). Обновите страницу.` in red in the heading line; the boards stay empty.
- [ ] No keyboard behaviour of its own.

---

## 2. Data and formulas

### 2.1 Where the services are (config.js)
```
PUBLISHED = "https://picsart-office-backend.onrender.com"
LOCAL     = hostname is localhost | 127.0.0.1 | [::1]
?backend=default → localStorage.removeItem("office-backend");  ?backend=<url> → kept there
BACKEND    = (kept || (LOCAL ? "http://localhost:3001" : PUBLISHED)) without trailing slashes   // may hold a path: the tests use http://127.0.0.1:N/backend
CLASSROOMS = LOCAL ? "https://classrooms.picsartacademy.am/api/schedules" : "/api/schedules"
```
The classrooms service answers browsers on localhost only; elsewhere the host passes `/api/schedules` on to it (vercel.json:12, netlify.toml:43–47), query string included.

Storage of these pages: `office-admin-token` (the token), `office-backend`. All access in try/catch. No cookies anywhere: the token goes in `Authorization: Bearer <token>`, so requests carry no credentials and CORS needs no `Allow-Credentials`.

### 2.2 Who calls what
| caller | call | when |
|---|---|---|
| map, `/schedules/` | `GET /api/schedules`; if it fails `GET CLASSROOMS?page=1..20&limit=500` until a page is shorter than 500, doubles by `_id` dropped | map: at the start, then every 5 min (teachers.js:59); page: once |
| map | `GET /api/office?date=` | asked for by `syncLessons` every 4 s (teachers.js:58), sent at most once a minute for today, once for another day; one request per day at a time; after a failure not for a minute (lessons.js:22–54) |
| map | `WS /api/live` (`BACKEND` with `http`→`ws`) | viewers.js |
| `/admin/` | everything under `/api/auth`, `/meta`, `/say`, `/says`, `/people`, `/courses`, `/attendance`, `/accounts`, and `GET /api/day` | below |
| nobody on the site | `/api/health`, `/rooms`, `/week`, `/now`, `/history`, `/history/:date`, `POST /refresh`, `/import/*` | Render's health check, people, parent sites |

`loadSchedule` errors, exact: `сервис расписания ответил <status>`, `сервис расписания прислал не те данные` (service); `сервер ответил <status>`, `пришли не те данные` (classrooms). When both fail the service's error is the one given (schedule-data.js:126).

### 2.3 The service in general (backend/server.js)
- Every `/api` answer: JSON, `Cache-Control: no-cache`, `X-Fetched-At`, gzip from 1 KB; Express's weak ETag gives 304s.
- CORS: `CORS_ORIGINS` (exact origins, comma separated, `*` = all) and localhost on any port (server.js:55–56). A strange origin gets no header: the browser reports a network failure, so the page shows the "не отвечает" text, not a 403. The WebSocket answers 403 to it.
- Bodies: 100 KB (Express's default), imports 5 MB. Too big: 413 `Слишком большой запрос`; not JSON: 400 `Запрос не разобрать (нужен JSON)`; anything else: 500 `Ошибка сервера`.
- Every error is `{ error: string }`. In English, shown to people as they are: 503 `the schedule is not loaded yet, try again in a moment` (`/schedules`, `/day`, `/rooms`, `/week`, `/now` while there is no copy), 400 `date must look like 2026-12-01`, 404 `no such address`.
- A free Render instance forgets its disk when it restarts: accounts, sessions, people, marks are gone, the admin is made anew from `ADMIN_PASSWORD`. For the page this is a 401: signed out.
- Accounts: scrypt; a session is 32 random bytes, 30 days, kept as SHA-256. Changing a password ends the account's other sessions; an account switched off has none that work.

### 2.4 Endpoints the pages use (office.js; line of the route)
`A` admin only, `T` a teacher too (own groups only: `groupsOf(items)[key].teachers` has their person's name), `–` no login. Without a good token: 401 `Нужно войти`; not an admin: 403 `Только для администратора`; another's group: 403 `Это не ваша группа`; unknown group: 404 `Нет такой группы в расписании`. Group names in addresses: `encodeURIComponent(key)`, key = name with single spaces.

| call | who | body → answer | errors of its own |
|---|---|---|---|
| `GET /api/meta` :291 | – | → `Meta` | |
| `POST /api/auth/login` :260 | – | `{login, password}` → `SignedIn` | 401, 429 as 1.2 |
| `POST /api/auth/demo` :269 | – | → `SignedIn` | 404 `Быстрый вход выключен`, `Нет ни одного администратора` |
| `POST /api/auth/logout` :278 | – | → `{ok:true}` | |
| `GET /api/auth/me` :285 | T | → `Me` | |
| `GET /api/say?name=` :345 | T | → `Say`. Teacher: `name` ignored, own. Admin without a name: their own person's if the account has one, else `name: ""` | |
| `PUT /api/say` :377 | T | `{text, name?}` → `Say`; spaces made single; empty text = delete | 400 `Чья надпись: укажите имя`, `Не длиннее 80 знаков` |
| `DELETE /api/say?name=` :367 | T | → `Say` with `text: ""` | 400 `Чья надпись: укажите имя` |
| `GET /api/says` :353 | T | → `SayNow[]`, newest first; admin all, teacher own | |
| `GET /api/people?kind=&q=&all=1` :393 | T | → `Person[]`, by kind and name, 2000 at most; without `all` active ones only; `q` (80) in name, role key, mail. Teacher: `kind=student` only | 403 `Учителю доступен только список студентов` |
| `POST /api/people` :415 | T (students) | `PersonInput` → 201 `Person` | 400 `Нужно имя`, `Тип: staff, teacher или student`, `число от 1 до 2` (floor); 403 `Учитель может добавлять только студентов` |
| `PATCH /api/people/:id` :426 | A | part of `PersonInput` → `Person` | 404 `Нет такого человека` |
| `DELETE /api/people/:id` :437 | A | → `{ok:true}` | 404 same |
| `GET /api/courses?all=1` :448 | T | → `Course[]` by key; without `all` those with lessons to come | |
| `PATCH /api/courses/:group` :475 | T | `{expected?: 0–1000 or null, note?}` → `{key, expected, note}` | 400 `число от 0 до 1000` |
| `GET /api/courses/:group/students` :487 | T | → `Person[]`, inactive too | |
| `POST …/students` :489 | T | `{personId}` or `{name, email?}` → 201 `Person`; already in: no error | 404 `Нет такого студента`, 400 `Нужно имя` |
| `DELETE …/students/:id` :503 | T | → `{ok:true}` | |
| `GET /api/attendance/:group/:date` :517 | T | → `Mark` with `roster` (active only) | |
| `PUT …` :534 | T | `{absent: id[], present: number or null}` → `Mark` without `roster` | 400 `число от 0 до 1000` |
| `DELETE …` :553 | T | → `{ok:true}` | |
| `GET /api/accounts` :564 | A | → `Account[]` with `personName`, by role and login | |
| `POST /api/accounts` :566 | A | `{login, password, role, personId, name?}` → 201 `Account` | 400 `Логин: от 3 символов, латиница, цифры, . _ - @`, `Пароль: не короче 8 символов`, `Учителю нужен человек из списка (или имя, как в расписании)`; 409 `Такая запись уже есть` |
| `PATCH /api/accounts/:id` :595 | A | `{password?, active?, personId?, name?}` → `Account` | 400 `Пароль: не короче 8 символов`, `Нельзя выключить последнего администратора`; 404 `Нет такого аккаунта` |
| `DELETE /api/accounts/:id` :627 | A | → `{ok:true}` | 400 `Нельзя удалить свой аккаунт`, `Нельзя удалить последнего администратора` |
| `GET /api/day?date=` server.js:125 | – | → `{date, rooms, lessons}` | 400, 503 in English |
| `GET /api/office?date=` :295 | – | → `OfficeAnswer` | 400 |
| `GET /api/schedules` server.js:123 | – | → `ScheduleItem[]` (465 entries, 210 KB on 2026-12-22) | 503 |

Lengths kept by the server: name 120, role 60, mail 120, note 500, login 60.

How many are here (`countOf`, office.js:216): `expected = the number given ?? (active students in the list || null)`; not marked: `present = expected`; marked: `present = the number given ?? max(0, expected − absent) ?? null`; `absent` holds only ids still in the list and active.

### 2.5 Types (new file `src/events/api/types.ts`)
```ts
export type Kind = "staff" | "teacher" | "student";
export type AccountRole = "admin" | "teacher";
export interface Meta { kinds: Record<Kind, string>; roles: Record<string, string>; demo: boolean }
export interface Account { id: string; login: string; name: string; role: AccountRole; personId: string | null; active: boolean; personName?: string | null }
export interface SignedIn { token: string; expires: string; account: Account }
export interface Me { account: Account; teacherName: string | null }
export interface Person {
  id: string; name: string; kind: Kind; role: string; floor: 1 | 2 | null; email: string; note: string;
  active: boolean; source: string; externalId: string | null; updatedAt: string;   // source: manual | classrooms | api | a parent site's name
}
export type PersonInput = Pick<Person, "name" | "kind" | "role" | "floor" | "email" | "note" | "active">;
export interface Count { expected: number | null; enrolled: number; present: number | null; absent: string[]; marked: boolean; markedBy: string; markedAt: string | null }
export interface Course { key: string; teachers: string[]; rooms: string[]; kinds: string[]; last: string; active: boolean; expected: number | null; note: string; enrolled: number; today: Count }
export interface Mark extends Count { group: string; date: string; roster: Person[] }      // PUT's answer: Omit<Mark, "roster">
export interface Say { name: string; text: string; until: string | null; max: number; hours: number }   // max 80, hours 2
export interface SayNow { name: string; text: string; until: string; by: string }
export interface ServedLesson extends DayLesson { id: string }                              // DayLesson: config/schedule.ts
export interface DayAnswer { date: string; rooms: { name: string; type: string }[]; lessons: ServedLesson[] }
export interface OfficeAnswer {
  date: string;
  staff: { id: string; name: string; role: string; roleLabel: string; floor: 1 | 2 | null }[];
  groups: Record<string, { expected: number | null; present: number | null }>;
  says: Record<string, string>;
}
```
`Meta` as it is now: kinds `staff Персонал, teacher Учитель, student Студент`; roles in this order: `director Директор, manager Менеджер, hr HR, office Офис-менеджер, reception Ресепшн, cleaner Уборщик, video Монтажёр, smm SMM, designer Дизайнер, it IT, security Охрана, other Другое`. The role select keeps the order of the answer.

In `config/schedule.ts`:
```ts
export interface Room { name: string; type: string }                                        // classrooms first, then by name
export interface DayLesson { room: string; roomType: string; kind: string; group: string; teacher: string; from: number; to: number; once: boolean }   // minutes of the day, Yerevan
```
`onDay(items, key)`: `startDate` and `endDate` in Yerevan give the first and the last day and the hours; one-time: only the first day; else first ≤ key ≤ last and `repeatDays` has its weekday; `to ≤ from` or a bad date: left out; by `from`. Kept per copy of the schedule, 40 days at most; the list is shared.

`ScheduleItem`, fields seen in the data: `_id, roomType ("Classroom" | "Meetingroom"), roomName, startDate, endDate (ISO, UTC), studentEmployment, group, teacher, repeatDays ("Sun".."Sat")[], isOneTime, scheduleGroupId, examDetails, title?, description?, attendees?`. `group` is `""` for the 49 entries without one, `teacher` `""` for 12, 25 group names have doubled spaces. `studentEmployment`: Lesson, Practice, Lecture, Interview, Exam, Meeting, Other.

### 2.6 `/admin/`: order of events, and where an error is told
`api(method, path, body)` (admin.js:33): `content-type: application/json` always, `Authorization` with a token. No answer → `Сервис офиса не отвечает: проверьте связь и попробуйте ещё раз`. 401 on anything but `/api/auth/login` → `signOut()` and `Сессия закончилась, войдите снова`. Else not ok → `data.error` or `Ошибка <status>`.

`start()`: `GET /api/meta` → demo block shown or not → with a token `GET /api/auth/me` (any failure: not signed in; a failure other than 401 keeps the token) → login or panel → admin-only tabs shown → the say card starts → the first tab opens.
`signOut()`: `POST /api/auth/logout` sent and not waited for → token and account forgotten, storage cleared → login card.

| action | an error is told |
|---|---|
| login, demo | `.error` of the login card |
| a tab opened | `alert(message)` |
| people: filter, ticks, search, off/on, delete; courses: `и закончившиеся`, the number, `Студенты`, `Убрать`; attendance: day, group; accounts: everything but the form | `alert(message)` (own catch or `unhandledrejection`, admin.js:53) |
| person's form, attendance save and reset, new account, say: load, save, delete | the form's `.error` |
| say: the list of lines (start and timer), the people for the list | silent |
| `Добавить в группу` | **lost**: `said()` looks for `.error` inside `#r-add`, the line is outside of it (admin/index.html:95–101). New: told in that line |

`.error` is emptied before each new try. No button is disabled while a request runs.

Say card (admin.js:154–359):
```
left(until): m = max(1, round((until − now)/60000)); m ≥ 60 → `${floor(m/60)} ч ${m%60 ? `${m%60} мин` : ""}`.trim(), else `${m} мин`
note(out, done): !out.name → "Выберите, чья это надпись."
  else `${done || (out.text ? `Сейчас на карте, ещё ${left(out.until)}` : "Сейчас надписи нет")} · ${out.name}. До ${out.max} знаков, держится ${out.hours} часа; на карте появится в течение минуты.`
matches: t = typed, trimmed, small letters; !t or t equals a name → everybody; else names holding t
start: name "", GET /api/say, GET /api/says, every 60 s GET /api/says; admin: people of kind teacher and staff, sorted by localeCompare
mark (at): open → −1; typed → 0 (emptied: −1); list shorter → min(at, len−1)
  ↓ (at+1) mod len;  ↑ from −1 → len−1, else (at−1+len) mod len
Enter: list open and at ≥ 0 → pick (submit prevented); Escape: list open → shut (prevented)
pick: name set, list shut, GET /api/say?name=, focus the text.  blur of the name: list shut, GET again if not empty
role shown: staff → meta.roles[role] || "Персонал", else "Учитель"
```
List rows are picked on `pointerdown` with `preventDefault` (before the blur); so is the arrow button. `aria-expanded`, `aria-activedescendant="say-opt-<k>"` (empty when none), rows `role="option" aria-selected id="say-opt-<k>"`, classes `at`, `on`, `combo-none`, `combo-dot` (title `Надпись сейчас на карте`).

People: answers that come late are dropped (`peopleAsk`). Role in the form: staff → `meta.roles`; else the single role of the kind, field hidden. Sent: `{name, kind, role (kind for not staff), floor: number|null, email, note, active}`.

Courses: `GET /api/courses` on opening, on the tick, after every change; the search only filters `[key, ...teachers, ...rooms]`. Number field: placeholder = `enrolled` or `—`, title `Сколько студентов в группе (пусто: по списку)`; `PATCH {expected: "" → null, else number}`.
Roster: `GET …/students` and `GET /api/people?kind=student` together; hints = known without those in it; after add or remove: the roster again, then the courses.

Attendance: `GET /api/courses?all=1` and `GET /api/day?date=` together; groups = lessons of the day whose clean name is among one's courses, first lesson of each. An emptied date field means today. Late answers for the mark are dropped (`markAsk`). `absent` = the unticked ids, `present` = the number or null. After PUT the answer is laid over the old mark (`{...mark, ...answer}`: PUT gives no roster).

Accounts: `GET /api/accounts` and `GET /api/people?all=1` together; person options: everybody but students, `<name> (<role or kind>)`.

### 2.7 `/schedules/`: formulas (schedules/app.js)
- Kinds, label and colour, in the legend's order: `Lesson Урок --lesson`, `Lecture Лекция --lecture`, `Practice Практика --practice`, `Exam Экзамен --exam`, `Interview Собеседование --interview`, `Other Другое --other`. Any other (`Meeting`): its own word, `--other`.
- Hours: `h0 = min(9, floor(min from / 60))`, `h1 = max(21, ceil(max to / 60))`; `x(m) = (m − h0·60) / ((h1 − h0)·60) · 100` %. `--cols = h1 − h0`.
- Hour labels `h:00` at `left: x(h·60)%`, `translateX`: first 0, last −100 %, others −50 %.
- Lanes: lessons by start; the first lane whose last end ≤ `from`, else a new one. `top = 4 + lane·50` px, height 46, width `calc((x(to) − x(from))% − 3px)`; the row's `min-height = 8 + lanes·50` px (one lane at least).
- State: `now ≥ to` past, `now ≥ from` live, else none; on another day `now = −1`.
- Lesson: `<b>group</b><span>11:00–13:00, teacher</span>`; title `group\nteacher\nУрок, 11:00–13:00` + `, разово`.
- Line: only today and inside the hours; `left: calc(var(--room-w) + (100% − var(--room-w)) · x(now)/100)`.
- Week: Monday = `key − ((getUTCDay + 6) mod 7)` days; `x = clamp((m − 480)/900·100, 0, 100)` %; title `group, 11:00–13:00\nteacher\nУрок`.
- Dates, `ru-RU`, UTC noon of the key: long `{weekday: long, day: numeric, month: long}` with a capital first letter → `Вторник, 22 декабря`; short `{weekday: short, day: numeric, month: short}` → `вт, 22 дек.`
- `plural`: 1 (not 11) / 2–4 (not 12–14) / the rest: `занятие, занятия, занятий`; `помещение, помещения, помещений`. Same rule as `ru()` in config/words.ts.
- First scroll, once, only if `scrollWidth > clientWidth + 4`: `scrollLeft = max(0, at − clientWidth/2)`, `at` = the line's `offsetLeft`, else the first lesson's left inside the board.

### 2.8 How the site is served and published today
| | |
|---|---|
| Vercel (`picsart-academy-office.vercel.app`, docs/visual-perf-plan.md:28), root `vercel.json` | no install; build `node tools/stamp.mjs frontend`; publishes `frontend`. A second file, `frontend/vercel.json`, is for a project rooted there: it lacks `/lq` and the long caching |
| Netlify (`netlify.toml`; `picsart-academy-office-v1.netlify.app` is the one origin in `render.yaml`) | the same build; HTML `no-cache` |
| redirects | `/v1`, `/v1/*` → `/` (permanent); `/lq` → `/?lq` (temporary) |
| rewrite | `/api/schedules` → `https://classrooms.picsartacademy.am/api/schedules` |
| caching (Vercel) | pages `no-cache`; `*.js`, `*.css`, `/piecesV2/*` `public, max-age=31536000, immutable` |
| `tools/stamp.mjs` | adds `?v=<commit, 10 signs>` to every script and stylesheet address and import, and `modulepreload` for every module of the map; the pictures take the same stamp from their module's own address (`STAMP`, pictures.js:44) |
| local | `npx serve frontend` with `serve.json` (`no-store`, the same redirects) |
| `/v2/` | a page that sends to `../` |
| app | `manifest.json` with `id`, `start_url`, `scope` = `./`; put into the head by appmode.js. **No service worker, on purpose** (appmode.js:11) |
| analytics | `/_vercel/insights/script.js` and the `va` queue on all three pages |
| service | Render, `render.yaml`: folder `backend`, `npm start`, health `/api/health`; `CORS_ORIGINS`, `REFRESH_MINUTES=5`, `ADMIN_PASSWORD`, `INTEGRATION_KEY`, `DEMO_LOGIN=1` |

---

## 3. In the new architecture

### 3.1 Layers and files
Both pages are React roots of their own. They import `config/`, `events/`, `react`, `zustand` and nothing of `sim/`, `view/`, `scene/`, `ui/`, `app/`, so no three.js reaches them. No draw calls here.

| file | what | lines, about |
|---|---|---|
| `src/config/backend.ts` | addresses, 3.2 | 40 |
| `src/config/schedule.ts` | exists, still `@ts-nocheck`: to be typed (2.5), plus `isDayKey` | 90 |
| `src/config/stamp.ts` | `STAMP`, 3.8 | 5 |
| `src/events/schedule.ts` | exists: `loadSchedule`, `askDay` | 110 |
| `src/events/api/types.ts` | 2.5 | 60 |
| `src/events/api/client.ts` | `createClient`, `ApiError` | 50 |
| `src/events/api/office.ts` | `officeApi`: one function per address | 60 |
| `src/pages/admin/main.tsx` | styles are linked in the HTML; `createRoot(#root)`, `start()` | 12 |
| `src/pages/admin/AdminPage.tsx` | bar, boot line, login, panel | 60 |
| `src/pages/admin/LoginForm.tsx` | | 60 |
| `src/pages/admin/Panel.tsx` | say card, tabs, `body[data-tab]` | 90 |
| `src/pages/admin/session.ts` | store, `start`, `signIn`, `signInDemo`, `signOut`, `api` | 100 |
| `src/pages/admin/hooks.ts` | `useLatest`, `useNativeChange`, `useEvery` | 60 |
| `src/pages/admin/tell.ts` | `tell(e)`: `alert(message)`; `ask = confirm`, `askText = prompt` | 12 |
| `src/pages/admin/say/SayCard.tsx`, `NameCombo.tsx`, `SayNowList.tsx` | | 130, 130, 60 |
| `src/pages/admin/say/say.ts` | pure: `left`, `sayNote`, `matches`, `stepMark` | 50 |
| `src/pages/admin/people/PeopleTab.tsx`, `PersonForm.tsx` | | 130, 110 |
| `src/pages/admin/courses/CoursesTab.tsx`, `ExpectedInput.tsx`, `Roster.tsx` | | 110, 40, 110 |
| `src/pages/admin/attendance/AttendanceTab.tsx`, `MarkForm.tsx` | | 100, 110 |
| `src/pages/admin/attendance/mark.ts` | pure: `groupsOfDay`, `presentField`, `countText` | 40 |
| `src/pages/admin/accounts/AccountsTab.tsx`, `AccountForm.tsx` | | 120, 70 |
| `src/pages/admin/style/{index,base,lists,glass,say,dark}.css` | 3.7 | ≤290 each |
| `src/pages/schedules/main.tsx`, `SchedulesPage.tsx`, `DayBoard.tsx`, `WeekGrid.tsx` | | 12, 100, 90, 60 |
| `src/pages/schedules/board.ts` | pure: hours, lanes, week, texts, kinds | 120 |
| `src/pages/schedules/style.css` | the old one unchanged (318 lines, plain CSS) | |
| tests | `events/api/client.test.ts`, `pages/admin/say/say.test.ts`, `pages/admin/attendance/mark.test.ts`, `pages/schedules/board.test.ts` | |

`src/pages/admin.ts`, `admin.css`, `schedules.ts`, `schedules.css` go.

### 3.2 `config/backend.ts`
```ts
const here = typeof location === "undefined" ? null : location;          // (vitest runs in node)
/** The site's own folder: the pages in folders of their own say how far up it is (<html data-root="../">). */
export const SITE_ROOT: string = here ? new URL(document.documentElement.dataset.root ?? "./", here.href).href : "http://localhost/";
export const PUBLISHED = "https://picsart-office-backend.onrender.com";
export const BACKEND: string;                                             // as 2.1
/** true: another service than the site's own was asked for by ?backend= */
export const BACKEND_CHOSEN: boolean;
export const CLASSROOMS: string = LOCAL ? "https://classrooms.picsartacademy.am/api/schedules" : new URL("api/schedules", SITE_ROOT).href;
```
At a root `CLASSROOMS` is `/api/schedules`, as today; in a folder it is `/<folder>/api/schedules`. `import.meta.env.BASE_URL` is `"./"` on every page and means another folder on each: do not use it. `NEW_YEAR` goes to `config/features.ts`.

### 3.3 `events/api/client.ts`
```ts
export class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }   // 0: no answer
export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type Call = <T>(method: Method, path: string, body?: unknown) => Promise<T>;
export function createClient(o: { base: string; token: () => string | null; onExpired: () => void; fetch?: typeof fetch }): Call;
```
Behaviour as 2.6, with one addition: a 401 signs out only if the token is still the one the request was sent with (`token() === sentWith`), so a late answer of an old session does not end a new one.

```ts
export const officeApi = (call: Call) => ({
  meta: () => call<Meta>("GET", "/api/meta"),
  login: (login: string, password: string) => call<SignedIn>("POST", "/api/auth/login", { login, password }),
  demo: () => call<SignedIn>("POST", "/api/auth/demo"),
  me: () => call<Me>("GET", "/api/auth/me"),
  say: (name: string) => call<Say>("GET", `/api/say${name ? `?name=${enc(name)}` : ""}`),
  putSay: (text: string, name?: string) => call<Say>("PUT", "/api/say", { text, ...(name === undefined ? {} : { name }) }),
  dropSay: (name: string) => call<Say>("DELETE", `/api/say?name=${enc(name)}`),
  says: () => call<SayNow[]>("GET", "/api/says"),
  people: (q: { kind?: Kind | ""; q?: string; all?: boolean }) => call<Person[]>("GET", `/api/people?kind=${enc(q.kind ?? "")}&q=${enc(q.q ?? "")}${q.all ? "&all=1" : ""}`),
  addPerson: (p: PersonInput) => call<Person>("POST", "/api/people", p),
  changePerson: (id: string, p: Partial<PersonInput>) => call<Person>("PATCH", `/api/people/${id}`, p),
  dropPerson: (id: string) => call<{ ok: true }>("DELETE", `/api/people/${id}`),
  courses: (all: boolean) => call<Course[]>("GET", `/api/courses${all ? "?all=1" : ""}`),
  setExpected: (key: string, expected: number | null) => call<{ key: string; expected: number | null; note: string }>("PATCH", `/api/courses/${enc(key)}`, { expected }),
  students: (key: string) => call<Person[]>("GET", `/api/courses/${enc(key)}/students`),
  addStudent: (key: string, who: { personId: string } | { name: string }) => call<Person>("POST", `/api/courses/${enc(key)}/students`, who),
  dropStudent: (key: string, id: string) => call<{ ok: true }>("DELETE", `/api/courses/${enc(key)}/students/${id}`),
  day: (date: string) => call<DayAnswer>("GET", `/api/day?date=${date}`),
  mark: (key: string, date: string) => call<Mark>("GET", `/api/attendance/${enc(key)}/${date}`),
  putMark: (key: string, date: string, m: { absent: string[]; present: number | null }) => call<Omit<Mark, "roster">>("PUT", `/api/attendance/${enc(key)}/${date}`, m),
  dropMark: (key: string, date: string) => call<{ ok: true }>("DELETE", `/api/attendance/${enc(key)}/${date}`),
  accounts: () => call<Account[]>("GET", "/api/accounts"),
  addAccount: (a: { login: string; password: string; role: AccountRole; personId: string | null }) => call<Account>("POST", "/api/accounts", a),
  changeAccount: (id: string, a: { password?: string; active?: boolean }) => call<Account>("PATCH", `/api/accounts/${id}`, a),
  dropAccount: (id: string) => call<{ ok: true }>("DELETE", `/api/accounts/${id}`),
});
```
Logout is a bare `fetch` in `session.ts` (not waited for, errors dropped, only the `Authorization` header).

### 3.4 `/admin/`: state
```ts
interface Session { phase: "boot" | "login" | "panel"; boot: string; meta: Meta; me: Me | null }   // boot: the text of #boot, at first "Загрузка…"
export const useSession = create<Session>()(…);
export const api: ReturnType<typeof officeApi>;
export async function start(): Promise<void>;                       // 2.6
export async function signIn(login: string, password: string): Promise<void>;   // throws: the form tells it
export async function signInDemo(): Promise<void>;
export function signOut(): void;
```
A module store and not component state: the client signs out from outside React. After a login whose `start()` finds no service: `phase = "boot"` with its text (the old page wrote it into a hidden line and showed nothing).

```tsx
<AdminPage>  // both cards stay in the page, only `hidden` changes: 4.1
  <header className="top">…</header>
  <main id="app">
    <p className="note" id="boot" hidden={phase !== "boot"}>{boot}</p>
    <LoginForm hidden={phase !== "login"} demo={meta.demo} />
    {me && <Panel key={me.account.id} me={me} meta={meta} />}
  </main>
```
`Panel` holds `{ tab, visits: Record<Tab, number> }`; a press on a tab, the chosen one too, adds one to its `visits`; the first tab begins with 1, the others with 0. All tabs the account may see are mounted with `hidden={tab !== name}` and get `visit`; `useEffect(() => { if (visit) void load().catch(tell); }, [visit])`. So filters, the open form and the roster outlive a change of tab, and each opening reads anew, as before. `useEffect(() => { document.body.dataset.tab = tab; }, [tab])`, never removed.

Props:
```ts
SayCard:       { me: Me; meta: Meta }
NameCombo:     { value: string; onType(v: string): void; onPick(name: string): void; onLeave(): void; people: Person[]; roles: Meta["roles"]; showing: ReadonlySet<string> }   // names in small letters
PeopleTab:     { visit: number; meta: Meta }
PersonForm:    { draft: PersonDraft | null; meta: Meta; error: string; onChange(d: PersonDraft): void; onSave(): void; onCancel(): void }   // null: hidden, the last draft still drawn while it folds
CoursesTab:    { visit: number }
ExpectedInput: { course: Course; onSaved(): void }
Roster:        { group: string | null; onChanged(): void; onClose(): void }
AttendanceTab: { visit: number }
MarkForm:      { group: string; day: string; mark: Mark; onMark(m: Mark): void; onReset(): Promise<void> }
AccountsTab:   { visit: number; meta: Meta; meId: string }
```
`PersonDraft` = `PersonInput` with `id: string | null` and `floor: "" | "1" | "2"`.

### 3.5 Hooks
```ts
/** Only the answer asked for last is taken; an earlier one that comes late, or one for a component gone, is dropped with its error. */
export function useLatest<A extends unknown[], T>(ask: (...a: A) => Promise<T>, take: (got: T, ...a: A) => void): (...a: A) => Promise<void>;
/** The browser's own "change": on leaving the field, on Enter, on the arrows; not React's, which is every key. */
export function useNativeChange(ref: RefObject<HTMLInputElement | null>, then: (el: HTMLInputElement) => void): void;
/** Every ms while mounted. */
export function useEvery(ms: number, then: () => void): void;
```
`useLatest` for: people, courses, roster, a day's groups, a mark, accounts, a say. The old page guarded people and marks only; two quick presses on `Студенты` could show one group's list under another's name.

Pure functions:
```ts
left(until: string, now?: number): string
sayNote(s: Pick<Say, "name" | "text" | "until" | "max" | "hours">, done?: string): string
matches(people: Person[], typed: string): Person[]
stepMark(at: number, key: "ArrowDown" | "ArrowUp", length: number): number      // length 0: -1
groupsOfDay(mine: Course[], lessons: DayLesson[]): Map<string, DayLesson>
countText(m: Count): string
presentField(m: Mark): number | "" {
  if (!m.marked || m.present === null) return "";
  const byList = m.expected === null ? null : Math.max(0, m.expected - m.absent.length);
  return m.roster.length && m.present === byList ? "" : m.present;               // 4.6
}
```

### 3.6 `/schedules/`
```ts
// board.ts
export interface Slot extends DayLesson { lane: number }
export interface Board { h0: number; h1: number; rows: { room: Room; slots: Slot[]; lanes: number }[] }
export function boardOf(rooms: Room[], lessons: readonly DayLesson[]): Board | null      // null: no lessons
export const place = (b: Board, minute: number) => number                              // % across the hours
export function weekOf(items: ScheduleItem[], key: string): { day: string; lessons: readonly DayLesson[] }[]
export function nowText(now: number, lessons: readonly DayLesson[], rooms: number): { time: string; rest: string }
export function headline(key: string, rooms: number, lessons: number): string
export function shownDay(asked: string | null, today: string): string                   // a wrong ?date: today
```
`SchedulesPage`: `items` (null while loading), `error`, `now: Date` renewed every 60 s; `todayKey = dayOf(now)`, `key = shownDay(asked, todayKey)`. `DayBoard { board, now, scrollTo }` is redrawn each minute; `WeekGrid` is `memo`. The first scroll: `useLayoutEffect` once, when the items have come, on the `.board-wrap` of the day.

Lanes are given to copies: `onDay` hands out one shared list, and the old page wrote `lane` into it (app.js:56).

Font: `@fontsource/golos-text/400.css`, `600.css`, `700.css` imported in `main.tsx` (500 is asked of Google today and used nowhere); the three Google `<link>`s go. The files are split by alphabet, a browser takes Latin and Cyrillic only.

### 3.7 CSS: plain, kept
`/admin/`: the old file is cut in its own order and imported by `index.css` in that order: `base` (lines 1–287), `lists` (289–437), `glass` (439–689), `say` (691–880), `dark` (882–1047). It is three looks laid over one another (pale, glass, dark); the later ones count on coming later. Folding them into one is a separate job with a picture check.

Selectors that hold on ids and attributes, so the markup keeps them: `[hidden]`, `.top .back`, `.top .who`, `.top #logout`, `.login`, `.demo`, `.check`, `.tabs button[data-tab][aria-selected]`, `body[data-tab]`, `section.tab`, `.bar input[type=search]`, `.grid .wide`, `.list tr.off`, `.list td.act button + button`, `.tag.on`, `.big`, `.people li`, `#a-roster label.absent span`, `.say .row > input[name="text"]` (a direct child), `.combo > input`, `.combo:has(.combo-list:not([hidden]))`, `.combo-list li.at/.on/.combo-none`, `.combo-name`, `.combo-dot`, `.say-now`, `.say-now b[tabindex]`, `.say-text`, `.say-del`.

The pages' HTML keeps `<link rel="stylesheet">` in the head (no unstyled moment, in dev too) and, inside `#root`, the bar and `Загрузка…` / the heading and `Загружаю расписание…` as plain HTML, which React replaces.

```html
<!doctype html>
<html lang="ru" data-root="../">
<head>
<meta charset="utf-8">
<script>(function (l) { if (!/\/$|\.[^/]+$/.test(l.pathname)) l.replace(l.pathname + "/" + l.search + l.hash); })(location);</script>
… title, viewport, icon, robots as today …
<link rel="stylesheet" href="/src/pages/admin/style/index.css">
</head>
<body>
<div id="root">…first paint…</div>
<script type="module" src="/src/pages/admin/main.tsx"></script>
… the two analytics scripts as today …
```

### 3.8 The deploy of `new/`
`vite.config.ts` as it should be:
```ts
const PICTURES = page("public/piecesV2");
/** The pictures' version: made of what is in them, so a deploy that changed none leaves them in the browsers' caches. */
const stampOf = (dir: string): string => {
  const h = createHash("sha1");
  for (const f of (readdirSync(dir, { recursive: true }) as string[]).map(f => f.replaceAll("\\", "/")).sort())
    if (statSync(join(dir, f)).isFile()) h.update(f).update(readFileSync(join(dir, f)));
  return h.digest("hex").slice(0, 10);
};
const classrooms = { "/api/schedules": { target: "https://classrooms.picsartacademy.am", changeOrigin: true } };

export default defineConfig(({ command }) => ({
  base: "./",
  appType: "mpa",
  plugins: [react()],
  define: { __STAMP__: JSON.stringify(command === "build" ? stampOf(PICTURES) : "dev") },
  server: { proxy: classrooms },
  preview: { proxy: classrooms },
  build: { target: "es2022", rolldownOptions: { input: { index: …, admin: …, schedules: … } } },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
}));
```
- `appType: "mpa"`: by default an unknown address is answered with the map's page (Vite's `htmlFallbackMiddleware`, `spaFallback`), so `/_vercel/insights/script.js` comes in dev as HTML and throws.
- the proxy: a phone on the Wi-Fi opens `http://192.168.x.x:5173`; that is not `LOCAL`, and the service lets in localhost only. The schedule then comes this way; `/admin/` and the viewers do not work from there.
- `config/stamp.ts`: `export const STAMP = "?v=" + __STAMP__` (declared in `src/env.d.ts`), added to every address under `piecesV2/`. If the pictures become atlases imported by the code, Vite hashes them and the stamp goes.

`new/vercel.json` (the Vercel project's Root Directory = `new`):
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": null,
  "installCommand": "npm ci",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "redirects": [
    { "source": "/v1", "destination": "/", "permanent": true },
    { "source": "/v1/(.*)", "destination": "/", "permanent": true },
    { "source": "/v2", "destination": "/", "permanent": true },
    { "source": "/v2/(.*)", "destination": "/", "permanent": true },
    { "source": "/lq", "destination": "/?lq", "permanent": false }
  ],
  "rewrites": [{ "source": "/api/schedules", "destination": "https://classrooms.picsartacademy.am/api/schedules" }],
  "headers": [
    { "source": "/", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
    { "source": "/index.html", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
    { "source": "/admin", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
    { "source": "/admin/(.*)", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
    { "source": "/schedules", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
    { "source": "/schedules/(.*)", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
    { "source": "/assets/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/piecesV2/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] }
  ]
}
```
From the repository's root instead: `npm --prefix new ci`, `npm --prefix new run build`, `new/dist`, the rest the same. Netlify: `base = "new"`, `command = "npm run build"`, `publish = "dist"`, the same redirects, the rewrite with `status = 200, force = true`, the same headers. No `/index.html` for unknown addresses on either.

`tools/stamp.mjs`, `serve.json` and the root `package.json` scripts are not needed by `new/`: names of built files carry their hash, `modulepreload` is written by Vite. `npm run preview` replaces `npx serve`.

**What must be true, at a root and in a subfolder, with the same service**
| | root (`https://host/`) | subfolder (`https://host/office/`) |
|---|---|---|
| addresses in the build | `base: "./"`: `./assets/…` on the map, `../assets/…` on the two pages | the same build, the whole `dist/` copied |
| the slash at the end | not needed (`../` from `/admin` is still `/`) | needed: from `/office/admin` `../assets` is `/assets`. The script in the head of all three pages adds it |
| links | `admin/`, `../`: relative | the same |
| manifest, icons | `manifest.json` relative inside; in the HTML `/manifest.json`, `/icons/…`, which Vite makes relative | the same |
| `CORS_ORIGINS` on Render | holds `https://host` exactly: no slash, no path; each address the site has (preview deploys too) | the same origin, still without the folder |
| fallback of the schedule | the host passes `/api/schedules` on | the host passes `/office/api/schedules` on; without it only the fallback is lost |
| protocol | https page → https service, `wss` | the same |
| analytics | on Vercel | a 404 elsewhere, harmless |
| `localStorage` | | shared with whatever else lives on that host; keys begin with `office-` |

Nothing changes in `backend/`. When the new site gets an address: add it to `CORS_ORIGINS`. Without that the map still shows the lessons (by the rewrite), but no staff, no lines, no numbers, no viewers, and `/admin/` says that the service does not answer.

### 3.9 Checks
The old checks never open these two pages. `new/tools/parity.mjs` does (`schedules`, `admin-page`), but its made-up service has no `/api/meta`, so `/admin/` shows only the error line. Recommended: start the real `backend/server.js` as `backend/check.mjs` does (free port, temporary `DATA_DIR`, `ADMIN_PASSWORD`, `INTEGRATION_KEY`) with `SOURCE_URL` at the made-up schedule. Pictures to compare: login, each tab, person's form, roster, attendance with a list and without, 390 px; `/schedules/` today, `?date=`, 390 px. By hand of the script: sign in, add a person, set a number, enrol a student, mark an absence, read it back from `GET /api/office`.

Vitest: `left` (59, 60, 61, 120 min), `sayNote` (four forms), `matches`, `stepMark` (both ends, empty list), `presentField` (4.6), lanes with overlaps and touching lessons, hours before 9 and after 21, `shownDay("2026-13-45")`, `nowText` on an empty day, the client (no network, 401 on login and elsewhere, a late 401, an error without a body).

---

## 4. Traps

1. **`hidden`, not unmounting, for cards.** `.card[hidden]` fades out by `transition: display 0.2s allow-discrete`; an element taken out of the page just vanishes. The login, the person's form, the roster, the attendance form stay mounted. No `key` that changes on a card: a new element plays the entry again.
2. **React's `onChange` on inputs is every key.** The group's number must be saved by the browser's `change` (3.5), or each digit sends a PATCH and reads all courses again. Selects, ticks and the date field may use `onChange`.
3. **The number field after saving**: uncontrolled (`defaultValue`), and set from the answer only when it is not the focused element. On an error leave what was typed.
4. **A page's address without its slash** and **`BASE_URL`**: 3.2, 3.8. Any code that builds an address for `piecesV2/` from `document.baseURI` (scene/pictures.ts:16) works on the map's page only.
5. **`piecesV2/`, `icons/`, `manifest.json` have no hash.** `immutable` for `piecesV2` is right only with `STAMP` on every address; without the stamp, take the header away. Icons and the manifest get no long caching.
6. **The number of those who came goes wrong by itself in the old page** (admin.js:666). All here, saved, the page opened again: the field holds `3`; one student unticked, saved: `present: 3` goes along and wins, `Присутствуют 3 из 3` with one absent. Checked against the server's formula. `presentField` above shows the number only when it is not what the list gives.
7. **`Добавить в группу` fails silently** (2.6).
8. **A role the panel does not know** (a parent site may send any): the select shows the first one, `Директор`, and saving writes it. Put the person's own role into the options when it is not in `meta.roles`.
9. **The line's answer over typed text.** Picking a name asks twice (pick, then blur) and moves the cursor to the text; a slow answer then wipes what was typed. Take an answer's text only if the field was not edited since the request, and ask once.
10. **An empty today says `00:00`** (schedules/app.js:66, 203: `renderDay` gives null, `hhmm(null)`). Use the clock.
11. **Midnight.** The old page keeps the day it opened with: after midnight yesterday's lessons all look as still to come and the line is gone. 3.6 takes the day from the clock.
12. **`?date=2026-13-45`** passes the old test and throws in `addDays` (RangeError), leaving half a page. `isDayKey = /^\d{4}-\d{2}-\d{2}$/.test(s) && addDays(s, 0) === s`, with the date checked for NaN first.
13. **`scrollIntoView` of the ticked name** moves the page as well as the list. Set the list's `scrollTop`. The roster's own `scrollIntoView({ behavior: "smooth", block: "nearest" })` stays.
14. **`pattern="[\w.@\-]{3,60}"`**: in JSX as a plain string attribute, not in `{"…"}` where the backslashes vanish. The `\-` is needed.
15. **CORS looks like a dead network.** `не отвечает` on a new address nearly always means `CORS_ORIGINS`.
16. **An open page after a deploy.** Old hashed files are gone; a part of the map loaded later (post-processing, the wardrobe) fails to import. One reload on `vite:preloadError`, guarded by `sessionStorage` against a loop. The old site preloaded every module and did not have this.
17. **Several 401s at once** sign out once and make one alert; `onExpired` must bear being called again.
18. **StrictMode** runs effects twice in dev: loads must go through `useLatest`; the 60 s timer must be cleared.
19. **No service worker.** Do not add one.

Not ported: `h()`/`el()`, the global `unhandledrejection` alert (each call has its place in table 2.6), values kept on form elements (`rf.known`), `replaceChildren` redraws, `frontend/vercel.json`.

Kept on purpose: the browser's `alert`, `confirm`, `prompt`; the password field of a new account shown as typed; lists that stay as they were until the new answer comes, with no spinner.

Small gains that change no look: `role="tab"` on the tabs; the clickable names of the lines' list on Enter and Space too (they take focus and do nothing).

---

## 5. Open questions

1. **`?backend=` can take a session away.** The address is remembered from any link, and `/admin/` then sends the kept token, and later a typed password, to it. Recommended: the token of another service under its own key (`office-admin-token@<BACKEND>`), the plain key for the site's own; and the service's address shown on the login card when it is a chosen one. The second needs a new text, so it is the user's word.
2. **Traps 6–13 change behaviour where the old one is wrong.** Recommended: fix all, no text changes.
3. **Lessons without a group** (49 of 465: 15 Meeting, 14 Interview, 12 Practice, 4 Exam, 4 Lesson) are nameless blocks on the board. The 15 meetings have a `title` (`Teaching Staff`), the others nothing. Recommended: show `group || title`. The kind `Meeting` is shown in English and is not in the legend: a Russian word is the user's to give; until then as it is.
4. **Which folder the Vercel project is rooted at** is not in the repository (there are two `vercel.json`), nor is the real `CORS_ORIGINS`: `render.yaml` names the Netlify address only, the docs the Vercel one. To be looked up before the switch.
5. **When to switch.** Recommended: a second Vercel project rooted at `new`, its address in `CORS_ORIGINS`, looked at there; then the first project's root is changed. Going back = the root changed back.
6. **The admin's font** is `"Inter", "Segoe UI", system-ui`, and Inter is shipped nowhere: most see Segoe UI. Recommended: leave it (the map's panels have the same).
7. **`Сервис офиса (backend) не подключён: впишите его адрес в frontend/config.js…`** (admin.js:126) can hardly be reached: `BACKEND` is never empty. Recommended: keep it with `src/config/backend.ts` in place of the old path.
8. **English answers of the service** (503, 400) reach people as alerts. Recommended: leave, `backend/` is out of the rewrite.
9. **`DEMO_LOGIN=1`** lets anybody in as admin. Known and meant for the demo; to be turned off with real people's data.

---

## Appendix. The markup, word for word

Texts, names, ids, classes, attributes and their order. In React: `className`, `maxLength`, `autoComplete`, `tabIndex`, `colSpan`; `hidden` by state.

### `/admin/` (admin/index.html:12–139)
```html
<header class="top">
  <a class="back" href="../">← Карта</a>
  <b>Управление офисом</b>
  <span class="who" id="who"></span>
  <button type="button" class="ghost" id="logout" hidden>Выйти</button>
</header>

<main id="app">
  <p class="note" id="boot">Загрузка…</p>

  <!-- the login -->
  <form class="card login" id="login" hidden>
    <h2>Вход</h2>
    <label>Логин <input name="login" autocomplete="username" required></label>
    <label>Пароль <input name="password" type="password" autocomplete="current-password" required></label>
    <button type="submit">Войти</button>
    <div class="demo" id="demo" hidden>
      <button type="button" class="ghost" id="demo-login">Быстрый вход как администратор</button>
      <p class="note">Демо-версия: вход без пароля.</p>
    </div>
    <p class="error" role="alert"></p>
  </form>

  <!-- the panel -->
  <section id="panel" hidden>
    <!-- the line over one's character on the map -->
    <form class="card form say" id="say" autocomplete="off">
      <h3>Надпись над персонажем на карте</h3>
      <div class="row">
        <div class="combo say-name" id="say-who" hidden>
          <input name="name" maxlength="120" placeholder="Чья: начните писать имя" role="combobox" aria-expanded="false" aria-controls="say-list" aria-autocomplete="list" aria-label="Чья надпись">
          <button type="button" class="combo-arrow" tabindex="-1" aria-label="Показать список"></button>
          <ul class="combo-list" id="say-list" role="listbox" hidden></ul>
        </div>
        <input name="text" maxlength="80" placeholder="Например: «Сегодня без домашки» или «Консультации после 16:00»" aria-label="Текст надписи">
        <button type="submit">Показать</button>
      </div>
      <p class="note" id="say-note"></p>
      <p class="error" role="alert"></p>
      <ul class="say-now" id="say-now" aria-label="Надписи, которые сейчас на карте"></ul>
    </form>
    <nav class="tabs" role="tablist">
      <button type="button" data-tab="people" data-admin>Люди</button>
      <button type="button" data-tab="courses">Курсы</button>
      <button type="button" data-tab="attendance">Посещаемость</button>
      <button type="button" data-tab="accounts" data-admin>Аккаунты</button>
    </nav>

    <!-- people -->
    <section class="tab" data-tab="people" hidden>
      <div class="bar">
        <select id="p-kind"><option value="">Все</option><option value="staff" selected>Персонал</option><option value="teacher">Учителя</option><option value="student">Студенты</option></select>
        <input id="p-q" type="search" placeholder="Поиск по имени, роли, почте">
        <label class="check"><input type="checkbox" id="p-all"> и неактивные</label>
        <button type="button" id="p-new">+ Добавить</button>
      </div>
      <form class="card form" id="p-form" hidden>
        <h3 id="p-form-title">Новый человек</h3>
        <div class="grid">
          <label>Имя <input name="name" required maxlength="120"></label>
          <label>Тип <select name="kind"><option value="staff">Персонал</option><option value="teacher">Учитель</option><option value="student">Студент</option></select></label>
          <label class="role">Роль <select name="role"></select></label>
          <label>Этаж <select name="floor"><option value="">—</option><option value="1">1</option><option value="2">2</option></select></label>
          <label>Почта <input name="email" type="email" maxlength="120"></label>
          <label class="check"><input type="checkbox" name="active" checked> Активен (на месте)</label>
          <label class="wide">Заметка <input name="note" maxlength="500"></label>
        </div>
        <div class="row"><button type="submit">Сохранить</button><button type="button" class="ghost" id="p-cancel">Отмена</button></div>
        <p class="error" role="alert"></p>
      </form>
      <table class="list"><thead><tr><th>Имя</th><th>Тип / роль</th><th>Этаж</th><th>Откуда</th><th></th></tr></thead><tbody id="p-list"></tbody></table>
    </section>

    <!-- courses -->
    <section class="tab" data-tab="courses" hidden>
      <div class="bar">
        <input id="c-q" type="search" placeholder="Поиск группы, учителя, комнаты">
        <label class="check"><input type="checkbox" id="c-all"> и закончившиеся</label>
      </div>
      <p class="note">Группы берутся из расписания. «Студентов» — сколько их в группе: число вручную или список поимённо (тогда число по списку, если его не задать).</p>
      <table class="list"><thead><tr><th>Группа</th><th>Учитель</th><th>Комнаты</th><th>Студентов</th><th>Сегодня</th><th></th></tr></thead><tbody id="c-list"></tbody></table>
      <section class="card" id="roster" hidden>
        <h3>Студенты группы <span id="r-group"></span></h3>
        <form class="row" id="r-add">
          <input name="name" list="r-known" placeholder="Имя студента (новый или из списка)" required maxlength="120">
          <datalist id="r-known"></datalist>
          <button type="submit">Добавить в группу</button>
          <button type="button" class="ghost" id="r-close">Закрыть</button>
        </form>
        <p class="error" role="alert"></p>
        <ul class="people" id="r-list"></ul>
      </section>
    </section>

    <!-- attendance -->
    <section class="tab" data-tab="attendance" hidden>
      <div class="bar">
        <input type="date" id="a-date">
        <select id="a-group"></select>
      </div>
      <p class="note" id="a-note"></p>
      <form class="card" id="a-form" hidden>
        <h3 id="a-title"></h3>
        <p class="big" id="a-count"></p>
        <div id="a-roster"></div>
        <label class="row" id="a-num"><span id="a-num-text">Пришло студентов</span> <input type="number" name="present" min="0" max="1000"></label>
        <div class="row"><button type="submit">Сохранить</button><button type="button" class="ghost" id="a-reset">Сбросить (все на месте)</button></div>
        <p class="error" role="alert"></p>
      </form>
    </section>

    <!-- accounts -->
    <section class="tab" data-tab="accounts" hidden>
      <form class="card form" id="u-form">
        <h3>Новый аккаунт</h3>
        <div class="grid">
          <label>Логин <input name="login" required pattern="[\w.@\-]{3,60}" autocomplete="off"></label>
          <label>Пароль <input name="password" type="text" required minlength="8" autocomplete="off"></label>
          <label>Роль <select name="role"><option value="teacher">Учитель</option><option value="admin">Администратор</option></select></label>
          <label>Человек <select name="personId"></select></label>
        </div>
        <div class="row"><button type="submit">Создать</button></div>
        <p class="error" role="alert"></p>
      </form>
      <table class="list"><thead><tr><th>Логин</th><th>Роль</th><th>Человек</th><th>Статус</th><th></th></tr></thead><tbody id="u-list"></tbody></table>
    </section>
  </section>
</main>
```
Made by script: a row of people (admin.js:440), of courses (:527), of the roster (:571), of a mark (:654), of accounts (:720), of the lines (:205), of the names' list (:279).
```html
<tr class="off?"><td><b>имя</b><div class="muted">почта</div></td><td>роль</td><td>1 | —</td><td><span class="tag">вручную</span></td>
  <td class="act"><button type="button" class="ghost small">Убрать с места | Вернуть</button> <button type="button" class="ghost small">Изменить</button> <button type="button" class="danger small">Удалить</button></td></tr>
<tr><td colspan="5" class="muted">Никого. «+ Добавить» — новый человек.</td></tr>
<tr class="off?"><td><b>группа</b><div class="muted">Lesson, Practice</div></td><td>учителя | —</td><td>комнаты</td>
  <td><input type="number" min="0" max="1000" placeholder="12 | —" title="Сколько студентов в группе (пусто: по списку)"><div class="muted">по списку: 12</div></td>
  <td><span class="tag on?">9/12</span> | —</td><td class="act"><button type="button" class="ghost small">Студенты</button></td></tr>
<li><span>имя (неактивен)</span><button type="button" class="danger small">Убрать</button></li>  <li class="muted">Список пуст: добавьте студентов по имени.</li>
<label class="absent?"><input type="checkbox" value="id"><span>имя</span></label>
<tr class="off?"><td><b>логин</b></td><td>Администратор | Учитель</td><td>человек | —</td><td><span class="tag on?">активен | выключен</span></td>
  <td class="act"><button type="button" class="ghost small">Новый пароль</button> <button type="button" class="ghost small">Выключить | Включить</button> <button type="button" class="danger small">Удалить</button></td></tr>
<li><b tabindex="0" title="Изменить эту надпись">имя</b><span class="say-text">«текст»</span><small>ещё 1 ч 59 мин</small><button type="button" class="say-del" title="Убрать надпись" aria-label="Убрать надпись: имя">×</button></li>
<li role="option" id="say-opt-0" class="at? on?" aria-selected="false"><span class="combo-name">имя</span><i class="combo-dot" title="Надпись сейчас на карте"></i><small>роль</small></li>  <li class="combo-none">Никого с таким именем</li>
```
(`tabindex` and `title` on a line's name: for an admin only. The person in the accounts: `personName || name || "—"`.)

### `/schedules/` (schedules/index.html:15–38)
```html
<main>
  <header class="top">
    <h1>Расписание аудиторий</h1>
    <p class="when" id="when">Загружаю расписание…</p>
  </header>

  <section class="day" aria-labelledby="day-title">
    <div class="day-head">
      <h2 id="day-title">Сегодня</h2>
      <p class="now" id="now"></p>
    </div>
    <div class="board-wrap"><div class="board" id="board"></div></div>
  </section>

  <section class="week" aria-labelledby="week-title">
    <h2 id="week-title">Неделя</h2>
    <div class="board-wrap"><div class="weekgrid" id="week"></div></div>
  </section>

  <footer class="foot">
    <ul class="legend" id="legend"></ul>
    <p class="source">Данные: <a href="https://classrooms.picsartacademy.am/api/schedules">classrooms.picsartacademy.am</a>. Время ереванское. Другой день: добавьте к адресу <code>?date=2026-12-01</code>.</p>
  </footer>
</main>
```
Made by script (app.js:61–212):
```html
<p class="empty">В этот день занятий нет.</p>
<div class="hours"><div></div><div class="scale"><span style="left:0%;transform:translateX(0%)">9:00</span>…</div></div>
<div class="row" style="min-height:58px"><div class="room"><b>Ada Lovelace</b><small>аудитория</small></div><div class="lane"><div class="slot live" style="--c:var(--lesson);left:…%;width:calc(…% - 3px);top:4px;height:46px" title="…"><b>группа</b><span>11:00–13:00, учитель</span></div></div></div>
<div class="nowline" style="left:calc(var(--room-w) + (100% - var(--room-w)) * 0.43)"></div>
<!-- week --><div></div><div class="dh today">вт, 22 дек.</div>… <div class="rn">комната</div><div class="cell today"><div class="mini"><i style="--c:…;left:…%;width:…%" title="…"></i></div><span class="n">3 занятия | свободна</span></div>…
<!-- legend --><li style="--c:var(--lesson)">Урок</li>…
<!-- now --><b>14:10</b>, идут 3 занятия в 3 из 9 помещений
<!-- failure, in #when --><span class="error">…</span>
```
