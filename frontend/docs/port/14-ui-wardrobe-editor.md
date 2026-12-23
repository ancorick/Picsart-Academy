# 14. The wardrobe ("Мой персонаж") and the furniture editor ("Админ")

Old files: `frontend/v2/wardrobe.js` (W), `frontend/v2/me.js` (ME), `frontend/v2/dress.js` (D), `frontend/v2/pictures.js` (P),
`frontend/v2/wear.js` (WR), `frontend/v2/morph.js` (MO), `frontend/house-editor.js` (E), `frontend/v2/admin.js` (A),
`frontend/v2/input.js` (I), `frontend/v2/timebox.js` (T), `frontend/v2/floor.js` (F), `frontend/house-floor.js` (HF),
`frontend/v2/style.css` (CSS), `tools/check.mjs` (CH). `W:48` = wardrobe.js line 48.

Units: `metre` = plan metre; `tile` = world unit of the plan (`S = M = 1.6` tiles per metre, HF:9). Items of the editor are in
metres (`x` west-east = plan i, `y` north-south = plan j); the scene is in tiles (`X = i = 1.6 x`, `Z = j = 1.6 y`).

---

# 1. What it does

## 1.1 The wardrobe

Opening and shutting
- [ ] Opened from the settings' card, row "Мой персонаж": the card shuts, focus goes to `#settings-btn`, then the wardrobe opens
  (settings.js:95-99), so that shutting the dialog gives the focus back to that button.
- [ ] It is a modal `<dialog id="wardrobe" class="wardrobe">` over the whole screen, dark at any hour (`#16233b`), opaque.
- [ ] It grows out of `#settings-btn` (280 ms) and goes back into it (190 ms): morph.js. With "reduce motion": at once.
- [ ] On open: whole look from the kept profile (or bare robot), facing front, tab "Образы", history of steps empty, focus on
  the dialog itself (not on a button) (W:534-550).
- [ ] Shut by: the cross, Escape, Save, "Показать на карте", the browser's "back". Shut without Save: nothing changed on the map.
- [ ] Escape while the names are being written: back to the colours, the panel stays, focus on Save (W:465-470).
- [ ] Address `?wardrobe` while open, one step of the history: "back" shuts it and leaves the page, "forward" opens it again.
  A page opened with `?wardrobe` opens it when the loading card is gone; "back" from there leads to the map (W:552-612).
- [ ] Shut by a press: the second press of a double press at the same place does nothing on the map (CH:755-790).

The robot (left)
- [ ] The robot large, in a soft light, with what is on; a soft shadow at its feet.
- [ ] "Повернуть влево" / "Повернуть вправо": one of 8 sides at a press. Dragging the robot horizontally: one side per 48 px
  (mouse and finger; a vertical finger move scrolls: `touch-action: pan-y`).
- [ ] "Снять всё" (hanger): everything off **at once, no animation** (the user removed the falling animation; never bring it
  back). It is a step like any other: "Отменить" puts all on again. Disabled when nothing is on. Focus then goes to "Отменить".
- [ ] "Отменить" / "Вернуть": steps without a limit; a new choice after going back drops the steps ahead. When a direction
  becomes disabled the focus goes to the other button.
- [ ] Under the robot: once a profile is kept, a button with "Имя Фамилия" and a pencil; pressed, it opens/shuts the names.
- [ ] The things that are on, by name, as chips; the pressed one's five colours as dots under them.

Names and saving
- [ ] First Save without a profile: does not save, opens the names in the colours' place and focuses "Имя".
- [ ] Next Save validates both; the first wrong field gets the focus, its message is over it; both right: kept, the panel
  shuts, the person comes in at the main door of floor 1, the camera goes to them and follows.
- [ ] With a profile, Save with the names not open keeps the clothes (and the names as they were), shuts, shows the person.
- [ ] Enter in "Имя" with an empty "Фамилия" goes to the surname, does not submit.
- [ ] Changing clothes while the names are open closes the names (and, with a profile, puts the kept names back in the fields).
- [ ] "Показать на карте": shuts, camera to the person. "Удалить": profile and person gone, the draft (clothes, typed names)
  stays, the names stay open, focus on "Имя"; one Save brings all back.

The shelves (right)
- [ ] Tabs: Образы, Одежда, Аксессуары, Голова, Украшения. Arrow Left/Right on the tabs go round and move the focus.
- [ ] "Образы": 21 whole looks, each on a robot from afar. Other tabs: 53 things, each on a robot from near by.
- [ ] A look pressed is put on whole (replaces all). Pressed again: nothing (same list).
- [ ] A thing pressed is put on; what cannot be worn with it comes off; pressed again it is taken off.
- [ ] What is on has the mark: pale plate, white text, indigo tick. A look has the mark only when what is on is exactly it.
- [ ] A thing is put on in the colour it was last worn in during this page (`liked`), else in its first colour; its tile shows
  that colour (so putting on a look repaints the tiles of its things).
- [ ] Pictures of a tile are asked for when it is within 150 px of being seen.

## 1.2 The visitor's own person (me.js)
- [ ] Kept in this browser only (`localStorage["office-v2-me"]`); nothing is sent anywhere.
- [ ] One more person: floor 1 main door on the first save; after a reload somewhere on floor 1 already; wanders, takes the
  stairs; never at a lesson, never staff, not lent to the other floor's lessons.
- [ ] Name over the head at any zoom in `#6366f1` with a `#c7d2fe` dot, white text (names.js:250-282); tip: name + "это вы · …"
  (I:159); search: "это вы" (search.js:56); logs by name (logs.js:40).
