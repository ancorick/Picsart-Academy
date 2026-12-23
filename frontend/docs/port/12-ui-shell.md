# 12. UI shell: page, buttons, small panels, sheets, quality setting

Sources (old site, `frontend/`): `index.html`, `v2/style.css`, `v2/boot.js`, `v2/hudin.js`, `v2/hello.js`, `v2/timebox.js`, `v2/settings.js`, `v2/sheet.js`, `v2/morph.js`, `v2/appmode.js`, `v2/dusk.js`, `v2/perf.js`, `v2/features.js`, `v2/minimap.js`, `v2/gl/nogl.js`. Interplay read from `v2/app.js`, `v2/input.js`, `v2/logs.js`, `house-editor.js`, `v2/search.js`, `v2/place.js`, `v2/viewers.js`, `v2/wardrobe.js`, `v2/both.js`, `tools/check.mjs`. Line references are to these files.

Not here, only their contract with the shell: contents of the logs, the editor, the search, the lessons card (`.now`), the viewers, the wardrobe; camera and pointer on the map.

"Phone" = `matchMedia("(max-width: 600px)")` (timebox.js:72, sheet.js:20, place.js:16). "Calm" = `matchMedia("(prefers-reduced-motion: reduce)")`.

---

## 1. What it does (checklist)

