// Over the people's heads: the teachers' names and those of the visitors' own people, what teachers and staff wrote to
// show today, and who the one followed is. The office's own students have no names.
import { nameKey } from "../../config/words";
import { POSE, type Person } from "../../sim/types";
import type { Room } from "../../office/types";
import { focusedPerson } from "../../view/focus";
import { isMade, namedTeacher } from "../../view/people";
import { bodies } from "../../view/sampled";
import { screen } from "../../view/screen";
import { sessionNow } from "../../view/session";
import { office } from "../../view/store";
import { personPlate } from "../../view/texts";
import { place, placeOver, type LabelFrame } from "./frame";
import { Label } from "./label";
import {
  BUBBLE_MAX,
  bubbleBob,
  bubbleOver,
  bubbleSize,
  HEAD,
  HEAD_GAP,
  NAME_MAX,
  nameAbout,
  nameHeight,
  nameSize,
  NAMES_FROM,
  namesMost,
  NamesTaken,
  studentNamed,
} from "./layout";
import { bubbleShape, GOLD, nameShape, personShape } from "./paint";

const NO_COLOR = "#94a3b8";
const TAIL = 0.85;
/** the followed one's plate: its writing's size, and how much more place it takes for longer words to come */
const PLATE = 12,
  LONGER = 1.6;
/** a name comes and goes in so long, seconds; a new one keeps so far from those written, px */
const FADE = 0.25,
  APART = 10;

class Head {
  readonly name = new Label();
  text = "";
  /** the colour of one a visitor made, GOLD for a teacher; null: neither */
  own: string | null = null;
  /** the name is written now, and how much of it is seen: 0 nothing, 1 all */
  written = false;
  seen = 0;
  /** the last frame it was thought of in */
  turn = 0;
  readonly bubble = new Label();
  /** by which name the line was looked for, in which list */
  who = "";
  says: ReadonlyMap<string, string> | null = null;
  line = "";
  color = "";
}
/** Letters that go with somebody walking lie between the screen's px: painted finer than it, they do not flicker. */
const scaleNow = (): number => Math.max(2, screen.dpr);
const teacher = (p: Person): boolean => namedTeacher(p) && p.person !== "";

export class Heads {
  /** by Person.uid */
  private readonly heads: (Head | undefined)[] = [];
  private readonly plate = new Label();
  private plateText = "";
  private plateColor = "";
  private readonly taken = new NamesTaken();
  private turn = 0;

  private headOf(p: Person): Head {
    return (this.heads[p.uid] ??= new Head());
  }
  /** Over the feet of somebody seen on the shown floor (a hop leaves the name where it is); false: they are not. */
  private over(f: LabelFrame, p: Person): boolean {
    const b = bodies[p.uid];
    if (!b || b.pose === POSE.out || b.floor !== f.floor) return false;
    placeOver(f, b.i, b.j, b.z);
    place.sy -= HEAD * screen.z + HEAD_GAP;
    return true;
  }

