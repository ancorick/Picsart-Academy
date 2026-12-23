// A lesson begins on the floor looked at: a wave of hops runs along its room (view/lessonWaves.ts). The things' hops go
// to the graphics card at once, each with the moment it begins at, and are the shader's from then on; people and the
// room's plate ask lessonWaves while it goes.
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { FEATURES } from "../../config/features";
import { FLOORS, type FloorNo } from "../../config/types";
import { isCalm } from "../../view/calm";
import { intro } from "../../view/intro";
import { createLessonWatch, lessonWaves, waveDelay, waveOf } from "../../view/lessonWaves";
import { theOffice, type Session } from "../../view/session";
import { office } from "../../view/store";
import { forShader, hopClock } from "./clock";
import { thingsOf } from "./things";

/** The wave of a room, now. */
export function startWave({ floors }: Pick<Session, "floors">, n: FloorNo, room: string): void {
  const now = hopClock(),
    wave = waveOf(floors[n], room, now);
  if (!wave) return;
  lessonWaves.start(wave);
  const things = thingsOf(n);
  things?.list.forEach((t, id) => {
    const after = t.hops ? waveDelay(wave, t.x, t.z) : null;
    if (after !== null) things.live.hop(id, forShader(now / 1000 + after));
  });
}

function makeWatch(): () => void {
  const watch = createLessonWatch();
  let version = -1,
    moment = office().moment;
  return () => {
    const it = theOffice(),
      s = office();
    if (it.sim.version !== version) {
      version = it.sim.version;
      // (another moment, or back to now: many lessons "begin" at once)
      const picked = s.moment !== null || moment !== null;
      moment = s.moment;
      for (const n of FLOORS) {
        const begun = watch.look(n, it.sim.floors[n].live.keys(), s.schedule !== null, n === s.floor && s.boot !== "on" && intro.clock < 0, picked);
        if (FEATURES.lessonWave && !isCalm()) for (const room of begun) startWave(it, n, room);
      }
    }
    // (the lit screens of the laptops go with it: once a frame, if anything was written)
    for (const n of FLOORS) thingsOf(n)?.live.flush();
  };
}
export function Waves(): null {
  const look = useMemo(makeWatch, []);
  useFrame(look, -10);
  return null;
}