- [ ] `?wear=` dresses everybody else, not this person (WR:290-301: only the floor's own robots).

## 1.3 The editor
- [ ] Button `[data-act=admin]` ("Админ"; on a phone inside the "⋯" menu). Opens the panel of the floor shown; both floors at
  once end first (A:176-179). Opening it shuts the time box and the logs (T:167-172). `aria-expanded` on the button.
- [ ] The panel is `section.house-admin`: right top on a computer, a sheet above the buttons on a phone (56vh, no grip).
- [ ] It grows out of its button (or out of "⋯" when the button is not on the screen) (T:86, T:94).
- [ ] Another floor chosen while it is open: the panel goes over to that floor's editor (app.js:462-482).
- [ ] Changes are **temporary**: nothing is stored; a reload brings the standard layout. They live as long as the page does,
  per floor, with the undo history, mode and type, also while the panel is shut.
- [ ] Mode "Выбрать и двигать": press on an item selects it, drag moves it by 0.1 m steps; press on empty floor lets the item go
  and pans the map. Shift + drag, the right button, two fingers: always the map.
- [ ] Mode "Рисовать": walls/benches ("line") a strip by dragging; boxes ("rect") a click = standard size, a drag = a rectangle;
  everything else ("sprite") a click. A pale blue box shows where it will stand (follows the mouse before the press, not for
  "line"). The new item is selected; the mode stays "Рисовать".
- [ ] The selected item: a white dashed box over everything; its panel: 4 to 5 number fields, "Повернуть", "Дублировать",
  "Удалить".
- [ ] Keys: arrows 0.1 m (Shift: 0.5 m), Delete/Backspace remove, Ctrl+Z undo, Escape lets the item go. Not while a field has
  the focus. Without a selected item the arrows pan the map as always.
- [ ] List of all items ("Предметы · N"), a click selects (the camera does not move).
- [ ] "Отменить" (60 steps), "Сбросить" (asks first), "Экспорт" (JSON into the field and the clipboard), "Импорт".
- [ ] While it is open: no hover tip, no plates or cards, no click on people, no search (Ctrl+K), no "both floors" by wheel, no
  double-click zoom, no two-finger turn, no second-tap zoom; focus on a room/person is let go at the first pointer move; the
  "lessons now" card is hidden (CSS:1093-1098); the automatic quality does not judge frames (app.js:422).
- [ ] People keep walking while an item is dragged; after the drop they take the new floor's paths, whoever sat stays seated if
  the place is still there (crowd.js:133-170).
- [ ] A phone: a tap on empty map with an item selected only lets the item go; with nothing selected shuts the panel (I:231, I:391).

---

# 2. Data and formulas

## 2.1 Wardrobe: markup (exact tree, order matters for the phone layout)

```
dialog.wardrobe#wardrobe[aria-labelledby=wd-title][tabindex=-1]
  div.wd-body
    div.wd-side                      (+ class "naming" while the names are written)
      header.wd-head
        h2#wd-title  "Мой персонаж"
        div.wd-steps
          button.wd-icon.wd-strip    "Снять всё"
          button.wd-icon             "Отменить"
          button.wd-icon             "Вернуть"
      div.wd-stage
        canvas.wd-look[role=img][aria-label="Ваш робот: …"]
        div.wd-turn
          button.wd-icon             "Повернуть влево"
          button.wd-icon             "Повернуть вправо"
      button.wd-quiet.wd-who[aria-expanded][aria-controls=wd-form]   (hidden without a profile)
        span (full name), svg pencil 16x16
      div.wd-foot
        div.wd-paint
          div.wd-chips[role=group][aria-label="Что надето"]
            button.wd-chip[data-of=<thing id>][aria-pressed]   text: the thing's name
          div.wd-dots.on[role=group][aria-label="Цвет: <вещь>" | "Цвет"]
            button.wd-dot[data-color=<id>][aria-label=<colour name>][title=<same>][aria-pressed][style="--dot:#rrggbb"]
        form.wd-names#wd-form[novalidate]
          div.wd-field               label[for=wd-first] "Имя", small.wd-err#wd-first-err[role=alert], input#wd-first
          div.wd-field               label[for=wd-last] "Фамилия", small.wd-err#wd-last-err[role=alert], input#wd-last
          p.wd-note                  "Имя хранится только в этом браузере, другие посетители его не видят."  (hidden with a profile)
          div.wd-more                (hidden without a profile)
            button.wd-quiet          "Показать на карте"
            button.wd-quiet.wd-danger "Удалить"
      div.wd-send
        button.wd-quiet.wd-back      "Назад"        (shown only while naming, by CSS)
        button.wd-save[type=submit][form=wd-form]   "Сохранить"
    div.wd-main
      div.wd-tabs[role=tablist][aria-label="Гардероб"]
        button.wd-tab[role=tab]#wd-tab-<id>[data-tab=<id>][aria-controls=wd-shelf][aria-selected][tabindex=0|-1]
      div.wd-shelf#wd-shelf[role=tabpanel][aria-labelledby=wd-tab-<id>]
        h3.wd-part                   "Верх" / "Низ" / "Обувь" (tab clothes only)
        button.wd-tile[aria-pressed] (a thing: also .wd-near and data-thing=<id>)
          span.wd-pic > canvas[aria-hidden=true]
          span.wd-name
  button.wd-icon.wd-shut[aria-label="Закрыть"][title="Закрыть"]
```
Inputs: `name=first|last`, `type=text`, `required`, `maxlength=24`, `autocomplete=given-name|family-name`,
`spellcheck=false`, `aria-describedby=wd-…-err`, `aria-invalid=true|false`, `enterkeyhint=next|done` (W:174-221).
Every `.wd-icon` has `aria-label` = `title` = its name (W:32-36). All other buttons `type=button`.

Icon paths: svg `viewBox 0 0 20 20`, 20x20, `fill none, stroke currentColor, 1.7, round/round` (W:29-30):
```
turn left   M4 4.5v4h4M4.6 8.5A6.2 6.2 0 1 1 4 12
turn right  M16 4.5v4h-4M15.4 8.5A6.2 6.2 0 1 0 16 12
strip       M8.2 5.2A1.8 1.8 0 1 1 10 7v1.2l6.9 4.9c.9.6.4 1.9-.6 1.9H3.7c-1 0-1.5-1.3-.6-1.9L10 8.2
undo        M7 4 3.5 7.5 7 11M4 7.5h8a4 4 0 0 1 0 8H8
redo        M13 4l3.5 3.5L13 11M16 7.5H8a4 4 0 0 0 0 8h4
shut        m5 5 10 10M15 5 5 15
pencil (16) m12.5 4.5 3 3L7 16H4v-3z
```

Tabs (W:333, WR:115-120): `looks` Образы; `clothes` Одежда = top "Верх" 9, bottom "Низ" 6, feet "Обувь" 10; `extras` Аксессуары =
eyes 2, ears 1, back 2, bag 1, tie 2, wrists 1, hands 1; `head` Голова = head 9; `jewels` Украшения = necklace 4, earrings 1,
bracelets 1, above 3. The heading `h3` only where the place has a name and things.

What is said: `saying("hoodie:red")` = `Худи, красный`; canvas label `Ваш робот: ` + items joined by `"; "`, or `без вещей`
(W:324-328, W:518).

## 2.2 Wardrobe: the draft

```
steps: string[][]   at: number   side: 0..7   tab   painted: thing id   naming: boolean   liked: Map<thing id, colour id>
```
`SIDES = front, front-right, right, back-right, back, back-left, left, front-left` (W:47). Turn left = -1, right = +1, modulo 8.
A drag: `d = trunc((clientX - held) / 48)`; if `d`: `held += 48 d`, `turn(d)`; only button 0, pointer captured (W:142-157).

- `put(list)`: `next = asWorn(list)`; equal to what is on (joined by ",") -> nothing at all; else names shut, steps cut after
  `at`, `next` added, `at++` (W:48-55).
- After every change (W:283-321): for each thing on, `liked[id] = colour`; `painted` stays if that thing is on, else the thing
  whose place is `top`, else the first one on, else "". Chips in the order of the list (`over` ascending). The chosen chip and
  the chosen tab are scrolled to the middle of their row by the row's own `scrollLeft`
  (`b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2`), never `scrollIntoView` (it moves the panel).
- Tile of a thing: on -> `put(worn without it)`; off -> `painted = id; put(putOn(worn, id + ":" + (liked[id] ?? colors[0])))`.
- Dot: `put(putOn(worn, painted + ":" + colour))` (a colour change is a step too).
- `liked` lives as long as the page; `steps`, `side`, `tab`, `painted` are reset at each opening. Typed names without a profile
  survive shutting and opening (the fields are only filled when there is a profile, W:539-542).

Rules of wearing (WR:125-160), pure, already in `config/wear.ts`: `partsOf`, `shadeOf`, `secondOf`, `goTogether`, `putOn`,
`asWorn`, `LOOKS`, `SHELVES`, `COLORS` (23), `WEAR` (53). An unknown thing is dropped, an unknown colour becomes the first one.
Examples for tests: `asWorn(["tuxedo:black","jeans:blue","hoodie:violet"])` = `["jeans:blue","hoodie:violet"]`;
`["overalls:blue","tuxedo:black"]` -> `["tuxedo:black"]`; `["hoops:gold","headphones:black"]` -> `["headphones:black"]`;
`["crown:gold","cap:red"]` -> `["cap:red"]`; `["bad:1","tee:nocolour"]` -> `["tee:violet"]`.

## 2.3 The profile

`localStorage["office-v2-me"] = {"first":"…","last":"…","wear":["jeans:blue",…]}`. Any failure to read = no profile; failure to
write = kept until the page is shut (ME:33-61). On reading: `first`, `last` through `tidy` and `isName`, `wear` through `asWorn`.

```ts
NAME_MAX = 24
tidy(s)   = String(s ?? "").split(/\s+/).filter(Boolean).join(" ").slice(0, NAME_MAX).trim()
isName(s) = /^[\p{L}\p{M}'’ʼ. -]+$/u.test(s) && (s.match(/\p{L}/gu) || []).length > 1
```
Messages (W:198-202), for `v = tidy(input.value)`: empty -> "Напишите имя" / "Напишите фамилию"; right -> ""; has a character of
`/[^\p{L}\p{M}'’ʼ. -]/u` -> "Только буквы"; else -> "Хотя бы две буквы". Typing clears the message. Both fields are always checked;
the focus goes to the first wrong one.

Save (W:252-265): `!naming && !profile` -> names open, focus "Имя", end. Else validate; `saveMe({first,last,wear})`; `leave()`;
`showMe()` in this order.

The person (ME:66-88): `id:"me", me:true, desk:{id:"me",role:"student",state:"idle"}, sprite:"master", backSprite:null,
color:"#6366f1", tag:"", teacher:false, seat:null, look:"idle", flip:false, back:false, i:0, j:0, person:"Имя Фамилия",
wear`, joined to floor 1's crowd: `crowd.join(rb, atDoor)` (crowd.js:365-374). A second save only changes `person` and `wear`
of the same object, wherever they are. `showMe`: `trackPerson(rb)` (one floor again, their floor, zoom at least 2.2, keeps them
in view) and `followPerson(rb)`. `removeMe`: storage key removed, `unfocus()` if followed, taken off the floor
(`crowd.take`) and off the stairs (`flyers`).

## 2.4 The history (W:552-612). Port the algorithm as it stands

```
here()        = !!history.state?.wardrobe
address(on)   = this URL with ?wardrobe set to "" or removed; then search.replace(/=(?=&|$)/g, "") (so "?wardrobe", no "=")
enter()       = if !here(): pushState({...history.state, wardrobe: true}, "", address(true))        (try/catch: file://)
openWardrobe  = enter(); open()
undone, leaving = false

dialog "close":  made = undone || leaving; undone = false;
                 if (made || dialog.open || !here()) return;  leaving = true; history.back()
window "popstate": ours = leaving; leaving = false;
                 if (here() === dialog.open) return;
                 if (!dialog.open) return open();
                 if (ours) return enter();            // opened again before our own step back was made
                 undone = true; dialog.close()
at load, if the address has ?wardrobe:
                 if (!here()) replaceState(history.state, "", address(false));   // the map is put behind it
                 enter(); wait until #boot is gone or has class "done" (every 100 ms); if (here() && !dialog.open) open()
```
Expected by CH:236-289: go, back, forward, cross, go, `requestClose()`, late "close" events, open again at once:
`open+ shut- open+ shut- open+ shut-`, one step longer history in all, then `open+ shut- open+ open+ shut- open+ open+ shut-`.

## 2.5 The robot on a canvas (W:58-122)

`TALL = 482`. For a canvas of `w` by `hh` CSS px, `k = min(3, devicePixelRatio || 1)`, picture `name = master3d-<side>-stand`,
`A = PIECES[name].anchor` (feet):
```
fit = (hh - foot) * k / A.y           s = fit * (close ? close.zoom : 1)
pic = robotPicture(name, wear, TALL * s, now = true)       null: try again in 100 ms
canvas = round(w k) x round(hh k)
x = canvas.width / 2 - (close ? close.dx * TALL * s : 0)
y = close ? canvas.height / 2 + close.up * TALL * s : canvas.height - foot * k
shadow: translate(x, y - 3 s) scale(1, 0.24), r = 105 s, radial gradient 0.3 r -> r, rgb(4 8 20 / .5) -> rgb(4 8 20 / 0), square 2r
picture: imageSmoothingQuality "high", drawImage(pic, x - pic.anchor.x * s, y - pic.anchor.y * s, pic.w * s, pic.h * s)
pic.rough -> drawn, and drawn again in 100 ms
```
Big robot: `foot = 26`, no `close`. Look tile: side front, `foot 0`, close `[0.86, 0, 0.5]`. Thing tile: side `thing.seen ?? front`,
`wear` = that one thing in its liked colour, `foot 0`, `close` by place `[zoom, dx, up]`:
```
top [1.75,0,.2]  bottom [2.1,0,.15]  feet [2.4,0,.09]  bag [1.6,0,.27]  back [1.4,0,.3]  necklace [2.1,0,.33]  tie [2,0,.3]
eyes [2,0,.59]  head [1.45,0,.7]  ears [1.5,0,.62]  earrings [1.5,0,.54]  above [1.8,0,.84]
hands [2.2,.2,.2]  wrists [2.3,.2,.24]  bracelets [2.3,-.2,.24]
```
Anchors and sizes of the eight standing pictures (config/pieces.ts): front 158,459.3 (316x482); front-right 160.4,459.1 (304x481);
right 124.3,460.5 (239x474); back-right 142.9,460.8 (280x478); back 155.7,460.7 (312x474); back-left 137.1,460.8 (280x478);
left 114.6,460.7 (238x473); front-left 143.6,459.1 (304x481).

The big robot is redrawn when its box changes size (ResizeObserver). A tile keeps its first bitmap (`object-fit: cover`).

## 2.6 The dressed picture (P:160-281, D whole) as the wardrobe needs it

`robotPicture(name, wear, px, now)`: `small = px * 1.15 <= PIECES[name].h / 2`. Sheets of a thing (`piecesV2/wear/`): `<id>.json`,
`<id>-s.webp` (all frames at half size), `<id>-stand.webp` (the 8 standing frames, full size), `<id>-<side>.webp` (the other poses
of a side). The wardrobe only ever needs `.json`, `-s`, `-stand`. JSON: `{ s: {"front-stand": at,…}, f: {…} }`,
`at = [x, y, w, h, shineX, shineY, paintX, paintY, depthX, depthY, secondX?, secondY?]`: `x, y` = where the frame lies on the
robot's picture (may be negative), the rest = corners of its parts in the sheet; depth is `w/2 x h/2`; `paintX < 0` or no
`secondX` = no such part. No `at` for a frame = the thing is not seen from there. Full size not here yet but the small is asked
for: the small one is returned with `rough = true`. A sheet that fails is asked for again after 1.5, 4 and 10 s, then left out.

Compositing (D:20-50, D:180-255), things in the list's order over the robot (colours premultiplied):
```
DEPTH = 2.6; SOFT = .03 / DEPTH * 255; LIN = sRGB -> linear of 0..255; PAINT[v] = 2 (v/255)^2; SCREEN = linear (0..8191) -> sRGB
C = linear(shadeOf(thing, colour)), C2 = linear(secondOf(…)); "#rrggbb*1.7" = that much brighter
per pixel of the thing, a = shine.alpha, skip 0; z = depth at (x >> 1, y >> 1); under = near[q]
  if under: v = (z - under + keepOf(thing, whose[q], behind) / DEPTH * 255 + SOFT) / SOFT; v <= 0: skip; v < 1: a *= v
  if paint or second: channel = SCREEN[min(8191, (LIN[shine] + PAINT[paint] C + PAINT[second] C2) * 8191) | 0]
  blend "over"; if a > 127: whose[q] = this thing, near[q] = max(near[q], z)
```
`keepOf(t, u, behind)` (D:20-36), `t` the thing laid now, `u` the one under it at this pixel, first rule that fits (`KEEP = 0.045`, `ALL = 9`,
`ON_HEAD = eyes, head, earrings`):
```
t.on ears:                               u.on !== head ? 0.12 : u.hair ? 0 : -0.1
t.on and u.on both in ON_HEAD:           ALL            // by turn alone
u.on feet, t is or also takes bottom:    0.12
t.on bottom, u.on top:                   0.16
t.on necklace, u.hood:                   behind ? -0.08 : KEEP
u.on top, t.on necklace or (back, !u.hood): 0.08
t.id scarf, u.hood: 0.2      t.id tie, u.id shirt: 0      else KEEP
``` `behind` = the picture's name starts with `master3d-back`. The result's anchor =
`A - corner of the grown canvas`, and `+ lift` (rollers 20 px) unless the pose is `sit`/`sofa`.

## 2.7 The double-press guard (W:472-510)

`leave()` (cross, Save, "Показать на карте") stores `left = performance.now()` and shuts the dialog. Window listeners, capture:
- `pointerdown` (trusted only): `deaf = !dialog.open && e.timeStamp - left < 500 && distance(e, spot) < 40`; `finger = deaf ?
  pointerId : -1`; deaf -> stop + preventDefault; else if the dialog is open `spot = [clientX, clientY]`.
- `pointermove/up/cancel` of `finger` -> stopped; `up/cancel` forget it. `click`, `dblclick`: stopped if `deaf && isTrusted && detail`.
Time is `e.timeStamp` (when the finger pressed), not "now": a busy phone delivers it late.

The morph both tools use (MO, a shared `ui/morph.ts`): from the button's box to the panel's by `clip-path` + `translate`, in 280 ms
`cubic-bezier(.2,.8,.2,1)`, out 190 ms `cubic-bezier(.4,0,.8,.4)`; the content's opacity in 0, 0 at 0.3, 1; out 1, 0 at 0.5, 0; turned
back from where it is when pressed half way; none with "reduce motion".

## 2.8 Wardrobe layout (CSS:1728-2409 is kept as is, moved to a file of its own)

Two columns `minmax(320px, 42%) | 1fr`; tiles `minmax(156px, 1fr)`, gap 12, square picture. `max-height: 520px`: closer paddings,
title invisible (opacity 0, still read out), hanger at the left. Phone (`max-width: 760px and portrait` or `max-width: 560px`):
`.wd-side` and `.wd-main` become `display: contents`, so the children of both are one column: stage `clamp(190px, 34dvh, 330px)`,
who, foot, tabs, shelf (own scroll, tiles 102 px, gap 8), then Save (`order: 1`, sticky bottom, safe area). Head over the stage at
the left, its three buttons in a column 44x40; cross 44x44. `pointer: coarse`: tabs and chips 40 px. Inputs 16 px (iPhone zoom).

## 2.9 The editor: markup

```
section.house-admin[aria-label="Админ-панель"][hidden]
  div.ha-head
    b                                "Админ · 1 этаж" | "Админ · 2 этаж"
    button.ha-close[aria-label="Закрыть админ-панель"]  "×"
  div.ha-body
    div.ha-modes
      button.ha-btn[aria-pressed][title="Клик по предмету выбирает его, перетаскивание двигает"]  "Выбрать и двигать"
      button.ha-btn[aria-pressed][title="Тяните мышью по карте"]                                  "Рисовать"
    label.ha-type  span "Тип"  select[aria-label="Тип"] > optgroup[label=<group>] > option[value=<type id>]
    p.ha-hint                        the hint of the mode (below)
    div.ha-sel                       (an item is selected)   |   p.ha-hint "Ничего не выбрано."
      b                              the type's name
      div.ha-fields > label > span + input[type=number][aria-label=<label>]
      div.ha-row   button.ha-btn "Повернуть", button.ha-btn "Дублировать", button.ha-btn.danger "Удалить"
    p.ha-hint                        "Изменения временные: после перезагрузки страницы вернётся стандартная расстановка."
    div.ha-list-head  b "Предметы · N", button.ha-btn "Отменить", button.ha-btn "Сбросить"
    ol.ha-list > li > button.ha-item[aria-current=true|false]   "<n>. <тип> · <x>, <y>"   (x, y rounded to 0.01)
    div.ha-row  button.ha-btn "Экспорт", button.ha-btn "Импорт"
    textarea.ha-io[rows=5][spellcheck=false][aria-label="JSON"][placeholder="JSON для импорта или результат экспорта"]
```
The order of the three buttons of `.ha-sel .ha-row` is used by CH:1024-1036 (turn, copy, remove).

Hints (E:302-315):
- select: "Клик по предмету выбирает его, тянуть можно мышью, стрелки двигают на 0.1 м (Shift ×5). Пустое место тянет карту. Shift или правая кнопка тянут карту всегда."
- draw, line: "Тяните мышью по карте: появится полоса нужной длины. Направление выбирается по большему сдвигу."
- draw, rect: "Клик ставит предмет стандартного размера, перетаскивание рисует прямоугольник."
- draw, wall decor: "Клик ставит декор на стену. Повернуть переключает северную и западную стену, подъём меняется в панели."
- draw, other: "Клик ставит предмет. Размер, поворот и положение меняются в панели."

Other texts: confirm "Вернуть стандартную расстановку? Ваши предметы пропадут."; import error (written into the textarea)
"Не получилось: нужен JSON-список предметов с type, x, y, L, D."

## 2.10 The editor: items and types

```ts
interface FurnitureItem { id: string; type: ItemTypeId; x: number; y: number; L: number; D: number;   // metres; middle and size
  H?: number; lift?: number; flip?: boolean; seats?: number; color?: "green"; laptops?: [number, number, "n"|"s"|"e"|"w"][] }
```
Extra keys an item came with (color, laptops, H…) are kept through every edit, copy, export and import.
Types (HF:156-272), in the order of the select; sizes in metres; H in units of 0.03 m:

| group | id: name | mode | size |
|---|---|---|---|
| Стены | white: Белая стена / low: Низкая стена | line | t 0.4 H 74 / t 0.3 H 18 |
| | glass: Стеклянная перегородка / gdoor: Стеклянная дверь | line | t 0.1 H 42 |
| | wood: Деревянная стенка | line | t 0.14 H 40 |
| | column: Колонна | rect | 0.5 x 0.5 H 74 |
| Мебель | table: Стол (квадратный) | rect | 1.3 x 1.3 H 22 |
| | cowork: Стол с перегородкой и ноутбуками | rect | 0.9 x 3.5 H 22, seats 3 |
| | bench: Стул-скамейка / counter: Стойка | line | t 0.45 H 13 / t 0.6 H 26 |
| | desk 1.1x0.75, desk-front 1.1x0.75, boss 2x1, pod 1.75x0.9, round 1.3x1.3, coffee 1x0.55, chair 0.38x0.38, sofa 2.2x0.8, armchair 0.65x0.65, bookshelf 0.55x1.4, sideboard 1x0.5, kitchen 2.2x0.7, fridge 0.62x0.62, cooler 0.45x0.45, board 0.5x1.4, backdrop 1.4x1.2, ring 0.5x0.5 | sprite | names: Рабочий стол, Рабочий стол (спереди), Стол руководителя, Рабочий блок на двоих, Круглый стол, Журнальный столик, Стул, Диван, Кресло, Книжный шкаф, Комод, Кухонный блок, Холодильник, Кулер, Доска на подставке, Фотофон, Кольцевая лампа |
| Растения и пол | plant-s 0.4, plant-m 0.5, plant-t 0.55 (square), rug 2.8x2.8 flat, mat 0.75x0.75 flat | sprite | Растение маленькое, Растение среднее, Растение высокое, Круглый ковёр, Коврик |
| Декор на стену | window 1.275, pictures 0.775, notice 1.15, photos 1.15, cards 1.15 (lift 8), screen 2.0 (lift 4); D 0.1, flat, wall | sprite | Окно, Картины, Доска объявлений, Фотостена, Стенд с карточками, Настенный экран |

Standard items: `defaultItems()` 168 (HF:279), `defaultItems2()` 265 (HF:1226). An item becomes a map object by `customObject`
(HF:553-657): `ci, cj, L, D` in tiles, the smallest room its middle is in (or the nearest room), the room's house style.

Height of an object for picking and outlining (A:181-187), metres: flat 0.03/1.6; box `(H || 20) * 0.03`; else
`PIECE[piece].h ?? 0.9` (walls.js:73-94). Outline at least 0.03 tile high.

## 2.11 The editor: formulas

```
SNAP = 0.1; snap(v) = round(v / .1) * .1; r2(v) = round(v * 100) / 100; metres(ev) = [snap(ev.i / 1.6), snap(ev.j / 1.6)]
newId = "i" + Date.now().toString(36) + ++seq, unique among the items

shape(x0, y0, x, y) of the chosen type t:
  sprite: at (x0, y0), t.L x t.D   (a drag changes nothing: it stands where the press was)
  rect:   dx = |x-x0|, dy = |y-y0|; both < .3 -> standard size (t.L ?? t.size, t.D ?? t.size) in the middle of (x0, y0);
          else each side: < .2 -> standard size centred on the start; else the side drawn, middle between start and end;
          seats: t.seats when it has them
  line:   max(dx, dy) < .3 -> null; dx >= dy -> L = dx, D = t.t, x = (x0+x)/2, y = y0; else L = t.t, D = dy, x = x0, y = (y0+y)/2
```
Pointer (E:130-202), `ev = { i, j, hit }` (floor point in tiles, the item's id or null):
- down, draw: drag = {draw, x0, y0}; ghost = shape(x,y,x,y); taken. down, select: no hit -> select(null), **not taken** (the map
  pans); hit -> select, `type` = its type, drag = {move, dx = i/1.6 - it.x, dy = j/1.6 - it.y, moved: false}; taken.
- move, draw: ghost = shape(start, now). move, item: `nx = r2(snap(i/1.6 - dx))`, same for y; equal to now -> nothing; first real
  move -> one history snapshot; the item goes there, floor rebuilt "quick".
- up, draw: shape; ghost gone; not null -> snapshot, item added with x, y, L, D through r2, full rebuild, selected. up, move: if
  moved, full rebuild.
- hover (mouse, no press): draw and not "line" -> ghost = shape(x,y,x,y); else none; pointer off the map -> none.
- cursor of the map: `crosshair` in draw, `default` in select; the map's own (`grab`) when the editor is shut.
A press is offered to the editor only with button 0, without Shift, with no other pointer down (I:233). Taken: focus let go,
camera stopped, tip hidden, pointer captured.

Fields (E:204-230), on the native `change` event: X, м (`x`), Y, м (`y`), Длина, м (`L`), Ширина, м (`D`) step 0.05; `Ноутбуков с
каждой стороны` (`seats`, only cowork) step 1; then `Высота` (`H`, not sprites) or `Подъём` (`lift`, wall decor) step 1.
`seats`, `H`, `lift` show the type's own number as placeholder when unset. Rules: x, y any finite number; L, D, seats > 0;
H empty (= unset) or > 0; lift empty (= unset) or finite. A wrong value: the field goes back. Right: snapshot, set (no rounding), rebuild.

Type changed: the select sets the type to place; with an item selected it also changes that item's type (snapshot, rebuild), its
size stays (E:264-272). "Повернуть": L and D swapped, a sprite's `flip` turned over. "Дублировать": copy at +0.5, +0.5, selected.
"Удалить", "Отменить" (history of 60, no redo; the selection stays if the item is there), "Сбросить" (confirm; undoable).
"Экспорт": `JSON.stringify(items, null, 1)` into the textarea, selected, and to the clipboard (failure ignored). "Импорт": an array,
each with a known type, finite x y L D, L and D > 0, else the error text; missing ids are given; undoable; selection gone.

Keys (E:417-445): window, capture phase; only while the panel is seen; not with Alt/Meta, not in `input, textarea, select`; used
keys are `preventDefault`ed (the map's handler skips those, I:187). Arrows move along the plan's axes (Left = -x, Up = -y)
**whatever the camera's turn**. Escape without a selection is not used by the panel and does not shut it (T:193-198).

Picking (A:52-78): of the objects with `custom`, the box (footprint grown by 0.05 tile, 0..height) under the pointer; flat ones only
if nothing standing is hit; of several the one whose middle is nearest to the eye.

Outline (A:89-124): the 12 edges of the box, white, 2 px, dash 6 px gap 4 px, constant on the screen, over everything. Ghost: the
same plus its 4 sides and top filled `rgba(56,189,248,.35)` each (they add up where they overlap).

---

# 3. In the new architecture

## 3.1 Files

| file | layer | what |
|---|---|---|
| `config/profile.ts` | config | `Profile`, `NAME_MAX`, `tidy`, `isName`, `nameError`, `fullName`, `parseProfile` (pure, tests) |
| `config/wear.ts` | config | as now (typed) |
| `config/plan/items.ts` | config | `ITEM_TYPES`, `FurnitureItem`, `isFurnitureItem`, defaults of both floors |
| `office/items.ts` | office | `customObject(item, plan)`, `itemHeight(object)`, `pickItem(ray, objects)` (pure, tests) |
| `sim/visitor.ts` | sim | the visitor's person on the floors (was me.js, without storage and camera) |
| `view/profile.ts` | view | the kept profile: read, write, `useProfile` |
| `view/editor.ts` | view | the editor's store and all its logic, no React, no three.js (tests) |
| `view/robots/` (`dress.ts`, `sheets.ts`, `picture.ts`) | view | the compositor: used by the scene's atlases **and** by the wardrobe |
| `ui/wardrobe/Wardrobe.tsx` | ui | the dialog, its parts put together |
| `ui/wardrobe/Stage.tsx`, `Worn.tsx`, `Names.tsx`, `Shelf.tsx`, `Tile.tsx`, `Icon.tsx` | ui | one component each |
| `ui/wardrobe/draft.ts` | ui | the draft's store (tests) |
| `ui/wardrobe/drawRobot.ts` | ui | 2.5: geometry + the queue of canvases waiting for pictures |
| `ui/wardrobe/route.ts` | ui | 2.4: the history, as a plain controller (tests with a fake history) |
| `ui/wardrobe/deaf.ts` | ui | 2.7 |
| `ui/wardrobe/wardrobe.css` | ui | CSS:1728-2409 |
| `ui/editor/Editor.tsx`, `Modes.tsx`, `SelectedItem.tsx`, `NumberField.tsx`, `ItemList.tsx`, `Exchange.tsx` | ui | one component each |
| `ui/editor/useEditorKeys.ts` | ui | 2.11 keys |
| `ui/editor/editor.css` | ui | the `.ha-*` rules; what is shared with the logs and the time box (CSS:490-820, 1040-1060, 2954-3010) in `ui/panels.css` |
| `scene/editor/EditorPointer.tsx` | scene | pointer events -> plan points and hits |
| `scene/editor/EditorMarks.tsx` | scene | outline, ghost |
| `scene/editor/LiveItem.tsx` | scene | the item being dragged, drawn apart from the merged floor |

`view/robots/` instead of `scene/dress.ts` + `scene/pictures.ts` (where the mechanical copy put them) is **required**: `ui/` may not
import `scene/`, and the wardrobe needs the same compositor.

## 3.2 The store and the commands

```ts
// view/store.ts (additions)
wardrobe: boolean;                         // open: the map's keys are off, the map is not rendered under it
admin: boolean;                            // the editor is open, on the floor shown
floorRev: Readonly<Record<FloorNo, number>>; // grows when a floor is made anew: the static meshes are rebuilt by it

// view/commands.ts
openWardrobe(): void;                      // the settings' row calls it
saveProfile(p: Profile): void;             // kept, the person dressed or let in at the door
removeProfile(): void;
showVisitor(): void;                       // camera to them and with them
remakeFloor(n: FloorNo, items: readonly FurnitureItem[]): void;   // full: floor model, crowd, floorRev++
toggleAdmin(on?: boolean): void;
tapBeside(hadSelected: boolean): boolean;  // a phone's tap beside an open panel
```
```ts
// sim/visitor.ts
export interface Visitor {
  /** null: taken off the building. The first time: in at the main door, or (atDoor false) somewhere on floor 1. */
  set(p: { person: string; wear: string[] } | null, atDoor: boolean): void;
  person(): Person | null;
}
```
At start: `visitor.set(profile, false)` after both floors are made. The sim never touches storage.

```ts
// view/editor.ts
export type EditorMode = "select" | "draw";
export interface FloorEditor {
  items: readonly FurnitureItem[];                    // immutable: every change is a new array
  history: readonly (readonly FurnitureItem[])[];     // at most 60; references, not JSON strings
  mode: EditorMode; type: ItemTypeId; selected: string | null;
}
export const useEditor = create<{ floors: Record<FloorNo, FloorEditor> }>()(…);
/** What moves with the pointer: read by the scene each frame, never by React. */
export const live: { drag: null | { kind: "draw"; x0: number; y0: number } | { kind: "move"; id: string; dx: number; dy: number; x: number; y: number; moved: boolean };
  ghost: FurnitureItem | null; rev: number };
export interface EditorPoint { x: number; y: number; hit: string | null }   // metres
export const editor: {
  down(p: EditorPoint): boolean;  move(p: EditorPoint): void;  up(p: EditorPoint): void;  cancel(): void;
  hover(p: EditorPoint | null): void;  cursor(): "crosshair" | "default";
  setMode(m: EditorMode): void;  setType(t: ItemTypeId): void;  select(id: string | null): void;
  setField(key: "x" | "y" | "L" | "D" | "H" | "lift" | "seats", raw: string): boolean;   // false: not a right value
  rotate(): void;  duplicate(): void;  remove(): void;  undo(): void;  reset(): void;  nudge(dx: number, dy: number): void;
  exportJson(): string;  importJson(text: string): boolean;
};
export function shape(type: ItemTypeId, x0: number, y0: number, x: number, y: number): Omit<FurnitureItem, "id"> | null;
```
The logic is one module without DOM: the whole of 2.11 is tested in vitest. `remakeFloor` is called by it after each full change.

## 3.3 React

- `<Editor/>`: **one** panel, title and data by `floor` (the old page had two sections, one per floor); `hidden={!admin}`. Going to the
  other floor changes what is in it, no closing and opening.
- `NumberField({ label, value, step, placeholder, onCommit })`: uncontrolled input, native `change` listener (blur, Enter, the
  arrows of the field), the value written back by an effect when it changes from outside or is refused. React's `onChange` is
  `input`: it would rebuild the floor at every key.
- `ItemList`: `memo` rows (`id`, `text`, `current`); 168 / 265 buttons, no virtualisation needed. The store does not change while an
  item is dragged, so nothing here renders during a drag; the fields get the new x, y at the drop (as before).
- `Exchange`: the textarea is uncontrolled; cleared after a good import; "Экспорт" writes and selects.
- `<Wardrobe/>`: the `<dialog id="wardrobe">` itself is in the page from the start (the checks and the route ask for its `open`); its
  content is a lazy chunk, loaded right after the first frame. Opened by `showModal()`, never by an `open` prop.
- Inputs of the names: uncontrolled, read at submit.
- Draft actions and the editor's buttons go through `flushSync`: "Снять всё" -> `flushSync(() => put([])); undoRef.focus()` (the button
  is disabled until the render), and a script that presses and reads at once sees the new state.
- `inert`, `style.display`, `style.animation` of the dialog and of the editor's section belong to the morph; no such props in JSX.
- `Tile({ kind, name, wear, side, close, pressed, onPress })` with `memo`; `pressed` from a selector, so a change of clothes renders
  two or three tiles, not 53. Its canvas is drawn when seen (IntersectionObserver, `scrollMargin: "150px"`).

```ts
// view/robots/picture.ts
export interface RobotPicture { canvas: HTMLCanvasElement; anchor: readonly [number, number]; w: number; h: number; rough: boolean }
/** null: the pictures are not here yet (asked for). now: made at once, whatever it costs. */
export function robotPicture(name: string, wear: readonly string[], px: number, now?: boolean): RobotPicture | null;
/** The pictures made for the wardrobe are let go (called some time after it is shut). */
export function forgetPictures(): void;
```
`drawRobot.ts`: `drawOn(canvas, { side, wear, foot, close })` puts the canvas into a queue; the queue draws the big robot first, then one
or two tiles a frame (the old code composited every visible tile in one go, during the 280 ms of the growing panel); asks again
every 100 ms for those not ready or `rough`; empties when the dialog shuts.

## 3.4 The scene's part

Pointer (`EditorPointer`): listeners on the canvas's **parent**, `capture: true`, so they run before MapControls' and R3F's own on the
canvas:
```
pointerdown: hadSelected = admin && selected != null
             if (admin && button === 0 && !shiftKey && no pointer of the map is down && editor.down(point(e)))
               -> stopPropagation(), setPointerCapture, letGo(), camera stop, mine = pointerId
             else remember the pointer as the map's
pointermove: mine -> editor.move, stop.   admin && no pointer down -> letGo(), cursor, editor.hover
pointerup:   mine -> editor.up, stop.     pointercancel: mine -> editor.cancel
pointerleave (mouse): editor.hover(null)
```
`point(e)`: ray of the orthographic camera through the pointer, crossed with the plane y = 0 -> `x = X / 1.6`, `y = Z / 1.6` (the same point
the old `unproject` gave); `hit = pickItem(ray, floor.objects)`. One module-level `Ray` and `Vector3`, no allocation per move.

```ts
// office/items.ts
export interface FlatRay { ox: number; oy: number; oz: number; dx: number; dy: number; dz: number }
/** The first editor item the ray meets: boxes grown by 0.05 tile, those lying flat only if nothing standing is met. */
export function pickItem(ray: FlatRay, objects: readonly PlanItem[]): string | null;
```
Use the distance at which the ray enters the box, not the depth of the box's middle: the old rule (no depth buffer) misjudged long
walls. Heights go through the same height-to-world-Y function as the whole scene (the old map drew a tile of height as 24 px and a
tile of floor as 30 px across: with a true orthographic camera at 30 degrees that is a factor of 24 / (30 √2 cos 30°) = 0.653).

Marks (`EditorMarks`): up to 3 draw calls, only while the editor is open.
- Outline of the selected item, outline of the ghost: a `LineSegments2` each (12 segments, `LineMaterial`, `linewidth 2`, dashed,
  `depthTest: false`, `depthWrite: false`, high `renderOrder`). Give `instanceDistanceStart/End` in pixels at zoom 1 (floor edges
  33.5 px a tile, uprights 24 px a tile) and set `dashScale = zoom`, dash 6, gap 4: the dashes keep their size on the screen.
- Ghost's fill: one mesh, 4 sides + top, `#38bdf8`, opacity 0.35, `depthTest: false`, no bottom face, `forceSinglePass`.
- The white must stay white: draw it after tone mapping and bloom, in the same pass/overlay as the rooms' plates.
- Box = the object of the built floor (`custom && id`), else, when the builder took it away, the item's own box by `customObject`.

Dragging without rebuilding (`LiveItem`): the old page made the whole floor anew each frame of a drag. Now:
1. At the first real move the item's triangles are hidden in the merged floor: `MeshBuilder` keeps `ranges: Map<itemId, {start, count}[]>`
   and the index range is overwritten with one repeated vertex (`addUpdateRange`). If the floor's builder cannot give ranges: one
   rebuild without the item.
2. The item alone is built by `buildItem(item)` into a small geometry, a group is moved by `live.drag.x, y` in `useFrame`.
3. At the drop: `remakeFloor` once; the live group stays until the new meshes are in, then is disposed. Shadow map `needsUpdate` at 1 and 3.
The crowd is not touched during the drag (that is what "quick" meant); at the drop it takes the new floor (`sim.remake`).

Rendering under the wardrobe: it is opaque and covers all; while `wardrobe` is true and its morph is over, the composer's render is skipped.
The simulation goes on.

What the scene must be able to build: every type of 2.10 as geometry, alone and as a part of a floor.

---

# 4. Traps

1. **Most of the listed items are not on the map.** The rooms' own models (library, knuth, bay…) take the plan's furniture away
   (F:134-560). Counted with the builder: floor 1, 106 of 168 (48 chairs, 24 tables…); floor 2, 212 of 265. They are in the list and in
   the export, are not drawn, cannot be picked, show no outline. Consequences: a chair placed or copied inside a modelled room
   vanishes at the next rebuild; an item dragged out of such a room appears, into it disappears. Keep the filters exactly, or decide
   (question 1).
2. The builder also moves what it keeps: Reception's tables and benches to the cladding (0.05-0.08 m), the glass at the fence, floor 1's
   water cooler anywhere in the hall always to (21.795, ~9.3) (F:1056-1089), so dragging it does nothing. The outline follows the object, the
   fields show the item.
3. Wall decor ("Декор на стену") is never drawn on the old map (F:1100-1101, `SKIP_ON_WALL`): only its outline when selected.
4. The seats follow the furniture: `moved`/`stood` (F:53-61), `left` (F:882-893), new places for benches (one per 0.6 m) and chairs. CH "CHAIRS"
   tests it: a chair taken away takes its place with it, one moved 0.3 m has exactly one place.
5. A full rebuild drops everybody's path (they stand up to 2 s, crowd.js:155-170). The old panel rebuilt the floor just by being opened
   (E:459-461) and at every repeat of a held arrow key. New: no rebuild on open (nothing has changed); a held arrow moves the live item and
   rebuilds once at key up (one undo step for the hold).
6. MapControls: Shift/Ctrl/Meta + left button on a PAN button starts **rotate** (three-stdlib OrbitControls.js:684-695), and with
   `enableRotate = false` does nothing; the right button rotates by default. The old map pans with Shift + left and with the right button
   always. Set `RIGHT: PAN`, and swap LEFT to ROTATE while Shift is held (then the modifier makes it pan). For the camera's area.
7. A press on empty floor in select mode must reach MapControls (`down` returned false), after the selection is cleared. `hadSelected` is
   read before.
8. React and the checks: scripts that press and read in one task see the old DOM unless `flushSync` is used; `input.value = v` + `input` event
   does not reach React's `onChange` (its value tracker). Hence uncontrolled fields. The same is true of the time slider and the search field.
9. The dialog's "close" event comes later than `dialog.close()`, and later still on a busy phone; `popstate` too. Do not drive the panel by an
   effect on a boolean: the controller of 2.4 looks at `dialog.open` itself. The store's `wardrobe` follows the dialog, not the other way.
10. The morph keeps a shut dialog on the screen (`display`, `inert = true`) for 190 ms. `open()` must set `dialog.inert = false` first (W:545).
11. Keys: with the wardrobe open none of the map's keys may work (the old dialog stopped `keydown`, W:463). Ask the store's `wardrobe` in every
    window key handler as well (capture listeners run before the dialog's).
12. `?wear` alone: `address()` strips "=" of any empty parameter; `URLSearchParams.get` still gives "". Fine, keep.
13. `person.wear` changes identity on save; the scene's people must notice it (compare the joined string) and make a new atlas entry: 88 frames
    (8 sides x 10 poses + 4 x 2 seated), a few milliseconds a frame, the old look shown meanwhile.
14. Memory: a full-size dressed picture is ~0.6 MB, a sheet read out ~6 MB (kept 2 s after its last use, canvas width set to 0 for Safari). The old
    caches (160/96/64 full pictures) were the map's; the wardrobe alone needs about 40: an LRU of its own, emptied 30 s after it is shut.
15. `ITEM_TYPES[type]` with `type = "constructor"` from an import passes the old test: use `Object.hasOwn`. Two items with one id in an import:
    give the second a new id (React keys, `get(id)`).
16. In the Russian layout `Ctrl+Z` gives `e.key = "я"`: the old undo did not work there. Test `e.code === "KeyZ"` too.
17. The old handler called `up` for `pointercancel` as well: a cancelled touch placed the item. New: cancel drops a drawing; a moved item stays
    where it is and is committed. A second finger during an editor drag started a second drag: ignore it. Ignore the keys during a drag.
18. `snap()` leaves float dust (0.30000000000000004): compare the thresholds .2/.3 with a 1e-6 margin.
19. Leaving a number field re-created the whole panel in the old code, so the focus was lost and the next arrow key moved the item. Do not
    reproduce: the field keeps the focus.

Not to be ported: `fixItems`, `RENOVATED2`, `STAIRWELL_BEFORE`… and the keys `office-floor-items-v28`, `office-v2-floor1-items-r1`,
`office-v2-floor2-items-r1` (the editor has been `temporary: true` since long: nothing reads or writes them); `pendingCustom`; `pickCustom`'s
sampling of heights; `drawEditing` on the 2D canvas; `load(piece)` for the ghost; the history as JSON strings; `FEATURES.profile` branches.

Tests to write: `config/profile`, `config/wear` (2.2 examples, every look goes on whole), `ui/wardrobe/draft` (CH:299-306: tuxedo, jeans, hoodie, red,
undo, redo, strip, undo), `ui/wardrobe/route` (the sequence of 2.4 with late events), `view/editor` (each line of 2.11), `office/items` (`pickItem`:
wall in front of a chair, rug under a table, nothing).

---

# 5. Open questions

1. **Items the rooms' models replace** (trap 1). Recommendation: keep the filters for the plan's own items (ids of `defaultItems*`), and let items
   with other ids (placed, copied) stand anywhere: today they silently vanish, surely not wanted. It is a change of behaviour of
   `office/floor.ts`; if it is refused, port as is. In both cases draw the outline of a listed but absent item from its own data.
2. **Wall decor** (trap 3). The panel offers six things that cannot be seen. Recommendation: keep the group in the data (old exports), and
   draw them flat on the wall only if the furniture area has them for free; else as before (outline only).
3. **The type select while drawing**: the item just placed stays selected, so choosing the next type to draw changes the placed one. Looks like
   an oversight. Recommendation: in "Рисовать" the select sets only what is drawn next; in "Выбрать и двигать" it changes the selected item.
4. `confirm()` for "Сбросить" is the browser's own window, stops the page and is not styled. Recommendation: keep (same text, rare).
5. Undo has no redo in the editor, and the button is never disabled. Keep as it was.
6. Heights: H in units of 0.03 m, but walls against an outer wall are drawn as high as that wall (F:1147-1156), so "Высота" does nothing for
   them. Keep; the outline shows the item's own H.