  /**
   * From afar nobody's name; from the usual distance the teachers' and one's own; the others' that visitors made only of
   * those looked at closely, in the middle of the screen, none over another. The followed one's always. Who has their
   * name written keeps it before anybody else gets theirs: people walk, and the names do not blink.
   */
  drawNames(f: LabelFrame): void {
    const people = f.sim.robots,
      size = nameSize(screen.z),
      h = nameHeight(size),
      most = namesMost(screen.W, screen.H),
      step = f.calm ? 1 : f.dt / FADE,
      usual = screen.z >= NAMES_FROM,
      followed = focusedPerson(),
      { taken } = this;
    this.turn++;
    taken.clear();
    let written = 0;
    // first those named wherever they stand, then who has a name already, then the rest
    for (let pass = 0; pass < 3; pass++)
      for (let k = 0; k < people.length; k++) {
        const p = people[k]!;
        if (!p.person || !(isMade(p) || namedTeacher(p))) continue;
        const head = this.headOf(p),
          first = p === followed || p.me || p.teacher || namedTeacher(p);
        if (head.turn === this.turn || (pass === 0 && !first) || (pass === 1 && !head.written)) continue;
        head.turn = this.turn;
        if (!this.nameAt(f, p)) {
          head.written = false;
          head.seen = 0;
          continue;
        }
        const { sx, sy } = place,
          w = nameAbout(size, p.person.length);
        head.written = first
          ? usual || p === followed
          : written < most && studentNamed(screen.z, sx, sy, screen.W, screen.H, head.written) && taken.free(sx, sy, w, h, head.written ? 0 : APART);
        if (head.written) {
          if (!first) written++;
          taken.take(sx, sy, w, h);
        }
        head.seen = head.written ? Math.min(1, head.seen + step) : Math.max(0, head.seen - step);
        if (head.seen > 0) this.drawName(f, p, head, size);
      }
  }
  /** Where the name goes (place); false: not on the screen. */
  private nameAt(f: LabelFrame, p: Person): boolean {
    if (!this.over(f, p)) return false;
    const { sx, sy, grown } = place;
    return sx >= -100 && sx <= screen.W + 100 && sy >= -40 && sy <= screen.H + 40 && grown > 0;
  }
  private drawName(f: LabelFrame, p: Person, head: Head, size: number): void {
    const { sx, sy, grown } = place,
      own = p.teacher ? GOLD : isMade(p) ? p.color : null;
    if (head.text !== p.person || head.own !== own) {
      head.text = p.person;
      head.own = own;
      head.name.stale = true;
    }
    const scale = scaleNow(),
      { painting } = f;
    if (head.name.wants(painting, size, scale))
      head.name.put(painting, nameShape(painting.atlas.g, size, p.person, own), size, scale, NAME_MAX);
    const s = head.name.sprite!,
      grow = size / s.size;
    f.quads.addPopped(s, sx - (s.w * grow) / 2, sy - (s.h * grow) / 2, grow, head.seen, !p.moving && scale === screen.dpr, grown);
  }

  drawBubbles(f: LabelFrame): void {
    const { says } = office();
    if (f.tight || !says.size) return;
    const people = f.sim.robots;
    for (let k = 0; k < people.length; k++) {
      const p = people[k]!,
        named = teacher(p),
        who = p.staff ? p.staff.name : named ? p.person : "";
      if (!who || p.gone) continue;
      const head = this.headOf(p);
      if (head.says !== says || head.who !== who) {
        head.says = says;
        head.who = who;
        const line = says.get(nameKey(who)) ?? "";
        if (head.line !== line) head.bubble.stale = true;
        head.line = line;
      }
      if (!head.line || !this.over(f, p) || !place.came) continue;
      const size = bubbleSize(screen.z),
        foot = place.sy - bubbleOver(named ? nameHeight(nameSize(screen.z)) : 0, size * TAIL),
        tip = foot + size * TAIL - 4;
      if (place.sx < -160 || place.sx > screen.W + 160 || tip < -20 || tip > screen.H + 120) continue;
      if (head.color !== p.color) {
        head.color = p.color;
        head.bubble.stale = true;
      }
      const scale = scaleNow(),
        { painting } = f;
      if (head.bubble.wants(painting, size, scale))
        head.bubble.put(painting, bubbleShape(painting.atlas.g, size, head.line, p.color), size, scale, BUBBLE_MAX);
      const s = head.bubble.sprite!,
        grow = size / s.size;
      f.quads.add(s, Math.round(place.sx - (s.w * grow) / 2), foot - s.h * grow + bubbleBob(f.now, p.no), grow, 1, false);
    }
  }

  /** Who the one followed is and what they do, over their name where there is one. */
  drawFollowed(f: LabelFrame): void {
    const p = focusedPerson();
    if (!p || !this.over(f, p)) return;
    const text = personPlate(p, roomById);
    if (!text) return;
    const color = p.worker || !p.color ? NO_COLOR : p.color,
      { painting } = f;
    if (text !== this.plateText || color !== this.plateColor) {
      this.plateText = text;
      this.plateColor = color;
      this.plate.stale = true;
    }
    if (this.plate.wants(painting, PLATE, screen.dpr))
      this.plate.put(painting, personShape(painting.atlas.g, text, color), PLATE, screen.dpr, PLATE * LONGER);
    const s = this.plate.sprite!,
      name = isMade(p) || teacher(p) ? nameHeight(nameSize(screen.z)) + 5 : 0,
      x = Math.round(Math.max(6, Math.min(screen.W - s.w - 6, place.sx - s.w / 2)));
    f.quads.add(s, x, Math.round(place.sy - name - s.h / 2), 1, 1, true);
  }
}
const roomById = (id: string): Room | undefined => sessionNow()?.floors[screen.floor].byId.get(id);