### 1.1 Page and loading card
- [ ] `<html lang="ru">`, title `Picsart Academy · AI Office`, `robots: noindex, nofollow`, background `#16233b`, nothing of the page scrolls (`overflow: hidden` on html/body).
- [ ] The loading card is there from the first paint, before any script: three hopping dots, `Picsart Academy · AI Office`, `Загружаем офис…`, a bar. It covers everything (z 20, opaque navy).
- [ ] The bar's width is `max(4, round(100 * done / asked))%` of the pictures asked for; CSS eases it (0.25 s).
- [ ] 15 s after the page began the text becomes `Грузится дольше обычного: проверьте связь или обновите страницу` (inline script, works even when the bundle did not load; index.html:21).
- [ ] The card goes when all asked pictures are in (or failed), more than 3 frames are drawn and it stayed so for more than 250 ms; or 12 s after start whatever came (boot.js:23). It fades 0.4 s (class `done`) and is removed from the DOM 700 ms after the fade began.
- [ ] Everything that waits for "the map is up" (`?room`, `?who`, `?wardrobe`, the checks' `ready()`) looks at `#boot` being gone or having `done`.
- [ ] In the very frame the card starts to fade: the map's first moments start (scene), the buttons start to come in (`hud-in`), the first-visit card is scheduled.

### 1.2 Buttons at the bottom (`.hud`)
- [ ] Four groups in one row: floors `1 этаж` `2 этаж` `1+2`; turn `⟲ ⟳`; zoom `− ▢ +`; panels: search icon, `Сейчас`, `Логи`, `Админ`, `Управление` (link to `admin/`).
- [ ] The shown floor's button has `aria-selected="true"`; with both floors shown only `1+2` has it. Pressing the floor shown does nothing except letting go of what is looked at closely.
- [ ] `−`/`+` zoom by 1/1.5 and 1.5 round the middle of the screen above the buttons; `▢` lets go of what is looked at closely and shows the whole floor.
- [ ] First moments: the groups come one after another, each growing a little past its size (0.4 s each, 60 ms apart, starting 250 ms after the card begins to fade). Not when calm, not with `?test` (unless `?test&intro`).
- [ ] Phone: floors are a column at the left edge (1 at its foot, `1+2` on top), numbers only, 40 px round buttons without dots; the rest is one row to the right edge; `−`, `+` are not shown; search, Логи, Админ, Управление sit in a menu over the `⋯` button (search nearest to the button, Управление on top). While the editor, logs or time box is open the column folds to the shown floor's button.
- [ ] Phone: on `⋯` the colour of the open panel shows (logs orange, editor pink).

### 1.3 One panel at a time
- [ ] Time box, logs, editor, settings card: opening one shuts the open one, on any screen, also from the keyboard.
- [ ] The phone's `⋯` menu: opening it shuts the open panel and opens the menu in the same press. It shuts when one of its items is chosen, on a press anywhere else, on Escape.
- [ ] The settings card shuts on a press anywhere outside it (the press still does its own thing). Time box, logs, editor do not shut on a press outside on a computer; on a phone a tap (not a drag or pinch) on the map shuts them and does nothing else. If an item was chosen in the editor when the finger came down, the tap only lets the item go and the editor stays.
- [ ] Escape, one press: shuts the first of: menu, time box, logs, settings card. It does not shut the editor (there it only lets the chosen item go). The same press also lets go of a room/person looked at closely, or leaves "both floors", and shuts the first-visit card.
- [ ] A panel shut by Escape or its `×` with the focus inside gives the focus to its button (to `⋯` when that button is hidden in the menu). Shut by a tap beside, the focused field is blurred (the phone's keyboard goes).
- [ ] Changing floors with the editor open: it stays open, now for the other floor. Opening the editor from "both floors" goes back to one floor first.
- [ ] Phone: opening the lessons sheet shuts the time box, logs, editor.
- [ ] The lessons card is hidden while the editor is open (computer), and when open on windows 601–760 px wide while the logs or the settings are open (CSS only).

### 1.4 Panels grow out of their button
- [ ] Time box, logs, editor, settings card, search card, `⋯` menu (phone only), wardrobe: a window the size of the button widens to the panel in 280 ms; back in 190 ms. Pressed again half-way, it turns round where it is. While it goes back it cannot be pressed or read out. Text is never scaled.
- [ ] Phone: a panel chosen in the `⋯` menu grows out of its item there, and goes back into `⋯`.
- [ ] Calm: panels are there / gone at once.

### 1.5 Phone sheets
- [ ] Time box, logs, lessons card have a grip on the top edge and are pulled by it or by their head, following the finger. Logs and lessons have two heights (about half, whole screen); the time box has one.
- [ ] Pulled below the lower height by more than a quarter of it (90 px at most) or thrown down: slides away and is shut (not back into its button). Let go between: to the nearer height, or the one it was thrown towards, in 0.26 s.
- [ ] While a sheet is open the camera looks at the middle of what is left above it.
- [ ] A pull is not a tap on the head.

### 1.6 Time box
- [ ] `Сейчас` button opens it. Choosing a day or a time shows the office at that moment (Yerevan time) and the button reads like `Сб 09:46`; `Сейчас` inside goes back to the present.
- [ ] Slider 6:00–23:00 by 5 minutes; `−30 мин` / `+30 мин` step from the moment shown and may cross midnight (the day changes).
- [ ] The note says the rooms with lessons at that moment on the floor shown; it follows a change of floor or schedule within 1.5 s.

### 1.7 Settings
- [ ] A round gear button top left; the card lists `Качество картинки` (its value under it) and `Мой персонаж` (full name or `Добавить себя`).
- [ ] The quality page has a back arrow; going there moves the focus to the arrow, coming back moves it to the row left.
- [ ] A choice applies at once, without a page reload (new), is kept in the browser, and survives from the old site.
- [ ] `Мой персонаж` shuts the card and opens the wardrobe, which grows out of the gear button.

### 1.8 First-visit card
- [ ] Only on a computer with a mouse, window wider than 600 px, never seen before, not with `?test`. Slides in from the left 3.2 s after the map opened, stays 25 s, waits while the pointer is on it (then 12.5 s more after it leaves). Shut by `Понятно`, `×`, Escape, or by opening the time box, logs or editor. Kept as seen. `?hello` always shows it (after 0.3 s).
- [ ] It stands above the small map when that is shown, and above the buttons on windows ≤ 1420 px.

### 1.9 App on the home screen
- [ ] Icons, manifest, theme colour in the head; manifest shortcuts open `?open=lessons`, `?open=search`, `?open=floor2`; the word `open` then leaves the address.
- [ ] On a phone with `navigator.share` "link" buttons share; elsewhere they copy.

### 1.10 Other
- [ ] `?perf` shows the frame counter. The panels are dark glass at any hour (`html.night`).
- [ ] The small map shows only while part of the floor is off the screen; press or drag on it moves the camera.
- [ ] Without WebGL 2 the page says so.

---

## 2. Data and formulas

### 2.1 Markup

#### Loading card (index.html:13–21), stays static HTML
```html
<div class="boot" id="boot" role="status">
  <div class="boot-card">
    <div class="boot-dots" aria-hidden="true"><i></i><i></i><i></i></div>
    <b>Picsart Academy · AI Office</b>
    <span id="boot-text">Загружаем офис…</span>
    <div class="boot-bar" aria-hidden="true"><i id="boot-bar"></i></div>
  </div>
</div>
```

#### Map canvas (index.html:12)
`<canvas id="map" aria-label="Этаж Академии в 2.5D: тяните мышью, колесо — масштаб, Q и E — поворот">`. Used by CSS (`#map`, `#map.drag`), viewers.js:210 (`e.target.id === "map"`), checks.

#### Buttons (index.html:22–48). Exact attributes, in this order
| element | attributes | content |
|---|---|---|
| `div.hud` | | |
| `div.group.floors` | `role="tablist" aria-label="Этажи"` | |
| button | `data-floor="1" aria-selected aria-label="1 этаж"` | `1<span class="word"> этаж</span>` |
| button | `data-floor="2" aria-selected aria-label="2 этаж"` | `2<span class="word"> этаж</span>` |
| button | `data-floor="both" aria-selected aria-label="Оба этажа" title="Оба этажа сразу (3)"` | `1+2` |
| `div.group.icons` | | |
| button | `data-act="left" title="Повернуть влево (Q)" aria-label="Повернуть влево"` | `⟲` |
| button | `data-act="right" title="Повернуть вправо (E)" aria-label="Повернуть вправо"` | `⟳` |
| `div.group.icons` | | |
| button.wide | `data-act="out" aria-label="Отдалить"` | `−` (U+2212) |
| button | `data-act="fit" title="Весь этаж" aria-label="Весь этаж"` | `▢` |
| button.wide | `data-act="in" aria-label="Приблизить"` | `+` |
| `div.group.panels` | | |
| button | `data-act="search" title="Поиск: комната или человек (Ctrl K)" aria-label="Поиск"` | `<svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg>` |
| button.dot | `data-act="time" id="time-btn" aria-expanded aria-controls="timebox" title="Выбрать день и время: кто на каких занятиях"` | `Сейчас` / `Сб 09:46` |
| button.more-btn | `id="more-btn" aria-expanded aria-controls="more-menu" aria-label="Ещё: логи, админ, управление"` | `⋯` |
| `div.more#more-menu` (`.open`) | | |
| button.dot.m-only | `data-act="search"` | `Поиск` |
| button.dot | `data-act="logs" id="logs-btn" aria-expanded aria-controls="logs" title="Логи: занятость комнат, расписание дня, кто куда вышел и вошёл"` | `Логи` |
| button.dot | `data-act="admin" aria-expanded title="Админ-панель: редактор карты"` | `Админ` |
| a.dot | `href="admin/" title="Люди, курсы, посещаемость, аккаунты"` | `Управление` |

All buttons `type="button"`. `aria-expanded` on logs and admin buttons is set by JS (`setButton`, logs.js:371, house-editor.js:470): initial `"false"`.

#### Time box (index.html:49–57)
```html
<section class="timebox sheet" id="timebox" aria-label="День и время" hidden>
  <div class="sh-grip sh-handle" aria-hidden="true"></div>              <!-- added by sheet.js:64 -->
  <div class="tb-head sh-handle"><b>День и время</b><button type="button" class="tb-close" aria-label="Закрыть">×</button></div>
  <label class="tb-row"><span>День</span><input type="date" id="tb-date"></label>
  <label class="tb-row"><span>Время</span><output id="tb-time">12:00</output></label>
  <input type="range" id="tb-slider" min="360" max="1380" step="5" value="720" aria-label="Время суток">
  <div class="tb-ticks" aria-hidden="true"><span>6:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
  <p class="tb-note" id="tb-note"></p>
  <div class="tb-actions"><button type="button" class="tb-step" data-step="-30">−30 мин</button><button type="button" class="tb-step" data-step="30">+30 мин</button><button type="button" class="tb-now">Сейчас</button></div>
</section>
```

#### Tip (index.html:58)
`<div class="tip" hidden>` with `<b>name</b><span>text</span>`, `--dot` on the element. Contents: the pointer area.

#### Settings (settings.js:17–157)
```html
<button type="button" class="settings-btn" id="settings-btn" title="Настройки" aria-label="Настройки" aria-expanded="false" aria-controls="settings"><svg …gear, settings.js:26…></button>
<section class="settings" id="settings" aria-label="Настройки" hidden>
  <div class="st-page" data-page="list">
    <b class="st-head">Настройки</b>
    <div class="st-list">
      <button type="button" class="st-row" data-open="quality"><span>Качество картинки</span><small>Авто</small><svg …></button>
      <button type="button" class="st-row" data-open="me"><span>Мой персонаж</span><small>Добавить себя</small><svg …></button>
    </div>
  </div>
  <div class="st-page" data-page="quality" hidden>
    <div class="st-top"><button type="button" class="st-back" aria-label="Назад к настройкам"><svg …></button><b class="st-head">Качество картинки</b></div>
    <div class="st-list" role="radiogroup" aria-label="Качество картинки">
      <button type="button" data-quality="auto" role="radio" aria-checked="true"><span>Авто</span><small>…</small></button> …
    </div>
    <p class="st-note">…</p>
  </div>
</section>
```
Arrow icons: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` with path `m12 4.5-5.5 5.5 5.5 5.5` (back), `m8 4.5 5.5 5.5L8 15.5` (on). The gear path: copy settings.js:26 as it is.

#### First-visit card (hello.js:48–84)
```html
<section class="hello" role="status" aria-label="Как управлять картой">
  <div class="hl-head"><b>Как управлять картой</b><button type="button" class="hl-x" aria-label="Закрыть">×</button></div>
  <ul><li><span class="hl-keys"><kbd>Мышь</kbd></span><span>тяни, чтобы двигать карту</span></li> … </ul>
  <p class="hl-foot">Наведи на человечка — узнаешь, кто это. Кнопка «Сейчас» покажет уроки в любой день и час.</p>
  <button type="button" class="hl-ok">Понятно</button>
</section>
```
Rows (keys → text), in order: `Мышь` → `тяни, чтобы двигать карту`; `Колесо` → `приблизить и отдалить`; `Q` `E` → `повернуть здание`; `1` `2` → `этаж`; `3` → `оба этажа сразу`; `F` → `весь этаж`; `Ctrl` `K` → `поиск`. (The old light version dropped the Q/E and 3 rows; not needed now.)

#### WebGL notice (nogl.js), text must change (see 5, Q2)
Old: `.hello` card, `aria-label`/title `WebGL недоступен`, text `В этом браузере не работает WebGL, поэтому открыта прежняя версия карты.`, `Понятно`; stays 15 s, slides in after 600 ms. There is no former version any more.

#### Small map (minimap.js:21–25)
`<canvas class="minimap" role="img" aria-label="Мини-карта этажа: нажмите, чтобы перейти туда">`, class `on` while shown.

#### Frame counter (perf.js:16–18)
`<div class="perf" aria-hidden="true">`, text only (`white-space: pre`).

### 2.2 Order in the body (stacking of equal z-index, and Tab order)
Old order: `#map`, `#boot`, `.hud`, `#timebox`, `.tip`, `.house-admin` ×2, `.minimap`, `.search`, `.logs`, snow canvas, `.nw-shade`, `.now`, `.viewer-dots`, `.viewers`, `#wardrobe`, `#settings-btn`, `#settings`, `.perf`, later `.hello`. Keep it.

| z | what |
|---|---|
| auto | map canvas |
| 2 | `.viewer-dots` (and the old snow canvas) |
| 3 | `.hud` (4 on a phone), `.now` (6 open on a phone), `.settings-btn`, `.viewers`, `.minimap` |
| 4 | `.tip`, `.house-admin`, `.logs`, `.timebox`, `.settings`, `.hello` |
| 5 | `.nw-shade` |
| 6 | `.perf`, phone's open `.now` |
| 7 | `.search` |
| 8 | `.wardrobe` (in the top layer while modal; 8 is for its way back into the button) |
| 20 | `.boot` |

### 2.3 Storage keys
| key | where | values | read / written |
|---|---|---|---|
| `office-v2-quality` | local | `high`, `low`, absent = auto (new: also `medium`) | features.js:120, :140 |
| `office-v2-light` | local | ms timestamp "found slow", honoured 7 days | features.js:131, :148 |
| `office-v2-hello` | local | `1` = seen (written when it is shut, not when shown) | hello.js:10 |
| `office-v2-floor` | local | `1` / `2` | app.js:478, both.js:83 (scene/app) |
| `office-now-open` | local | `1` / `0` | place.js (lessons card) |
| `office-viewers-eye` | local | `1` / `0` | viewers.js |
| `office-v2-me` | local | JSON `{first,last,wear}` | me.js |
| `office-backend` | local | URL | config.js |
| `office-v2-floor1-items-r1`, `office-v2-floor2-items-r1` | local | editor items; the map's editor is `temporary`: never written, never read | app.js:156, house-editor.js:40 |
| `office-v2-nogl` | session | `1` | gl.js:106; dropped |

Every storage access is in try/catch (blocked storage: works, not kept).

### 2.4 Address parameters
| parameter | meaning | new |
|---|---|---|
| `?lq`, `?lq=1` / `?lq=0` / `?lq=auto` | light / full / by itself, this visit | low / high / auto for this visit |
| `?test` | checks: `__office` global, no first moments, no hello, full version | same; quality high |
| `?intro` | with `?test`: first moments on | same (scene, hud-in) |
| `?hello` | first-visit card shown | same |
| `?perf` | frame counter | same |
| `?open=lessons\|search\|floor2` | way in from the icon; removed from the address by `replaceState` before anything opens | same |
| `?room=`, `?who=` | link to a place (place.js) | lessons area |
| `?wardrobe` | wardrobe open, a history step | wardrobe area |
| `?wear=`, `?snow=0\|1`, `?backend=` | dress all / snow / service | others |
| `?old`, `?gl` | renderers | ignored |

`/lq` is redirected to `/?lq` by vercel.json, netlify.toml, serve.json. Keep.

### 2.5 Panel animation (morph.js)
```
IN  = 280 ms cubic-bezier(0.2, 0.8, 0.2, 1)    OUT = 190 ms cubic-bezier(0.4, 0, 0.8, 0.4)    ROOM = 48 px
b = button rect, p = pane rect
w = min(b.width, p.width), h = min(b.height, p.height)
x = clamp(b.left - p.left, 0, p.width - w), y = clamp(b.top - p.top, 0, p.height - h)
small = translate (b.left - p.left - x) px (b.top - p.top - y) px;
        clip-path inset(y  p.width-x-w  p.height-y-h  x  round min(radius(button), h/2))
whole = translate 0 0; clip-path inset(-48px ×4 round radius(pane)+48px)
```
(`radius` = computed `borderTopLeftRadius`; the pane's rect is taken with its CSS transform, `translate` is a separate property and adds to it: the time box's `translateX(-50%)` stays.) `pane.animate([small, whole], IN fill both)`, back `[whole, small]` OUT. Each child of the pane: in `opacity 0, 0 @0.3, 1`; out `1, 0 @0.5, 0`, same timing. When the pane is not the holder (search): the holder's `backgroundColor` from `rgb(0 0 0 / 0)` to its computed colour and back. `pane.style.animation = "none"` while playing and until shut (its own CSS entrance `pop`/`pop-up`/`more-in` must not run as well), `""` once gone.

Shut: the holder keeps the `display` it had when opened by an inline style, and `inert = true`, till the way back has ended. Not played (gone at once): calm, button without client rects, zero-size pane, `when()` false.

### 2.6 Sheets (sheet.js), exact rules
Constants: settle 260 ms (timer 280), thrown = 0.5 px/ms, start of a pull 6 px, last 6 pointer samples, speed over the last < 120 ms.

- `gap` = computed `bottom` of the panel in px (66 for logs/time box, 0 for lessons).
- `heights()`: clear inline height/max-height/transform and classes `pull`,`settle`; without `.full` `half = offsetHeight`; if tall, with `.full` `top = offsetHeight`; restore `.full`; if `top - half < 24` then `top = half`.
- Show `p` px from the foot: `maxHeight: none; height: max(p, half)px; transform: p < half ? translateY(half - p) : ""`.
- Pointer down on the grip or a head: only on a phone and open, one pointer, main button for a mouse, not on a `button, a, input, select` inside the handle (the handle itself may be a button: the lessons head), not while an animation of the panel runs (unless it is our own settle: then it is caught where it is).
- Pull starts at 6 px: `h = innerHeight - gap - rect.top` measured, `y` reset to the pointer there, pointer capture, class `pull`.
- While pulled: `p = h - (y_now - y)`; above `top`: `top + (p - top) * 0.2`; not below `-gap`.
- Let go, `v` px/ms down:
```
v >  0.5 → p > half + 24 ? half : 0
v < -0.5 → p > half ? top : half
p < half - min(90, half * 0.25) → 0
else → p > (half + top) / 2 ? top : half
```
- To a height: class `settle` (CSS transition of height and transform, 0.26 s), show it (away: `-gap - 24`), after 280 ms: away → mark "flung", shut, `full = false`; else `full = to > half`; clear inline styles; tell the cover. Calm: at once.
- The click after a pull is stopped in the capture phase (`stopImmediatePropagation`, `preventDefault`), flag cleared by `setTimeout 0`.
- Opened/shut or the phone width crossed: `full = false`, inline styles cleared, cover told; on opening the "opened" listeners run.
- Cover of a sheet: shut → none; open and not full → `min(innerHeight * 0.62, offsetHeight + gap)`; at full height it stays what it was. Told: the maximum over all sheets, 0 if none. Also told by a ResizeObserver when neither pulled nor settling.
- `lower()`: from full to the lower height (animated), used when the camera is taken to a room.

The camera half: `HUD = max(76, cover)` for the tip, the room card, the zoom middle, the small map's frame (app.js:115); the camera's own lift is `cover / 2` (camera.js:155).

### 2.7 Time (timebox.js:20–53, schedule-data.js)
`DAY_RU = Вс Пн Вт Ср Чт Пт Сб` by `Sun…Sat`. `atMoment(day, min) = new Date(`${day}T${hhmm(min)}:00+04:00`)` (Yerevan is UTC+4 all year).

- pick(day, minutes): ignored without a day or a finite number; minutes clamped 0–1439; `setMoment(atMoment(...))`; slider shows clamp(minutes, 360, 1380).
- slider: `pick(date.value || today, slider)`; date: `pick(date.value, slider)` (so the time comes from the slider, not from a picked 23:30); steps: `t = (moment ?? now) + step minutes → pick(dayOf(t), minutesOf(t))`; `Сейчас`: moment null, date today, slider now.
- On opening: date and slider from `moment ?? now`. Every 1.5 s while open the time and the note are looked at anew.
- `tb-time` = `hhmm(minutes)`. Button = moment ? `${DAY_RU} ${hhmm}` : `Сейчас`.
- Note: no schedule yet → `Расписание ещё загружается…`; lessons on the floor shown → `В это время идут занятия в комнатах: ${names.join(", ")}.` (names in the order of the live map); none → `В это время на этом этаже занятий нет.`

### 2.8 First moments of the buttons (hudin.js)
`--hud-at: 250ms` on `.hud`, class `hud-in`; CSS delays `+0/60/120/180 ms`, `hud-pop 0.4s cubic-bezier(0.3, 1.55, 0.5, 1) both` from `opacity 0; translateY(22px) scale(0.6)`. The class goes on the last group's `animationend` or after 4500 ms.

### 2.9 First-visit card (hello.js)
Delay of `on`: 3200 ms, `?hello` 300 ms. `STAY` 25000 ms counted from its making (not from the slide). `pointerenter` stops the timer; `pointerleave` starts 12500 ms. Shut: `on` off, seen kept, removed on `transitionend` or after 600 ms. CSS: from `translateX(calc(-100% - 24px))`, 0.45 s; `bottom` by `--hl-b`: 16, on windows ≤1420 px 80; with `.minimap.on` 152 at any width over 1240 px, 216 at ≤1240 px (style.css:2644–2657, the `:has` rules win by specificity).

### 2.10 Quality, old rule (features.js, app.js:414–429)
Level = address, else saved choice, else light if (`office-v2-light` younger than 7 days, or `deviceMemory <= 2`, or `hardwareConcurrency <= 2`), else full. The full version by itself goes to light when two runs of 60 frames in a row have a median over 30 ms; not counted: the first 3.5 s after the card, hidden page or gap > 250 ms, editor open, camera turning, both floors. Any change reloaded the page; choosing `high` also removed `office-v2-light`.

Texts: `Авто` / `Сайт сам выбирает по скорости устройства`; `Высокое` / `Полная карта: повороты, анимации, снег`; `Низкое` / `Облегчённая карта для слабых устройств`; note `Сейчас показана полная карта.` / `Сейчас показана облегчённая карта.`

Texts of the plate `?perf`: `${fps} кадров/с`, `кадр ${median} мс, худший ${max} мс`, `${низкое|высокое} качество (${авто|выбрано})`, `холст ${w}×${h}, экран ×${dpr}`; over the last 1000 ms, redrawn every 250 ms, started anew when the page is shown again.

### 2.11 Small map (minimap.js)
Pose in the old camera space (px at zoom 1): `v = [x - W/2/z, y - H/2/z, x + W/2/z, y + (H/2 - HUD)/z]`. Whole floor on the screen when `v` holds the floor's box `bb` within 4 px: hidden. Both floors: hidden. Fit: `s = min((cw - 16)/(bb.w), (ch - 16)/(bb.h))`, centred. Rooms with `w,d > 0`: polygon filled with the room's tint (first 7 characters, `#cfd6e3` without) at 0.9; outline `rgba(22,35,59,.55)` 0.7 px, with a lesson `#4ade80` 1.6 px. The screen's frame clipped to 1 px inside: fill `rgba(255,255,255,.16)`, white stroke 1.6 px. Drawn anew only when the rounded frame, the floor, the turn, the size or the live rooms change. Press/drag: camera stops, its middle goes to the point under the pointer, clamped to the floor. CSS size 204×120 (phone 148×88).

### 2.12 Head tags of the app (appmode.js:29–38)
Icons `icons/icon-192.png` (png 192), `icons/icon.svg`, apple `icons/apple-touch-icon.png`; `manifest.json`; `theme-color #16233b`; `mobile-web-app-capable yes`; `apple-mobile-web-app-capable yes`; `apple-mobile-web-app-title AI Office`. The empty `data:,` icon is removed. `?open`: 1200 ms after start, then every 300 ms until the map is ready: lessons = open the lessons card if folded; search = open the search; floor2 = press floor 2 if not shown.

`canShare = matchMedia("(hover: none) and (pointer: coarse)") && typeof navigator.share === "function"`.

---

## 3. In the new architecture

### 3.1 `new/index.html`
```html
<!doctype html>
<html lang="ru" class="night">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Picsart Academy · AI Office</title>
<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">
<link rel="icon" type="image/svg+xml" href="/icons/icon.svg">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#16233b">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="AI Office">
<meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="/src/ui/style.css">
</head>
<body>
<div id="root"></div>
<div class="boot" id="boot" …as 2.1…></div>
<script>…the 15 s script, as it is…</script>
<script type="module" src="/src/app/main.tsx"></script>
<!-- Vercel Web Analytics, both scripts as they are -->
</body>
</html>
```
`night` is static: dusk.js and the flag `nightGlass` go. The stylesheet stays a `<link>` (never imported from JS), so the card is styled before scripts and in dev. The buttons and the time box leave the HTML: they were under the opaque card anyway.

The R3F canvas gets the old name: `<Canvas>` inside `<div class="map-root">` (new CSS: `position: fixed; inset: 0`), in `onCreated`: `gl.domElement.id = "map"`, `aria-label` as 2.1. One canvas, no `#map-gl`.

### 3.2 Quality (view/, no React)

`config/features.ts` becomes a constant table without address, storage or `LQ`; `quality`, `setQuality`, `goLight`, `lightByItself`, `NOT_IN_OLD` leave it.

```ts
// view/quality.ts
export type QualityLevel = "high" | "medium" | "low";
export type QualityMode = "auto" | QualityLevel;
export const isQualityMode: (v: unknown) => v is QualityMode;

/** office-v2-quality: absent or unknown = auto. "high" and "low" of the old site mean the same here. */
export function savedMode(): QualityMode;
/** auto removes the key, as the old site did. */
export function saveMode(m: QualityMode): void;
/** What the address asks for this visit. ?lq=auto → auto; ?lq=0 → high; ?lq… → low; ?test → high; else null */
export function askedMode(q: URLSearchParams): QualityMode | null;
/** Where Auto starts: low if found slow within 7 days or deviceMemory <= 2 or hardwareConcurrency <= 2;
 *  medium if (pointer: coarse); else high. */
export function autoStart(now?: number): QualityLevel;
export function rememberSlow(): void;   // office-v2-light = Date.now()
export function forgetSlow(): void;
```
Order in `askedMode`: `lq` first, then `test` (`?test&lq` is low, as before).

Store fields and actions:
```ts
qualityMode: QualityMode;          // the saved choice, what the card marks
qualityAsked: QualityMode | null;  // the address, this visit
quality: QualityLevel;             // what is drawn now
```
`quality` at start = `m === "auto" ? autoStart() : m`, `m = asked ?? saved`. Auto may act only when `(qualityAsked ?? qualityMode) === "auto"`.

- `setQualityMode(m)`: nothing if `m === qualityMode && qualityAsked === null`. Else save; `high` → `forgetSlow()`; delete `lq` from the address with `history.replaceState`; `qualityAsked = null`; `quality = m === "auto" ? (current level) : m`. No reload, the card stays open.
- `setAutoQuality(l)` (only the scene's meter): ignored when not in auto; reaching `low` → `rememberSlow()`, leaving `low` upwards → `forgetSlow()`.

Migration of saved choices: `high` → Высокое, `low` → Низкое, nothing → Авто. No one's choice changes; a rollback to the old site reads `medium` as auto.

Auto rule itself: `ai-brain-town/src/scene/quality/auto.ts` + `FrameMeter.tsx` (scene). It must break its count (`autoBreak`) in the old rule's exceptions: until 3500 ms after the card began to fade, editor open, camera turning, both floors.

Choices in the card (order `auto, high, medium, low`), texts of 2.10, `Среднее` needs one new line (Q2). Note: low → `Сейчас показана облегчённая карта.`, else `Сейчас показана полная карта.`

What the levels switch off is the scene's table. For the UI: nothing. Morph, sheets, viewers, app mode, both floors, twist, rubber edge stay at every level (the old light version dropped them because the page was another one). One UI saving at low, see 4.12.

### 3.3 Store and commands (view/)

Replace `admin: boolean` of the present `view/store.ts` by one field, so "one at a time" cannot be broken:
```ts
export type Panel = "time" | "logs" | "admin" | "settings" | "more";
panel: Panel | null;
lessons: boolean;       // lessons card open (office-now-open; false at start on a phone)
search: boolean;
wardrobe: boolean;
boot: "on" | "fading" | "gone";
tip: Tip | null;
covered: number;        // px, from commands.cover
nogl: "none" | "lost" | null;
```
`adminOpen = (s) => s.panel === "admin"` for scene and pointer code. Old field `ready` = `boot !== "on"`.

Commands used by the shell: `setFloor(n)`, `showBoth(on?)`, `endBoth()`, `turn(±1)`, `zoom(by)`, `fit()`, `letGo()`, `setMoment(d)`, `cover(px)`, `reveal()`. Provided by the shell: `tapBeside(hadSelected): boolean`, `toggleAdmin(on?)`.

Loading (new, view/loading.ts): plain mutable counters, no store:
```ts
export const loading = { asked: 0, done: 0, frames: 0 };
/** counts one thing the first frame needs: a picture, a font, compiled shaders. Failure counts as done. */
export function counted<T>(p: Promise<T>): Promise<T>;
```
The scene adds to `frames` once per drawn frame while `boot === "on"`.

Camera pose for the small map (view/pose.ts, written by the scene each frame): `{ x, y, z, a, W, H, bb: [x0,y0,x1,y1], n: FloorNo, version }`, in the units of 2.11; `version` grows on any change.

### 3.4 Files (ui/)

| file | what |
|---|---|
| `ui/Shell.tsx` | everything in the order of 2.2, owns window listeners |
| `ui/Hud.tsx` | buttons, `MoreMenu` inside it |
| `ui/TimeBox.tsx`, `ui/Tip.tsx`, `ui/Minimap.tsx`, `ui/Settings.tsx`, `ui/Hello.tsx`, `ui/NoWebGl.tsx`, `ui/Perf.tsx` | one panel each |
| `ui/boot.ts` | the static card's life (plain DOM) |
| `ui/panels.ts` | open/shut rules, focus return |
| `ui/dom/morph.ts`, `ui/dom/sheet.ts` | ported mechanics, plain DOM, no React |
| `ui/hooks/useMorph.ts`, `useSheet.ts`, `useMedia.ts` | thin hooks |
| `ui/openAsked.ts`, `ui/share.ts` | `?open`, `canShare` |
| `ui/style.css` | one file, as it is |

No draw calls: DOM only. Minimap: one 2D canvas.

#### ui/boot.ts
```ts
/** Watches view/loading from its own requestAnimationFrame until the card goes. Returns a stop. */
export function watchBoot(onOpen: () => void): () => void;
```
Rule of 1.1 with `loading.frames > 3`; start = `performance.now()` when the module runs. Bar width written to `#boot-bar` directly. At the end: `boot: "fading"`, class `done`, `onOpen()` = `commands.reveal()` + hud-in; after 700 ms `el.remove()`, `boot: "gone"`. No `#boot` in the page: open at once.

#### ui/panels.ts
```ts
export function panelRef(p: Panel): (el: HTMLElement | null) => void;   // each panel registers its element
export function buttonOf(p: Panel): HTMLElement | null;                 // the visible one; logs/admin hidden in the menu → #more-btn
export function openPanel(p: Panel): void;                              // admin: commands.endBoth() first
export function togglePanel(p: Panel): void;
export function shutPanel(why: "close" | "beside" | "swap"): void;
export function provideTapBeside(): void;
```
`shutPanel`: `inside = element.contains(document.activeElement)` read before the change; `"beside"` and inside → `activeElement.blur()`; then `flushSync(() => setOffice({ panel: null }))`; `"close"` and inside → `buttonOf(p)?.focus()`. "Visible" = `getClientRects().length > 0`.

`tapBeside(hadSelected)`: not a phone → false; `panel` is time/logs/admin and not `hadSelected` → `shutPanel("beside")`, true; the lessons sheet open → shut it, true; false.

Window listeners (Shell, one each):
- `keydown`: Escape, not `defaultPrevented`, panel set and not `admin` → `shutPanel("close")`. The map's own Escape (let go, leave both) is another listener and runs too.
- `pointerdown`: panel `more` and target outside menu and `#more-btn` → shut; panel `settings` and target outside card and gear → shut. Nothing prevented.
- Ctrl/⌘+K is the search's (capture phase, `preventDefault` always; nothing happens while the editor is open). Opening the search shuts `more` and `settings`.

Editor on a change of floor: `panel` stays `admin`; the editor component is keyed by floor.

#### ui/hooks/useMorph.ts
```ts
export interface MorphHow {
  from(): Element | null | undefined;      // buttonOf(panel); the search: the visible search button, else #more-btn
  pane?: RefObject<HTMLElement | null>;    // search: .sr-card
  when?(): boolean;                        // the menu: phone only
  gone?(): void;                           // the way back has ended: heavy contents may be unmounted
}
export function useMorph(holder: RefObject<HTMLElement | null>, open: boolean, how: MorphHow): void;
```
Core `createMorph(holder, open, how) → { set(open: boolean): void; dispose(): void }`, the logic of morph.js:29–112 with `set` in place of the MutationObserver, called from a layout effect on `[open]`. Order inside `set(now)`:
1. same as wanted → nothing;
2. `!now` and `holder.dataset.flung` → delete the mark; a running animation ends, else gone at once;
3. running → `stay(!now)`, `reverse()` every animation;
4. now → remember the computed `display`, play in; else `stay(true)`, play back, not played → gone.
`dispose` cancels animations.

Holders stay mounted and use the `hidden` attribute (`.more`: class `open`; wardrobe: `showModal()`/`close()` in a layout effect declared before `useMorph`).

#### ui/hooks/useSheet.ts
```ts
export interface SheetHow {
  open: boolean;
  shut(): void;                                  // it has slid away
  handles: RefObject<HTMLElement | null>[];      // the grip and the head
  tall?: boolean;
  onFull?(full: boolean): void;                  // lessons card: its shade
}
export interface SheetHandle { readonly full: boolean; lower(): void }
export function useSheet(el: RefObject<HTMLElement | null>, how: SheetHow): RefObject<SheetHandle | null>;
```
Core `createSheet(el, how)`, logic and numbers of 2.6, native listeners on the handles. JSX writes the classes `sheet`, `sh-grip`, `sh-handle` and the grip as the first child. `cover` → `commands.cover(max)`.

| panel | handles | tall | shut |
|---|---|---|---|
| time box | `.sh-grip`, `.tb-head` | no | `shutPanel("swap")` |
| logs | `.sh-grip`, `.lg-head` | yes | same |
| lessons | `.sh-grip`, `.nw-head` | yes | lessons false |

Lessons card opening on a phone calls `shutPanel("beside")` first when `panel` is time/logs/admin.

#### Components
```tsx
export function Hud(): JSX.Element       // useOffice: floor, both, panel, moment
export function TimeBox(): JSX.Element   // panel === "time", moment, schedule, floor, lessonsAt; commands.setMoment
export function Tip(): JSX.Element       // tip
export function Settings(): JSX.Element  // panel, qualityMode, quality, own profile; local state: page
export function Hello(): JSX.Element | null
export function NoWebGl(): JSX.Element | null
export function Minimap(): JSX.Element
export function Perf(): JSX.Element | null
```
- Hud clicks: `data-floor` → `letGo()`; both → `showBoth()`; else `setFloor(n)` if `both || n !== floor` (`setFloor` from both leaves to that floor). `fit` → `letGo()`, `fit()`. `left/right` → `turn(∓1)`: left −1, right +1. `out/in` → `zoom(1/1.5)`, `zoom(1.5)`. `time/logs/admin` → `togglePanel`. `search` → toggle the search. Any `button, a` inside `#more-menu` → shut the menu after its own action. `hud-in` is a class put by `watchBoot`'s `onOpen`, not React state.
- TimeBox: date and slider uncontrolled (`defaultValue`, refs), written from an effect on `[open, moment]`; `onInput` for the slider, native `change` for the date. A 1.5 s interval only while open.
- Tip placing in a layout effect: `left = max(4, min(x + 14, W - w - 6))`, `top = y + 14 + h > H - max(76, covered) ? max(4, y - h - 10) : y + 14` (input.js:57). The class `pop` for a tapped person: removed, reflow, added, gone after 450 ms (taphop.js).
- Settings: `Мой персонаж` → `flushSync(panel null)`, focus the gear, then `wardrobe: true`: the dialog gives the focus back to the gear when it shuts. Opening the card always starts at the list and does not move the focus.
- Hello: mounts when `boot` becomes `fading` and the conditions of 1.8 hold; leaves when `panel` becomes time/logs/admin, on Escape, by its buttons, by time.
- Perf: only with `?perf`; third line `${высокое|среднее|низкое} качество (${mode auto ? "авто" : "выбрано"})`, mode = `qualityAsked ?? qualityMode`; `#map` sizes. Useful addition: calls, triangles, CPU/GPU ms from a `view/frameStats.ts` the meter writes.
- NoWebGl: `getContext("webgl2")` tried before the scene mounts. None: the loading card stays with title `WebGL недоступен`, new text (Q2), no bar and dots; the scene is not mounted. Context lost: wait 5 s for it to come back, 5 s more each time they run out while the page is hidden (gl.js:95, :157–162), then the same card.

`ui/openAsked.ts`: reads and removes `open` at start; acts once `boot !== "on"` and 1200 ms have passed since start (the old one could open the search under the loading card).

### 3.5 style.css
Copy as it is, one file (the cascade depends on the order: base, phone, then the dark glass at the end). Dead in the new site, to delete: `.floor-picture/.floor-walkers/.floor-light` (2568–2589), `.nw-grip` (1384–1388, 1416–1424). To add: `.map-root`, the low-quality rule (4.12). Breakpoints: 380, 600, 601–760, 1240, 1420; wardrobe also 560/760 portrait and height 520.

Contract of other panels with the CSS: `.house-admin`, `.logs`, `.timebox`, `.settings` must have `hidden` when shut (`body:has(…:not([hidden]))` at 263, 1094, 1100); `.minimap.on` moves the first-visit card (2644, 2654); `.now.open`, `.now.quiet`, `.now.full` as before.

---

## 4. Traps

1. **`className` and imperative classes.** React overwrites the whole `class` when its string changes. `pull`, `settle`, `on` (minimap), `hud-in`, `pop` are put by hand; `sheet`, `sh-handle`, `open`, `quiet`, `hidden` by JSX. `full` is put by hand at once and mirrored to state by `onFull`, so React's string holds it too. Do not put `style.height/transform/display/animation` or `inert` on these elements from JSX.
2. **A sheet that slid away** clears its inline transform in the same step it is shut. If React hides it a tick later it flashes back: `flushSync` round `shut()`.
3. **`flung`**: the old class was removed by `setTimeout 0`; React may commit after that. Use the mark `dataset.flung`, consumed by morph.
4. **Menu before panels.** A panel chosen in the phone's menu measures its button in its layout effect. The menu's effect must have run before (it keeps the menu displayed for its way back), else the button has no rect and the panel grows from `⋯`. React runs layout effects in tree order: `Hud` stands before every panel in `Shell`. Keep it so, one commit for both changes.
5. **Unmounting shut panels** kills the way back. Unmount contents only from `gone`.
6. **Focus**: whether the focus is inside must be read before the panel is hidden; focus the button after the commit.
7. **Setting inputs from checks**: old checks do `el.value = v; dispatchEvent(new Event("input", { bubbles: true }))`. React's `onChange` ignores that (its value tracker has seen `v`). Use uncontrolled inputs with `onInput`. An event without `bubbles` never reaches React (old search check, check.mjs:607).
8. **Date field**: a controlled `type="date"` loses what is half typed (its value is `""` meanwhile). Uncontrolled, `""` ignored.
9. **Escape does several things** in one press by separate listeners; nobody may call `preventDefault` in passing except the editor (capture phase, only when an item is chosen) and the search field (`stopPropagation`). The wardrobe dialog stops all `keydown` at itself.
10. **StrictMode** runs effects twice: timers of Hello, observers, `watchBoot`, `openAsked` need clean-ups; "seen" is written only when shut.
11. **Constants read once.** The old modules read `LQ`/`FEATURES` at import. Quality now changes while the page runs: read it from the store at use, never at module level.
12. **Blurred glass over a moving canvas.** About eight panes have `backdrop-filter: blur(10–14px)`; over a WebGL canvas that changes every frame the browser blurs again every frame. Proposed for low only: `html[data-quality="low"] :is(.group, .tip, .now, .settings-btn, .settings, .viewers, .more, .sr-card, .house-admin, .logs, .timebox) { backdrop-filter: none; background: rgb(18 26 46 / 0.94) }`. Not measured.
13. **Per frame**: the old small map built strings every frame for its key. Compare `pose.version` and numbers instead. `Perf` sorts an array 4 times a second, only with `?perf`. Nothing else of the shell runs per frame; the tip updates on pointer moves and at most every 120 ms for a walking person.
14. **Parity tool** switches CSS animations off: `animationend` never comes, the 4500 ms fallback of `hud-in` is needed. Web Animations of morph still run.
15. **Hacks not to port**: panels opened by `.click()` on other panels' buttons (settings.js:126), MutationObservers on `hidden`/`class`, `location.replace` on a quality change, `lightHud()` hiding the turn buttons, two `.house-admin` elements, place.js:189–226 (sheet without heights), the `false` branches of `panelMorph`, `sheets`, `hudIn`, `nightGlass`, `appMode`, `rubberEdge`, `twist`.
16. **Public files are not hashed by Vite** (`icons/`, `manifest.json`, `piecesV2/`), while vercel.json serves `piecesV2` as immutable for a year and the old site relied on stamped addresses. Whoever loads pictures needs a version in the address, or the header must change.

---

## 5. Open questions

- **Q1. Escape and the editor.** Escape never shuts the editor, even with nothing chosen. Recommendation: keep.
- **Q2. New texts, need the owner's word.** `Среднее`: `Та же карта, тени и свечение проще`. No WebGL 2: `В этом браузере не работает WebGL 2, поэтому карта не откроется. Обновите браузер или включите аппаратное ускорение.` Lost and not given back: `Видеокарта перестала отвечать. Обновите страницу.` Everything else stays word for word.
- **Q3. "Found slow" mark of the old site.** It judged another renderer. Recommendation: honour it as Auto's start; Auto rises again by itself.
- **Q4. Font.** The old page names `"Golos Text"` first for labels on the canvas but never loads it, so both labels and panels show in Inter/Segoe UI. With `@fontsource/golos-text` in the bundle the canvas labels would change. Recommendation: panels keep `Inter, "Segoe UI"`; the labels' area decides on Golos and waits for it (`counted(document.fonts.load(...))`) before drawing its atlas.
- **Q5. `role="tablist"` without tabs.** The floor buttons have `aria-selected` but no `role="tab"`. Recommendation: add `role="tab"`, nothing visible changes. The quality `radio`s have no arrow keys either; leave.
- **Q6. Editor shut by `×`** loses the focus in the old site (logs and time box return it). Recommendation: the common rule of `shutPanel("close")` for it too.
- **Q7. Hint of `Высокое`** says `повороты, анимации, снег`; turns now work at every level. Recommendation: keep the text.
